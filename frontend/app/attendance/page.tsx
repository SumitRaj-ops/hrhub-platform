"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type AttendanceRecord = { id: string; source: "OFFICE" | "FIELD"; status: string; checkInAt: string; checkOutAt?: string | null; shift?: { name: string } | null; breaks?: { startedAt: string; endedAt?: string | null }[] };
type Geo = { latitude: number; longitude: number };
function time(value?: string | null) { return value ? new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—"; }

export default function AttendancePage() {
  const { token, user, logout } = useAuth();
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [source, setSource] = useState<"OFFICE" | "FIELD">("OFFICE");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!token) return;
    try { setRecord(await apiRequest<AttendanceRecord | null>("/attendance/me", token)); }
    catch (e) { setError((e as { message?: string }).message || "Could not load today's attendance."); }
  }, [token]);
  useEffect(() => { void load(); }, [load]);

  const getLocation = () => new Promise<Geo>((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Location is not supported by this device/browser.")); return; }
    navigator.geolocation.getCurrentPosition(
      p => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => reject(new Error("Location permission was not granted. Allow it in browser settings and try again.")),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });

  async function act(kind: "check-in" | "check-out") {
    if (!token) return;
    setBusy(true); setError(""); setMessage("");
    try {
      let payload: Record<string, unknown> = {};
      if (kind === "check-in") payload.source = source;
      if (source === "FIELD" || (kind === "check-out" && record?.source === "FIELD")) {
        payload = { ...payload, ...(await getLocation()), locationConsent: true };
      }
      const result = await apiRequest<AttendanceRecord>("/attendance/" + kind, token, { method: "POST", body: JSON.stringify(payload) });
      setRecord(result);
      setMessage(kind === "check-in" ? "Check-in recorded successfully." : "Check-out recorded successfully.");
    } catch (e) { setError((e as { message?: string }).message || "Attendance action failed."); }
    finally { setBusy(false); }
  }

  if (!token) return <main className="login-required"><h1>Sign in required</h1><Link href="/login" className="employee-primary">Go to login</Link></main>;
  const checkedIn = !!record; const checkedOut = !!record?.checkOutAt;
  return (
    <main className="app-shell">
      <aside className="sidebar"><Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link><Link className="side-link" href="/attendance">◷ <span>My Attendance</span></Link><Link className="side-link" href="/attendance/requests">▤ <span>Attendance Requests</span></Link><div className="sidebar-footer">{user?.email}<small><button className="logout-link" onClick={logout}>Sign out</button></small></div></aside>
      <section className="main-area">
        <header className="top-header"><div><span className="overline">TIME & ATTENDANCE</span><h1>My Attendance</h1></div><Link href="/dashboard" className="back-link">← Dashboard</Link></header>
        <div className="employee-intro"><div><h2>Today's attendance</h2><p>Record your workday check-in and check-out.</p></div><span className="preview-pill">LIVE API</span></div>
        <section className="employee-table-wrap attendance-card">
          <div className="attendance-status"><span className={checkedOut ? "attendance-dot done" : checkedIn ? "attendance-dot active" : "attendance-dot"}></span><div><b>{checkedOut ? "Workday completed" : checkedIn ? "You are checked in" : "Not checked in yet"}</b><small>{record?.status || "No attendance record for today"}</small></div></div>
          <div className="attendance-times"><div><small>CHECK IN</small><strong>{time(record?.checkInAt)}</strong></div><div><small>CHECK OUT</small><strong>{time(record?.checkOutAt)}</strong></div><div><small>WORK MODE</small><strong>{record?.source || "—"}</strong></div></div>
          {!checkedIn && <div className="attendance-actions"><label htmlFor="work-source">Work location</label><select id="work-source" value={source} onChange={e => setSource(e.target.value as "OFFICE" | "FIELD")}><option value="OFFICE">Office</option><option value="FIELD">Field (one-time GPS permission)</option></select><button className="employee-primary" disabled={busy} onClick={() => void act("check-in")}>{busy ? "Please wait…" : "Check in"}</button></div>}
          {checkedIn && !checkedOut && <div className="attendance-actions"><button className="employee-primary" disabled={busy} onClick={() => void act("check-out")}>{busy ? "Please wait…" : "Check out"}</button></div>}
          {message && <p className="employee-form-message">{message}</p>}{error && <p className="api-error" role="alert">{error}</p>}
          <p className="employee-privacy">Field attendance asks for location only when you tap Check in or Check out. HR Hub does not continuously track your location.</p>
        </section>
        <footer className="page-footer">HR Hub Services · Attendance self-service</footer>
      </section>
    </main>
  );
}
