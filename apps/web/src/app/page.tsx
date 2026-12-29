"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

type Company = { id: string; name: string; currency: string; financial_year_start_month: number };
type Account = { id: string; name: string; kind: "cash" | "bank"; currency: string; opening_balance: string };
const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setCompany(null); setAccounts([]); return; }
    void loadWorkspace();
  }, [session]);

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${api}${path}`, {
      ...init,
      headers: { "content-type": "application/json", authorization: `Bearer ${session?.access_token}`, ...init?.headers },
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Request failed");
    return body as T;
  }

  async function loadWorkspace() {
    try {
      const result = await request<{ company: Company | null }>("/api/company");
      setCompany(result.company);
      if (result.company) {
        const list = await request<{ accounts: Account[] }>("/api/accounts");
        setAccounts(list.accounts);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load company"); }
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    if (!supabase) { setError("Add Supabase URL and anon key to the environment first."); setBusy(false); return; }
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const form = new FormData(event.currentTarget, submitter);
    const email = String(form.get("email")).trim(); const password = String(form.get("password"));
    const action = form.get("action");
    const result = action === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setError(result.error.message);
    else if (action === "signup" && !result.data.session) setNotice("Check your email to confirm your account, then sign in.");
    setBusy(false);
  }

  async function handleCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await request<{ company: Company }>("/api/companies", { method: "POST", body: JSON.stringify({
        name: form.get("name"), currency: String(form.get("currency")).toUpperCase(), financialYearStartMonth: Number(form.get("financialYearStartMonth")),
      }) });
      setCompany(result.company); setNotice("Company created.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create company"); }
    setBusy(false);
  }

  async function handleAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const result = await request<{ account: Account }>("/api/accounts", { method: "POST", body: JSON.stringify({
        name: form.get("name"), kind: form.get("kind"), openingBalance: form.get("openingBalance"),
      }) });
      setAccounts(current => [...current, result.account]); setNotice("Account and opening balance saved."); formElement.reset();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create account"); }
    setBusy(false);
  }

  if (loading) return <main className="shell"><p className="muted">Loading FinTrack…</p></main>;
  return <main className="shell">
    <header className="topbar"><a className="brand" href="#">fintrack<span>.</span></a>{session && <button className="quiet-button" onClick={() => supabase?.auth.signOut()}>Sign out</button>}</header>
    <section className="intro"><p className="eyebrow">COMPANY CASH, CLEARLY TRACKED</p><h1>{session ? company ? `Welcome, ${company.name}` : "Set up your company" : "A clearer view of your company’s cash."}</h1><p className="muted">Start with the accounts you use and what they hold today.</p></section>
    {error && <div className="message error">{error}</div>}{notice && <div className="message success">{notice}</div>}
    {!session ? <section className="card auth-card"><h2>Sign in or create an account</h2><form onSubmit={handleAuth} className="form-grid">
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" minLength={8} required /></label>
      <div className="button-row"><button disabled={busy} name="action" value="signin">Sign in</button><button className="secondary" disabled={busy} name="action" value="signup">Create account</button></div>
    </form></section> : !company ? <section className="card"><h2>Company details</h2><form onSubmit={handleCompany} className="form-grid">
      <label>Company name<input name="name" maxLength={120} required placeholder="Northstar Studio" /></label>
      <div className="field-row"><label>Currency code<input name="currency" required pattern="[A-Za-z]{3}" maxLength={3} defaultValue="USD" /></label><label>Financial year starts in<select name="financialYearStartMonth" defaultValue="1">{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2024, i).toLocaleString("en", { month: "long" })}</option>)}</select></label></div>
      <button disabled={busy}>Create company</button>
    </form></section> : <section className="workspace">
      <div className="section-heading"><div><p className="eyebrow">YOUR ACCOUNTS</p><h2>Cash accounts</h2></div><span className="currency-chip">{company.currency}</span></div>
      {accounts.length ? <div className="account-list">{accounts.map(account => <article className="account" key={account.id}><div><span className="account-icon">{account.kind === "bank" ? "↗" : "◉"}</span><div><h3>{account.name}</h3><p>{account.kind === "bank" ? "Bank account" : "Cash account"}</p></div></div><strong>{account.currency} {account.opening_balance}</strong></article>)}</div> : <div className="empty-state"><span>◌</span><h3>No accounts yet</h3><p>Add your first cash or bank account and enter its opening balance.</p></div>}
      <div className="card account-form"><h2>Add an account</h2><form onSubmit={handleAccount} className="form-grid">
        <label>Account name<input name="name" required maxLength={100} placeholder="Main business account" /></label>
        <div className="field-row"><label>Account type<select name="kind"><option value="bank">Bank</option><option value="cash">Cash</option></select></label><label>Opening balance ({company.currency})<input name="openingBalance" inputMode="decimal" required pattern="-?(0|[1-9][0-9]{0,15})(\.[0-9]{1,2})?" placeholder="0.00" /></label></div>
        <p className="hint">This is the starting balance for the account. It is not income.</p>
        <button disabled={busy}>Save account</button>
      </form></div>
    </section>}
    <footer>FinTrack keeps cash movement clear. Cash balance is not the same as profit or taxable income.</footer>
  </main>;
}
