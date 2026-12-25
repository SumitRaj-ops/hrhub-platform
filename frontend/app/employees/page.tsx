"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Status = "ALL" | "ACTIVE" | "ON_LEAVE" | "NOTICE_PERIOD" | "EXITED";

export default function EmployeesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Status>("ALL");
  const rows: Array<{code:string;name:string;email:string;department:string;designation:string;status:Exclude<Status,"ALL">}> = [];
  const filtered = useMemo(() => rows.filter((row) => {
    const matches = [row.code,row.name,row.email,row.department].join(" ").toLowerCase().includes(search.toLowerCase());
    return matches && (status === "ALL" || row.status === status);
  }), [search,status]);
  return <main className="app-shell"><aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/">▦ <span>Overview</span></Link><Link className="side-link selected" href="/employees">♙ <span>Employees</span></Link><Link className="side-link" href="/organization">⌂ <span>Organization</span></Link><Link className="side-link" href="/payroll">₹ <span>Payroll</span></Link><div className="sidebar-footer"><span className="online-dot"/> Internal workspace<small>Development preview</small></div></aside>
  <section className="main-area"><header className="top-header"><div><span className="overline">PEOPLE MANAGEMENT</span><h1>Employees</h1></div><Link href="/employees/new" className="employee-primary">＋ Add employee</Link></header>
  <div className="employee-intro"><div><h2>Employee directory</h2><p>Search and manage office and field workforce records.</p></div><span className="preview-pill">API CONNECTION PENDING</span></div>
  <section className="employee-tools"><input aria-label="Search employees" placeholder="Search by name, employee ID or email" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter employment status" value={status} onChange={e=>setStatus(e.target.value as Status)}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="ON_LEAVE">On leave</option><option value="NOTICE_PERIOD">Notice period</option><option value="EXITED">Exited</option></select></section>
  <section className="employee-table-wrap"><div className="employee-table-head"><b>Employee records</b><span>{filtered.length} records in preview</span></div><div className="employee-empty"><span className="employee-empty-icon">♙</span><h3>No employee records connected</h3><p>This screen is ready for the Employees API. Real employee information will appear after authentication and API integration.</p><Link href="/employees/new" className="employee-secondary">Open employee form</Link></div></section>
  <p className="employee-privacy">Employee personal, contact and employment data must only be accessed by authorized HR roles.</p><footer className="page-footer">HR Hub Services · Employee Management · Frontend preview</footer></section></main>;
}
