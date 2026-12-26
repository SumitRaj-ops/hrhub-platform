"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type Payslip = {
  id: string;
  basicSalary: number | string;
  hra: number | string;
  otherEarnings: number | string;
  grossSalary: number | string;
  pfDeduction: number | string;
  esiDeduction: number | string;
  otherDeductions: number | string;
  totalDeductions: number | string;
  netSalary: number | string;
  attendanceDays: number;
  presentDays: number;
  lateDays: number;
  halfDays: number;
  absentDays: number;
  approvedLeaveDays: number;
  payrollRun: { month: number; year: number; status: string; paidAt?: string | null };
};

const money = (value: number | string) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2,
}).format(Number(value || 0));
const period = (month: number, year: number) => new Date(year, month - 1, 1)
  .toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export default function PayrollPage() {
  const { token, user, logout } = useAuth();
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest<Payslip[]>("/payroll/payslips/me", token);
      setPayslips(data);
    } catch (e) {
      setError((e as { message?: string }).message || "Payslips could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  if (!token) return <main className="login-required"><h1>Sign in required</h1><Link href="/login" className="employee-primary">Go to login</Link></main>;

  return <main className="app-shell">
    <aside className="sidebar">
      <Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link>
      <p className="side-caption">WORKSPACE</p>
      <Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link>
      <Link className="side-link" href="/attendance">◷ <span>My Attendance</span></Link>
      <Link className="side-link selected" href="/payroll">₹ <span>Payroll</span></Link>
      <div className="sidebar-footer">{user?.email}<small><button className="logout-link" onClick={logout}>Sign out</button></small></div>
    </aside>
    <section className="main-area">
      <header className="top-header"><div><span className="overline">HR HUB SERVICES / FINANCE</span><h1>Payroll & payslips</h1></div><Link href="/dashboard" className="back-link">← Dashboard</Link></header>
      <div className="employee-intro"><div><h2>My salary records</h2><p>View approved payslips and the monthly attendance summary used during payroll processing.</p></div><span className="preview-pill">LIVE API</span></div>

      <section className="payroll-note"><div><b>How attendance is used</b><p>Each payslip records attendance days, approved leave days, present, late, half-day and absent counts for the month. These counts are shown for transparency only and do not automatically change salary.</p></div></section>

      {loading && <p className="employee-form-message">Loading payslips…</p>}
      {error && <section className="employee-table-wrap"><p className="api-error" role="alert">{error}</p><button className="employee-primary" onClick={() => void load()}>Try again</button></section>}
      {!loading && !error && payslips.length === 0 && <section className="employee-table-wrap"><h3>No approved payslips yet</h3><p>Your approved or paid payslips will appear here after your employee account is linked and payroll is processed.</p></section>}

      {!loading && !error && payslips.map((slip) => <section className="employee-table-wrap" key={slip.id} style={{ marginBottom: 18 }}>
        <div className="employee-intro"><div><h2>{period(slip.payrollRun.month, slip.payrollRun.year)}</h2><p>Payroll status: {slip.payrollRun.status}{slip.payrollRun.paidAt ? " · Paid " + new Date(slip.payrollRun.paidAt).toLocaleDateString("en-IN") : ""}</p></div><strong>{money(slip.netSalary)}</strong></div>
        <div className="workflow-grid">
          <article className="workflow-card"><span className="workflow-number">01</span><h3>Attendance days</h3><p>{slip.attendanceDays}</p></article>
          <article className="workflow-card"><span className="workflow-number">02</span><h3>Present</h3><p>{slip.presentDays}</p></article>
          <article className="workflow-card"><span className="workflow-number">03</span><h3>Late</h3><p>{slip.lateDays}</p></article>
          <article className="workflow-card"><span className="workflow-number">04</span><h3>Half-day</h3><p>{slip.halfDays}</p></article>
          <article className="workflow-card"><span className="workflow-number">05</span><h3>Absent</h3><p>{slip.absentDays}</p></article>
          <article className="workflow-card"><span className="workflow-number">06</span><h3>Approved leave</h3><p>{slip.approvedLeaveDays}</p></article>
        </div>
        <div className="endpoint-list">
          <code>Basic salary: {money(slip.basicSalary)}</code>
          <code>HRA: {money(slip.hra)}</code>
          <code>Other earnings: {money(slip.otherEarnings)}</code>
          <code>Gross salary: {money(slip.grossSalary)}</code>
          <code>PF deduction: {money(slip.pfDeduction)}</code>
          <code>ESI deduction: {money(slip.esiDeduction)}</code>
          <code>Other deductions: {money(slip.otherDeductions)}</code>
          <code>Total deductions: {money(slip.totalDeductions)}</code>
          <code>Net salary: {money(slip.netSalary)}</code>
        </div>
      </section>)}
      <footer className="page-footer">HR Hub Services · Payroll self-service</footer>
    </section>
  </main>;
}
