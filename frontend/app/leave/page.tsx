"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type LeaveRequest = { id:string; leaveType:string; isHalfDay?:boolean; startDate:string; endDate:string; totalDays:number; reason:string; status:string; decisionNote?:string|null; createdAt:string; employee?:{employeeCode:string;firstName:string;lastName?:string|null;department?:{name:string}|null} };
type Holiday = { id:string; name:string; holidayDate:string; isOptional:boolean; description?:string|null };
type LeaveBalance = { id:string; leaveType:string; openingBalance:number; carriedForward:number; accrued:number; used:number; adjustments:number; available:number };
const HR_ROLES = ["Super Admin","HR Admin","HR Executive","Department Manager","Field Supervisor"];
const HR_ADMIN = ["Super Admin","HR Admin","HR Executive"];
const TYPES = ["CASUAL","SICK","EARNED","COMP_OFF","UNPAID","OTHER"];
const dateLabel = (v:string) => new Date(v).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
const today = () => new Date().toLocaleDateString("en-CA");

export default function LeavePage() {
  const { token, user, logout } = useAuth();
  const roles = user?.roles || [];
  const canReview = roles.some(r=>HR_ROLES.includes(r));
  const canCreateHoliday = roles.some(r=>HR_ADMIN.includes(r));
  const [items,setItems] = useState<LeaveRequest[]>([]);
  const [pending,setPending] = useState<LeaveRequest[]>([]);
  const [holidays,setHolidays] = useState<Holiday[]>([]);
  const [balances,setBalances] = useState<LeaveBalance[]>([]);
  const [type,setType] = useState("CASUAL");
  const [start,setStart] = useState(today());
  const [end,setEnd] = useState(today());
  const [reason,setReason] = useState("");
  const [halfDay,setHalfDay] = useState(false);
  const [note,setNote] = useState("");
  const [holidayName,setHolidayName] = useState("");
  const [holidayDate,setHolidayDate] = useState(today());
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");

  const load = useCallback(async()=>{
    if(!token) return;
    try {
      const [mine, days, currentBalances] = await Promise.all([
        apiRequest<LeaveRequest[]>("/leave/requests/me",token),
        apiRequest<Holiday[]>("/leave/holidays",token),
        apiRequest<LeaveBalance[]>("/leave/balances/me",token)
      ]);
      setItems(mine); setHolidays(days); setBalances(currentBalances);
      if(canReview) setPending(await apiRequest<LeaveRequest[]>("/leave/requests/pending",token));
    } catch(e) { setError((e as {message?:string}).message || "Leave data load nahi hua."); }
  },[token,canReview]);
  useEffect(()=>{void load();},[load]);

  async function submit(e:FormEvent) {
    e.preventDefault(); if(!token) return;
    setBusy(true);setError("");setMessage("");
    try {
      await apiRequest("/leave/requests",token,{method:"POST",body:JSON.stringify({leaveType:type,startDate:start,endDate:halfDay?start:end,isHalfDay:halfDay,reason})});
      setReason("");setHalfDay(false);setEnd(start);setMessage("Leave request submit ho gayi.");await load();
    } catch(e) {setError((e as {message?:string}).message || "Leave submit nahi hui.");}
    finally {setBusy(false);}
  }
  async function cancel(id:string) {
    if(!token) return;setBusy(true);setError("");setMessage("");
    try {await apiRequest("/leave/requests/"+id+"/cancel",token,{method:"PATCH"});setMessage("Pending request cancel ho gayi.");await load();}
    catch(e){setError((e as {message?:string}).message || "Cancel nahi hua.");}finally{setBusy(false);}
  }
  async function decide(id:string,decision:"APPROVED"|"REJECTED") {
    if(!token) return;setBusy(true);setError("");setMessage("");
    try {await apiRequest("/leave/requests/"+id+"/decision",token,{method:"PATCH",body:JSON.stringify({decision,note:note.trim()||undefined})});setNote("");setMessage("Leave request "+(decision==="APPROVED"?"approve":"reject")+" ho gayi.");await load();}
    catch(e){setError((e as {message?:string}).message || "Decision save nahi hua.");}finally{setBusy(false);}
  }
  async function addHoliday(e:FormEvent) {
    e.preventDefault();if(!token)return;setBusy(true);setError("");setMessage("");
    try {await apiRequest("/leave/holidays",token,{method:"POST",body:JSON.stringify({name:holidayName,holidayDate,isOptional:false})});setHolidayName("");setMessage("Holiday add ho gaya.");await load();}
    catch(e){setError((e as {message?:string}).message || "Holiday add nahi hua.");}finally{setBusy(false);}
  }

  if(!token) return <main className="login-required"><h1>Sign in required</h1><Link href="/login" className="employee-primary">Go to login</Link></main>;
  return <main className="app-shell">
    <aside className="sidebar"><Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link><Link className="side-link" href="/attendance">◷ <span>My Attendance</span></Link><Link className="side-link selected" href="/leave">▤ <span>Leave & Holidays</span></Link>{canCreateHoliday&&<Link className="side-link" href="/leave/policies">⚙ <span>Leave Policies</span></Link>}<div className="sidebar-footer">{user?.email}<small><button className="logout-link" onClick={logout}>Sign out</button></small></div></aside>
    <section className="main-area">
      <header className="top-header"><div><span className="overline">TIME OFF MANAGEMENT</span><h1>Leave & Holidays</h1></div><Link href="/dashboard" className="back-link">← Dashboard</Link></header>
      {message&&<p className="employee-form-message">{message}</p>}{error&&<p className="api-error" role="alert">{error}</p>}
      <section className="employee-table-wrap" style={{padding:24,marginBottom:20}}>
        <h2>My leave balance</h2>
        {balances.length===0?<p>Leave balances abhi configured nahi hain. HR se leave policy set karwayein.</p>:<div className="employee-live-list">{balances.map(b=><div className="employee-live-row" key={b.id}><span><b>{b.leaveType}</b><small>Opening {b.openingBalance} · Carry forward {b.carriedForward} · Accrued {b.accrued.toFixed(2)} · Used {b.used}</small></span><span><b>{b.available.toFixed(2)} days</b><small>Available</small></span></div>)}</div>}
      </section>
      <section className="employee-table-wrap" style={{padding:24,marginBottom:20}}>
        <h2>Apply for leave</h2><p>Dates inclusive working days ke hisaab se count hongi. COMP_OFF ke liye available overtime credits use honge. Half-day sirf ek date ke liye hai.</p>
        <form onSubmit={submit} className="employee-form-grid">
          <label>Leave type<select value={type} onChange={e=>setType(e.target.value)}>{TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
          <label>From date<input type="date" min={today()} value={start} onChange={e=>{setStart(e.target.value);if(end<e.target.value)setEnd(e.target.value);}} required /></label>
          <label>To date<input type="date" min={start} value={halfDay?start:end} disabled={halfDay} onChange={e=>setEnd(e.target.value)} required /></label><label style={{display:"flex",alignItems:"center",gap:8}}><input type="checkbox" checked={halfDay} onChange={e=>{setHalfDay(e.target.checked);if(e.target.checked)setEnd(start);}}/> Half-day leave (0.5 day)</label>
          <label className="full-width">Reason<textarea minLength={5} maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Leave lene ka reason likhein..." required /></label>
          <button className="employee-primary" disabled={busy}> {busy?"Please wait…":"Submit leave request"} </button>
        </form>
      </section>
      <section className="employee-table-wrap" style={{padding:24,marginBottom:20}}>
        <h2>My leave requests</h2>
        {items.length===0?<p>Abhi koi leave request nahi hai.</p>:<div className="employee-live-list">{items.map(x=><div className="employee-live-row" key={x.id}><span><b>{x.leaveType} · {dateLabel(x.startDate)} – {dateLabel(x.endDate)}</b><small>{x.totalDays} day(s){x.isHalfDay?" · Half-day":""} · {x.reason}</small>{x.decisionNote&&<small>Note: {x.decisionNote}</small>}</span><span><b>{x.status}</b><small>{dateLabel(x.createdAt)}</small>{x.status==="PENDING"&&<button className="logout-link" disabled={busy} onClick={()=>void cancel(x.id)}>Cancel request</button>}</span></div>)}</div>}
      </section>
      {canReview&&<section className="employee-table-wrap" style={{padding:24,marginBottom:20}}>
        <h2>Pending approvals</h2>
        <label>Decision note (optional)<input value={note} maxLength={500} onChange={e=>setNote(e.target.value)} placeholder="Approval / rejection note" /></label>
        {pending.length===0?<p>Koi pending leave request nahi hai.</p>:<div className="employee-live-list">{pending.map(x=><div className="employee-live-row" key={x.id}><span><b>{x.employee?.firstName} {x.employee?.lastName||""} · {x.employee?.employeeCode}</b><small>{x.employee?.department?.name||"—"} · {x.leaveType}</small><small>{dateLabel(x.startDate)} – {dateLabel(x.endDate)} · {x.totalDays} day(s){x.isHalfDay?" · Half-day":""}</small><small>{x.reason}</small></span><span><button className="employee-primary" disabled={busy} onClick={()=>void decide(x.id,"APPROVED")}>Approve</button><button className="logout-link" disabled={busy} onClick={()=>void decide(x.id,"REJECTED")}>Reject</button></span></div>)}</div>}
      </section>}
      <section className="employee-table-wrap" style={{padding:24,marginBottom:20}}>
        <h2>Holiday calendar</h2>
        {holidays.length===0?<p>Holiday calendar abhi empty hai.</p>:<div className="employee-live-list">{holidays.map(h=><div className="employee-live-row" key={h.id}><span><b>{h.name}</b><small>{h.description||"Company holiday"}</small></span><span><b>{dateLabel(h.holidayDate)}</b><small>{h.isOptional?"Optional":"Company holiday"}</small></span></div>)}</div>}
        {canCreateHoliday&&<form onSubmit={addHoliday} className="employee-form-grid" style={{marginTop:20}}><label>Holiday name<input value={holidayName} onChange={e=>setHolidayName(e.target.value)} minLength={2} maxLength={120} required /></label><label>Date<input type="date" value={holidayDate} onChange={e=>setHolidayDate(e.target.value)} required /></label><button className="employee-primary" disabled={busy}>Add holiday</button></form>}
      </section>
      <footer className="page-footer">HR Hub Services · Leave self-service and approvals</footer>
    </section>
  </main>;
}
