"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export default function EmployeeProfilePage() {
  const params = useParams<{id:string}>();
  const employeeId = params?.id ?? "[employee-id]";
  return <main className="app-shell"><aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/">▦ <span>Overview</span></Link><Link className="side-link selected" href="/employees">♙ <span>Employees</span></Link><Link className="side-link" href="/organization">⌂ <span>Organization</span></Link><div className="sidebar-footer"><span className="online-dot"/> Internal workspace<small>Development preview</small></div></aside>
  <section className="main-area"><header className="top-header"><div><span className="overline">PEOPLE MANAGEMENT</span><h1>Employee profile</h1></div><Link href="/employees" className="back-link">← Employee directory</Link></header>
  <div className="employee-profile-hero"><div className="employee-profile-avatar">ER</div><div><span className="preview-pill">PROFILE TEMPLATE</span><h2>Employee record</h2><p>Record reference: {employeeId}</p></div><span className="profile-status-preview">API pending</span></div>
  <div className="employee-profile-grid"><section className="employee-profile-card"><h3>Employment information</h3><dl><div><dt>Employee ID</dt><dd>—</dd></div><div><dt>Department</dt><dd>Not connected</dd></div><div><dt>Designation</dt><dd>Not connected</dd></div><div><dt>Branch</dt><dd>Not connected</dd></div><div><dt>Reporting manager</dt><dd>Not connected</dd></div><div><dt>Joining date</dt><dd>—</dd></div><div><dt>Employment status</dt><dd>—</dd></div></dl></section>
  <section className="employee-profile-card"><h3>Contact information</h3><dl><div><dt>Work email</dt><dd>—</dd></div><div><dt>Phone</dt><dd>—</dd></div></dl><div className="employee-form-note">Personal and sensitive details will be shown only after role-based access checks are implemented.</div></section></div>
  <section className="employee-profile-card employee-history"><h3>Employee activity</h3><p>Joining, department changes, manager changes and status history will appear here after audit and profile APIs are connected.</p></section>
  <p className="employee-privacy">No live employee data is displayed on this template. Connect authentication and the employee detail API before use.</p><footer className="page-footer">HR Hub Services · Employee Profile · Frontend preview</footer></section></main>;
}
