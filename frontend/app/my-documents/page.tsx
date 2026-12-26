"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL, apiRequest, type Employee } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type EmployeeDocument = {
  id: string; documentType: string; displayName: string; mimeType: string;
  sizeBytes: number; expiresAt?: string | null; createdAt: string;
};

export default function MyDocumentsPage() {
  const { token, user, logout } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true); setError("");
    try {
      const profile = await apiRequest<Employee>("/employees/me", token);
      setEmployee(profile);
      const response = await fetch(API_BASE_URL + "/employees/" + profile.id + "/documents", {
        headers: { Authorization: "Bearer " + token }, cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Documents could not be loaded.");
      setDocuments(data as EmployeeDocument[]);
    } catch (e) {
      setError((e as { message?: string }).message || "Could not load your documents.");
    } finally { setLoading(false); }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  async function download(doc: EmployeeDocument) {
    if (!token || !employee) return;
    setBusyId(doc.id); setError("");
    try {
      const response = await fetch(API_BASE_URL + "/employees/" + employee.id + "/documents/" + doc.id + "/download", {
        headers: { Authorization: "Bearer " + token }, cache: "no-store",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || "Download failed.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = doc.displayName; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError((e as { message?: string }).message || "Download failed.");
    } finally { setBusyId(""); }
  }

  if (!token) return <main className="login-required"><h1>Sign in required</h1><Link href="/login" className="employee-primary">Go to login</Link></main>;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link>
        <p className="side-caption">WORKSPACE</p>
        <Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link>
        <Link className="side-link" href="/attendance">◷ <span>My Attendance</span></Link>
        <Link className="side-link" href="/leave">▤ <span>Leave & Holidays</span></Link>
        <Link className="side-link selected" href="/my-documents">▧ <span>My Documents</span></Link>
        <div className="sidebar-footer">{user?.email}<small><button className="logout-link" onClick={logout}>Sign out</button></small></div>
      </aside>
      <section className="main-area">
        <header className="top-header"><div><span className="overline">EMPLOYEE SELF SERVICE</span><h1>My Documents</h1></div><Link href="/dashboard" className="back-link">← Dashboard</Link></header>
        <div className="employee-intro"><div><h2>{employee ? employee.firstName + "'s documents" : "Your documents"}</h2><p>Private documents shared with you by the HR team.</p></div><span className="preview-pill">PRIVATE FILES</span></div>
        {error && <p className="api-error" role="alert">{error}</p>}
        <section className="employee-table-wrap">
          {loading ? <p className="api-loading">Loading your documents…</p> : (
            <div className="employee-documents-list">
              {documents.map(doc => (
                <article className="employee-document-row" key={doc.id}>
                  <div className="employee-document-icon">{doc.documentType === "PDF" ? "PDF" : "IMG"}</div>
                  <div className="employee-document-info"><b>{doc.displayName}</b><small>{doc.documentType} · {(doc.sizeBytes / 1024).toFixed(0)} KB · Added {new Date(doc.createdAt).toLocaleDateString("en-IN")}</small>{doc.expiresAt && <small>Expires {new Date(doc.expiresAt).toLocaleDateString("en-IN")}</small>}</div>
                  <button className="employee-secondary" type="button" disabled={!!busyId} onClick={() => void download(doc)}>{busyId === doc.id ? "Downloading…" : "Download"}</button>
                </article>
              ))}
              {!documents.length && <div className="employee-empty"><div className="employee-empty-icon">▧</div><h3>No documents available</h3><p>Your HR team has not shared any documents with you yet. Contact HR if you expected a file here.</p></div>}
            </div>
          )}
        </section>
        <p className="employee-privacy">Only documents linked to your employee profile are shown. Downloads are authorized by the HR Hub server; files are not made public.</p>
        <footer className="page-footer">HR Hub Services · My Documents</footer>
      </section>
    </main>
  );
}
