import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Pool } from "pg";

const configuredConnectionString = process.env.DATABASE_URL;
if (!configuredConnectionString) throw new Error("DATABASE_URL is required");

const databaseUrl = new URL(configuredConnectionString);
if (process.env.DATABASE_PASSWORD) databaseUrl.password = process.env.DATABASE_PASSWORD;
databaseUrl.searchParams.delete("sslmode");

const caPath = resolve(process.cwd(), process.env.SUPABASE_CA_CERT_PATH ?? "../../supabase/prod-ca-2021.crt");
const ca = readFileSync(caPath, "utf8");

export const pool = new Pool({
  connectionString: databaseUrl.toString(),
  ssl: { ca, rejectUnauthorized: true },
});
