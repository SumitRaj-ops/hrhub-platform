"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type Shift = { id: string; name: string; code: string; startTime: string; endTime: string; graceMinutes: number; breakMinutes: number; isActive: boolean };
const HR_ROLES = ["Super Admin", "HR Admin", "HR Executive", "Department Manager", "Field Supervisor"];
const ADMIN_ROLES = ["Super Admin", "HR Admin", "HR Executive"];
const emptyForm = { name: "", code: "", startTime: "09:00", endTime: "18:00", graceMinutes: 10, breakMinutes: 60, isActive: true };

export default function ShiftsPage() {
  const { token, user, logout } = useAuth();
  const roles = user?.roles || [];
  const canView = roles.some((role) => HR_ROLES.includes(role));
  const canManage = roles.some((role) => ADMIN_ROLES.includes(role));
  const [items, setItems] = useState<Shift[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!token || !canView) return;
    try { setItems(await apiRequest<Shift[]>("/attendance/shifts", token)); }
    catch (e) { setError((e as { message?: string }).message || "Shifts could not be loaded."); }
  }, [token, canView]);

  useEffect(() => { void load(); }, [load]);

  function edit(item: Shift) {
    setEditing(item.id);
    setForm({ name: item.name, code: item.code, startTime: item.startTime, endTime: item.endTime, graceMinutes: item.graceMinutes, breakMinutes: item.breakMinutes, isActive: item.isActive });
    setError(""); setMessage("");
  }

  function reset() { setEditing(null); setForm(emptyForm); }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !canManage) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const payload = { ...form, code: form.code.trim().toUpperCase() };
      await apiRequest<Shift>(editing ? "/attendance/shifts/" + editing : "/attendance/shifts", token, {
        method: editing ? "PATCH" : "POST", body: JSON.stringify(payload),
      });
      setMessage(editing ? "Shift updated successfully." : "Shift created successfully.");
      reset(); await load();
    } catch (e) { setError((e as { message?: string }).message || "Could not save shift."); }
    finally { setBusy(false); }
  }

  if (!token) return <main className="login-required"><h1>Sign in required</h1><Link href="/login" className="employee-primary">Go to login</Link></main>;
  if (!canView) return <main className="login-required"><h1>Access restricted</h1><p>Only HR roles can view shift management.</p><Link href="/dashboard" className="employee-primary">Back to dashboard</Link></main>;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link>
        <p className="side-caption">WORKSPACE</p>
        <Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link>
        <Link className="side-link" href="/attendance">◷ <span>My Attendance</span></Link>
        <Link className="side-link selected" href="/shifts">◴ <span>Shift Management</span></Link>
        <Link className="side-link" href="/employees">♙ <span>Employees</span></Link>
        <div className="sidebar-footer">{user?.email}<small><button className="logout-link" onClick={logout}>Sign out</button></small></div>
      </aside>
      <section className="main-area">
        <header className="top-header"><div><span className="overline">TIME & ATTENDANCE</span><h1>Shift Management</h1></div><Link href="/dashboard" className="back-link">← Dashboard</Link></header>
        <div className="employee-intro"><div><h2>Work shifts</h2><p>Manage shift timings, grace periods and break duration.</p></div><span className="preview-pill">LIVE API</span></div>
        {canManage && <section className="employee-table-wrap" style={{ padding: 24, marginBottom: 20 }}>
          <h2>{editing ? "Edit shift" : "Create new shift"}</h2>
          <form onSubmit={submit} className="employee-form">
            <div className="employee-form-grid">
              <label>Shift name<input required minLength={2} maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="General Shift" /></label>
              <label>Shift code<input required minLength={2} maxLength={20} value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="GEN-01" /></label>
              <label>Start time<input required type="time" value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} /></label>
              <label>End time<input required type="time" value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} /></label>
              <label>Grace period (minutes)<input required type="number" min="0" max="240" value={form.graceMinutes} onChange={e => setForm({ ...form, graceMinutes: Number(e.target.value) })} /></label>
              <label>Break duration (minutes)<input required type="number" min="0" max="360" value={form.breakMinutes} onChange={e => setForm({ ...form, breakMinutes: Number(e.target.value) })} /></label>
            </div>
            {editing && <label className="employee-check"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} /> Active shift</label>}
            <div className="attendance-actions"><button className="employee-primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Create shift"}</button>{editing && <button type="button" className="back-link" onClick={reset}>Cancel</button>}</div>
          </form>
        </section>}
        {message && <p className="employee-form-message">{message}</p>}
        {error && <p className="api-error" role="alert">{error}</p>}
        <section className="employee-table-wrap" style={{ padding: 24 }}>
          <h2>All shifts ({items.length})</h2>
          {items.length === 0 ? <p>No shifts found.</p> : <div className="employee-live-list">{items.map(item => <div className="employee-live-row" key={item.id}>
            <span><b>{item.name}</b><small>{item.code} · {item.startTime} – {item.endTime}</small></span>
            <span><b>{item.graceMinutes} min grace · {item.breakMinutes} min break</b><small>{item.isActive ? "Active" : "Inactive"}</small></span>
            {canManage && <button type="button" className="back-link" onClick={() => edit(item)}>Edit</button>}
          </div>)}</div>}
        </section>
        <footer className="page-footer">HR Hub Services · Shift administration</footer>
      </section>
    </main>
  );
}
