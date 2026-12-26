"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type AuditItem = {
  id: string; action: string; entityType: string; entityId?: string | null;
  ipAddress?: string | null; metadata?: unknown; createdAt: string;
  actor?: { email: string } | null;
};
type AuditResponse = {
  items: AuditItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export default function AuditLogsPage() {
  const { token, user, logout } = useAuth();
  const allowed = (user?.roles || []).some((r) => ["Super Admin", "HR Admin"].includes(r));
  const [data, setData] = useState<AuditResponse | null>(null);
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token || !allowed) return;
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (action.trim()) params.set("action", action.trim());
      if (entityType.trim()) params.set("entityType", entityType.trim());
      setData(await apiRequest<AuditResponse>(`/audit-logs?${params.toString()}`, token));
    } catch (e) {
      setError((e as { message?: string }).message || "Audit history could not be loaded.");
    } finally { setLoading(false); }
  }, [token, allowed, page, action, entityType]);

  useEffect(() => { void load(); }, [load]);

  if (!token) return <main className="login-required"><h1>Sign in required</h1><Link href="/login" className="employee-primary">Go to login</Link></main>;
  if (!allowed) return <main className="login-required"><h1>Access restricted</h1><p>Only Super Admin and HR Admin can view audit history.</p><Link href="/dashboard" className="employee-primary">Back to dashboard</Link></main>;

  return <main className="app-shell">
    <aside className="sidebar">
      <Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link>
      <p className="side-caption">WORKSPACE</p>
      <Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link>
      <Link className="side-link" href="/employees">♙ <span>Employees</span></Link>
      <Link className="side-link" href="/organization">⌂ <span>Organization</span></Link>
      <Link className="side-link" href="/payroll">₹ <span>Payroll</span></Link>
      <Link className="side-link selected" href="/audit-logs">◷ <span>Audit Logs</span></Link>
      <div className="sidebar-footer">{user?.email}<small><button className="logout-link" onClick={logout}>Sign out</button></small></div>
    </aside>
    <section className="main-area">
      <header className="top-header"><div><span className="overline">SECURITY & COMPLIANCE</span><h1>Audit Logs</h1></div><span className="preview-pill">ADMIN ONLY</span></header>
      <div className="employee-intro"><div><h2>Activity history</h2><p>Review recorded changes and actions across HR Hub Services.</p></div></div>
      <section className="employee-tools">
        <input aria-label="Filter by action" placeholder="Filter action (e.g. LOGIN)" value={action} onChange={e => { setAction(e.target.value); setPage(1); }} />
        <input aria-label="Filter by entity type" placeholder="Entity type (e.g. Employee)" value={entityType} onChange={e => { setEntityType(e.target.value); setPage(1); }} />
        <button className="employee-secondary" onClick={() => { setAction(""); setEntityType(""); setPage(1); }}>Clear filters</button>
      </section>
      {error && <p className="api-error" role="alert">{error}</p>}
      <section className="employee-table-wrap">
        <div className="employee-table-head"><b>Recorded activities</b><span>{data?.pagination.total ?? 0} records</span></div>
        {loading ? <p className="api-loading">Loading audit history…</p> : data?.items.length ? <div className="employee-live-list">
          <div className="employee-live-row employee-live-header"><span>Activity</span><span>Performed by</span><span>Record</span><span>Date & time</span></div>
          {data.items.map(item => <div className="employee-live-row" key={item.id}>
            <span><b>{item.action}</b><small>{item.entityType}</small></span>
            <span>{item.actor?.email || "System"}</span>
            <span>{item.entityId || "—"}</span>
            <span>{new Date(item.createdAt).toLocaleString()}</span>
          </div>)}
        </div> : !error ? <div className="employee-empty"><h3>No activity records found</h3><p>Newly recorded actions will appear here.</p></div> : null}
        <div className="employee-table-head">
          <button className="employee-secondary" disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span>Page {data?.pagination.page ?? page} of {data?.pagination.totalPages ?? 0}</span>
          <button className="employee-secondary" disabled={!data || page >= data.pagination.totalPages || loading} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      </section>
      <p className="employee-privacy">Audit records are read-only in this screen. Access is restricted by the backend to Super Admin and HR Admin.</p>
      <footer className="page-footer">HR Hub Services · Audit history</footer>
    </section>
  </main>;
}
