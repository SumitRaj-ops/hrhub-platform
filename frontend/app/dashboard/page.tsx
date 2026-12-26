"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest, type Employee, type EmployeeList } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

const HR_ROLES = ["Super Admin", "HR Admin", "HR Executive", "Department Manager", "Field Supervisor"];

export default function DashboardPage() {
  const { token, user, logout } = useAuth();
  const roles = user?.roles || [];
  const isHr = roles.some((role) => HR_ROLES.includes(role));
  const [profile, setProfile] = useState<Employee | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    const load = async () => {
      try {
        if (isHr) {
          const result = await apiRequest<EmployeeList>("/employees?page=1&limit=1", token);
          if (active) setCount(result.pagination.total);
        } else {
          const result = await apiRequest<Employee>("/employees/me", token);
          if (active) setProfile(result);
        }
      } catch (err) {
        const message = (err as { message?: string })?.message || "Dashboard data could not be loaded.";
        if (active) setError(message);
      }
    };
    void load();
    return () => { active = false; };
  }, [token, isHr]);

  if (!token) return null;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link>
        <p className="side-caption">WORKSPACE</p>
        <Link className="side-link selected" href="/dashboard">▦ <span>Dashboard</span></Link>
        <Link className="side-link" href="/attendance">◷ <span>My Attendance</span></Link><Link className="side-link" href="/leave">▤ <span>Leave & Holidays</span></Link><Link className="side-link" href="/tasks">☷ <span>Tasks</span></Link><Link className="side-link" href="/notifications">♢ <span>Notifications</span></Link>{isHr && <Link className="side-link" href="/reports">▥ <span>Reports & Analytics</span></Link>}<Link className="side-link" href="/expenses">₹ <span>Expenses</span></Link>{roles.some((role) => ["Super Admin", "HR Admin", "HR Executive", "Accounts"].includes(role)) && <Link className="side-link" href="/assets">▣ <span>Assets</span></Link>}{isHr && <Link className="side-link" href="/performance">★ <span>Performance</span></Link>}{!isHr && <Link className="side-link" href="/my-documents">▧ <span>My Documents</span></Link>}
        {isHr && <><Link className="side-link" href="/employees">♙ <span>Employees</span></Link><Link className="side-link" href="/employee-lifecycle">✓ <span>Onboarding & Exit</span></Link><Link className="side-link" href="/training">▣ <span>Learning & Training</span></Link><Link className="side-link" href="/recruitment">♧ <span>Recruitment</span></Link><Link className="side-link" href="/organization">⌂ <span>Organization</span></Link><Link className="side-link" href="/payroll">₹ <span>Payroll</span></Link>{roles.some((role) => ["Super Admin", "HR Admin"].includes(role)) && <Link className="side-link" href="/audit-logs">◷ <span>Audit Logs</span></Link>}{roles.some((role) => ["Super Admin", "HR Admin", "HR Executive"].includes(role)) && <Link className="side-link" href="/shifts">◴ <span>Shift Management</span></Link>}</>}
        <div className="sidebar-footer">{user?.email}<small><button className="logout-link" onClick={logout}>Sign out</button></small></div>
      </aside>
      <section className="main-area">
        <header className="top-header"><div><span className="overline">HR HUB SERVICES</span><h1>{isHr ? "Management Dashboard" : "My Dashboard"}</h1></div><span className="preview-pill">{roles.join(" · ") || "USER"}</span></header>
        {error && <p className="api-error" role="alert">{error}</p>}
        {isHr ? (
          <>
            <div className="employee-intro"><div><h2>Welcome back</h2><p>Here is your HR workspace overview.</p></div><span className="preview-pill">LIVE DATA</span></div>
            <section className="employee-table-wrap" style={{ padding: 24 }}>
              <p className="overline">TOTAL EMPLOYEES</p><h2 style={{ fontSize: 36, margin: "8px 0" }}>{count === null ? "…" : count}</h2>
              <p>Employee records currently in HR Hub.</p>
              <Link href="/employees" className="employee-primary">Open employee directory →</Link>
            </section>
          </>
        ) : (
          <>
            <div className="employee-intro"><div><h2>Hello{profile ? ", " + profile.firstName : ""}!</h2><p>Your personal HR workspace.</p></div><span className="preview-pill">EMPLOYEE SELF SERVICE</span></div>
            <section className="employee-table-wrap" style={{ padding: 24 }}>
              <h2>My profile</h2>
              {profile ? <div className="employee-live-list">
                <div className="employee-live-row"><span><b>Employee ID</b><small>{profile.employeeCode}</small></span><span><b>Name</b><small>{profile.firstName} {profile.lastName || ""}</small></span></div>
                <div className="employee-live-row"><span><b>Work email</b><small>{profile.workEmail || "—"}</small></span><span><b>Phone</b><small>{profile.phone || "—"}</small></span></div>
                <div className="employee-live-row"><span><b>Department</b><small>{profile.department?.name || "—"}</small></span><span><b>Designation</b><small>{profile.designation?.title || "—"}</small></span></div>
                <div className="employee-live-row"><span><b>Branch</b><small>{profile.branch?.name || "—"}</small></span><span><b>Employment status</b><small>{profile.employmentStatus}</small></span></div>
                <div className="employee-live-row"><span><b>Assigned shift</b><small>{profile.shift ? `${profile.shift.name} (${profile.shift.code})` : "Not assigned"}</small></span><span><b>Shift timing</b><small>{profile.shift ? `${profile.shift.startTime} – ${profile.shift.endTime}` : "—"}</small></span></div>
              </div> : <p>Loading your employee profile…</p>}
            </section>
          </>
        )}
        <footer className="page-footer">HR Hub Services · Secure role-based workspace</footer>
      </section>
    </main>
  );
}
