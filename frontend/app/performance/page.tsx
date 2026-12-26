"use client";
import Link from "next/link";
import {FormEvent,useCallback,useEffect,useState} from "react";
import {apiRequest,type Employee,type EmployeeList} from "../../lib/api";
import {useAuth} from "../../context/auth-context";

type Review={id:string;cycleName:string;periodStart:string;periodEnd:string;status:string;rating?:number|null;strengths?:string|null;improvements?:string|null;feedback?:string|null;employee:{id:string;employeeCode:string;firstName:string;lastName?:string|null;department?:{name:string}|null};reviewer:{firstName:string;lastName?:string|null};goals:{id:string;title:string;target?:string|null;status:string}[]};
const MANAGERS=["Super Admin","HR Admin","HR Executive","Department Manager"];
const fmt=(v:string)=>new Date(v).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
export default function PerformancePage(){
 const {token,user}=useAuth();const manager=(user?.roles||[]).some(r=>MANAGERS.includes(r));
 const [reviews,setReviews]=useState<Review[]>([]);const [employees,setEmployees]=useState<Employee[]>([]);
 const [open,setOpen]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const [form,setForm]=useState({employeeId:"",reviewerId:"",cycleName:"Annual Review 2026",periodStart:"2026-01-01",periodEnd:"2026-12-31"});
 const load=useCallback(async()=>{if(!token)return;try{setReviews(await apiRequest<Review[]>("/performance",token));if(manager){const e=await apiRequest<EmployeeList>("/employees?page=1&limit=100",token);setEmployees(e.items.filter(x=>x.employmentStatus!=="EXITED"));}}catch(e){setError((e as {message?:string}).message||"Performance data load nahi hua.");}},[token,manager]);
 useEffect(()=>{void load();},[load]);
 async function create(e:FormEvent){e.preventDefault();if(!token)return;setBusy(true);setError("");setNotice("");try{await apiRequest("/performance/reviews",token,{method:"POST",body:JSON.stringify(form)});setNotice("Performance review create ho gaya.");setOpen(false);await load();}catch(e){setError((e as {message?:string}).message||"Review create nahi hua.");}finally{setBusy(false);}}
 async function changeStatus(id:string,status:string){if(!token)return;setBusy(true);setError("");try{await apiRequest("/performance/reviews/"+id,token,{method:"PATCH",body:JSON.stringify({status})});setNotice("Review status update ho gaya.");await load();}catch(e){setError((e as {message?:string}).message||"Update fail hua.");}finally{setBusy(false);}}
 if(!token)return <main className="login-required"><h1>Sign in required</h1><Link href="/login">Go to login</Link></main>;
 const field:React.CSSProperties={width:"100%",padding:11,border:"1px solid #d9deea",borderRadius:9,background:"#fff",color:"#172033",font:"inherit",marginTop:6};
 const panel:React.CSSProperties={background:"#fff",border:"1px solid #e5e9f1",borderRadius:14,padding:18,marginBottom:16};
 const btn:React.CSSProperties={background:"#263b80",color:"#fff",border:0,borderRadius:9,padding:"10px 15px",fontWeight:600,cursor:"pointer"};
 return <main className="app-shell"><aside className="sidebar"><Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link><Link className="side-link" href="/employees">♙ <span>Employees</span></Link><Link className="side-link" href="/tasks">☷ <span>Tasks</span></Link><Link className="side-link selected" href="/performance">★ <span>Performance</span></Link></aside>
 <section className="main-area"><header className="top-header"><div><span className="overline">PEOPLE DEVELOPMENT</span><h1>Performance Management</h1></div>{manager&&<button style={btn} onClick={()=>setOpen(v=>!v)}>＋ New review</button>}</header>
 <div className="employee-intro"><div><h2>{manager?"Performance reviews":"My performance"}</h2><p>Review cycles, goals, ratings and feedback.</p></div><span className="preview-pill">LIVE API</span></div>
 {error&&<p className="api-error" role="alert">{error}</p>}{notice&&<p role="status" style={{color:"#167447"}}>{notice}</p>}
 {open&&manager&&<section style={panel}><h2>Create review</h2><form onSubmit={create} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12}}>
 <label>Employee<select required style={field} value={form.employeeId} onChange={e=>setForm({...form,employeeId:e.target.value})}><option value="">Select employee</option>{employees.map(e=><option key={e.id} value={e.id}>{e.employeeCode} — {e.firstName} {e.lastName||""}</option>)}</select></label>
 <label>Reviewer<select required style={field} value={form.reviewerId} onChange={e=>setForm({...form,reviewerId:e.target.value})}><option value="">Select reviewer</option>{employees.map(e=><option key={e.id} value={e.id}>{e.employeeCode} — {e.firstName} {e.lastName||""}</option>)}</select></label>
 <label>Review cycle<input required maxLength={100} style={field} value={form.cycleName} onChange={e=>setForm({...form,cycleName:e.target.value})}/></label>
 <label>Period start<input required type="date" style={field} value={form.periodStart} onChange={e=>setForm({...form,periodStart:e.target.value})}/></label>
 <label>Period end<input required type="date" style={field} value={form.periodEnd} onChange={e=>setForm({...form,periodEnd:e.target.value})}/></label>
 <div style={{gridColumn:"1 / -1",display:"flex",gap:8}}><button disabled={busy||!employees.length} style={btn}>{busy?"Saving…":"Create review"}</button><button type="button" style={{...btn,background:"#eef1f7",color:"#263044"}} onClick={()=>setOpen(false)}>Cancel</button></div>
 </form></section>}
 <section style={panel}><h2>Reviews ({reviews.length})</h2>{!reviews.length?<p style={{color:"#667085"}}>Abhi koi performance review nahi hai.</p>:<div style={{display:"grid",gap:12}}>{reviews.map(r=><article key={r.id} style={{border:"1px solid #e7eaf1",borderRadius:11,padding:14}}>
 <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h3 style={{margin:"0 0 6px"}}>{r.cycleName}</h3><p style={{margin:0,color:"#687386",fontSize:13}}>{r.employee.firstName} {r.employee.lastName||""} ({r.employee.employeeCode}) · Reviewer: {r.reviewer.firstName} {r.reviewer.lastName||""}</p><p style={{margin:"7px 0",fontSize:13}}>Period: {fmt(r.periodStart)} – {fmt(r.periodEnd)} · Rating: {r.rating??"Pending"}/5</p></div>
 <select aria-label="Review status" disabled={busy||!manager} value={r.status} onChange={e=>void changeStatus(r.id,e.target.value)} style={{...field,width:"auto",margin:0}}>{["DRAFT","SUBMITTED","ACKNOWLEDGED","CLOSED"].map(s=><option key={s}>{s}</option>)}</select></div>
 {r.feedback&&<p><b>Feedback:</b> {r.feedback}</p>}{r.strengths&&<p><b>Strengths:</b> {r.strengths}</p>}{r.improvements&&<p><b>Improvements:</b> {r.improvements}</p>}
 {r.goals?.length>0&&<div><b>Goals</b><ul>{r.goals.map(g=><li key={g.id}>{g.title} — {g.status}{g.target?" · Target: "+g.target:""}</li>)}</ul></div>}
 {r.status==="SUBMITTED"&&!manager&&<button style={btn} disabled={busy} onClick={()=>void changeStatus(r.id,"ACKNOWLEDGED")}>Acknowledge review</button>}
 </article>)}</div>}</section><footer className="page-footer">HR Hub Services · Performance and appraisal</footer></section></main>;
}
