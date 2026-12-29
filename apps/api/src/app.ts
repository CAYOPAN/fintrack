import "./load-env.js";
import cors from "cors";
import express from "express";
import { z } from "zod";
import { requireUser } from "./auth.js";
import { pool } from "./db.js";

export const app = express();
app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000" }));
app.use(express.json({ limit: "32kb" }));

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api", requireUser);

const companySchema = z.object({
  name: z.string().trim().min(1).max(120),
  currency: z.string().regex(/^[A-Z]{3}$/),
  financialYearStartMonth: z.number().int().min(1).max(12),
});

app.get("/api/company", async (req, res, next) => {
  try {
    const result = await pool.query(
      `select c.id, c.name, c.currency, c.financial_year_start_month
       from companies c join company_members m on m.company_id = c.id
       where m.user_id = $1 order by c.created_at limit 1`,
      [req.userId],
    );
    res.json({ company: result.rows[0] ?? null });
  } catch (error) { next(error); }
});

app.post("/api/companies", async (req, res, next) => {
  const parsed = companySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid company details", details: parsed.error.flatten() });
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [req.userId]);
    const existing = await client.query("select 1 from company_members where user_id = $1 limit 1", [req.userId]);
    if (existing.rowCount) {
      await client.query("rollback");
      return res.status(409).json({ error: "A company is already set up for this account" });
    }
    const { name, currency, financialYearStartMonth } = parsed.data;
    const created = await client.query(
      `insert into companies (name, currency, financial_year_start_month, created_by)
       values ($1, $2, $3, $4) returning id, name, currency, financial_year_start_month`,
      [name, currency, financialYearStartMonth, req.userId],
    );
    const company = created.rows[0];
    await client.query("insert into company_members (company_id, user_id, role) values ($1, $2, 'owner')", [company.id, req.userId]);
    await client.query("commit");
    res.status(201).json({ company });
  } catch (error) {
    await client.query("rollback");
    next(error);
  } finally { client.release(); }
});

const amountSchema = z.string().regex(/^-?(0|[1-9]\d{0,15})(\.\d{1,2})?$/, "Enter an amount with up to two decimal places");
function serializeAmount(value: string) {
  const negative = value.startsWith("-");
  const unsigned = negative ? value.slice(1) : value;
  const [whole, fraction = ""] = unsigned.split(".");
  const paddedFraction = fraction.padEnd(2, "0");
  const isZero = /^0+$/.test(whole) && paddedFraction === "00";
  return `${negative && !isZero ? "-" : ""}${whole}.${paddedFraction}`;
}
const accountSchema = z.object({
  name: z.string().trim().min(1).max(100),
  kind: z.enum(["cash", "bank"]),
  openingBalance: amountSchema,
});

async function getUserCompany(userId: string) {
  const result = await pool.query(
    "select c.id, c.currency from companies c join company_members m on m.company_id = c.id where m.user_id = $1 order by c.created_at limit 1",
    [userId],
  );
  return result.rows[0] as { id: string; currency: string } | undefined;
}

app.get("/api/accounts", async (req, res, next) => {
  try {
    const company = await getUserCompany(req.userId!);
    if (!company) return res.status(404).json({ error: "Set up a company first" });
    const result = await pool.query(
      `select id, name, kind, currency, opening_balance::text as opening_balance
       from accounts where company_id = $1 order by created_at`, [company.id],
    );
    res.json({ accounts: result.rows });
  } catch (error) { next(error); }
});

app.post("/api/accounts", async (req, res, next) => {
  const parsed = accountSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid account details", details: parsed.error.flatten() });
  const company = await getUserCompany(req.userId!);
  if (!company) return res.status(404).json({ error: "Set up a company first" });
  const client = await pool.connect();
  try {
    await client.query("begin");
    const { name, kind } = parsed.data;
    const openingBalance = serializeAmount(parsed.data.openingBalance);
    const inserted = await client.query(
      `insert into accounts (company_id, name, kind, currency, opening_balance, created_by)
       values ($1, $2, $3, $4, $5::numeric, $6)
       returning id, name, kind, currency, opening_balance::text as opening_balance`,
      [company.id, name, kind, company.currency, openingBalance, req.userId],
    );
    const account = inserted.rows[0];
    await client.query(
      `insert into audit_entries (company_id, actor_user_id, entity_type, entity_id, action, previous_values, new_values)
       values ($1, $2, 'account', $3, 'account.created', null, $4::jsonb)`,
      [company.id, req.userId, account.id, JSON.stringify({ name, kind, currency: company.currency, openingBalance })],
    );
    await client.query("commit");
    res.status(201).json({ account });
  } catch (error) {
    await client.query("rollback");
    next(error);
  } finally { client.release(); }
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Request failed", error instanceof Error ? error.name : "UnknownError");
  res.status(500).json({ error: "Request failed" });
});
