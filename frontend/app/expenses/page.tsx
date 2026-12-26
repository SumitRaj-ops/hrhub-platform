"use client";
import Link from "next/link";
import { FormEvent,useCallback,useEffect,useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/auth-context";
type Expense={id:string;category:string;description:string;amount:string|number;expenseDate:string;status:string;decisionNote?:string|null;paidAt?:string|null;employee:{id:string;employeeCode:string;firstName:string;lastName?:string|null;department?:{name:string}|null}};
const REVIEW_ROLES=["Super Admin","HR Admin","HR Executive","Department Manager","Field Supervisor"];
const MONEY=(n:string|number)=>"₹"+Number(n).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const DATE=(v:string)=>new Date(v).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
export default function ExpensesPage(){
 const {token,user}=useAuth();const roles=user?.roles||[];const canReview=roles.some(r=>REVIEW_ROLES.includes(r));const canPay=roles.some(r=>["Super Admin","Accounts"].includes(r));
 const [rows,setRows]=useState<Expense[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const [form,setForm]=useState({category:"TRAVEL",description:"",amount:"",expenseDate:new Date().toISOString().slice(0,10)});
 const load=useCallback(async()=>{if(!token)return;try{setRows(await apiRequest<Expense[]>("/expenses",token));setError("");}catch(e){setError((e as {message?:string}).message||"Expenses load nahi hue.");}},[token]);
 useEffect(()=>{void load();},[load]);
 async function submit(e:FormEvent){e.preventDefault();if(!token)return;setBusy(true);setError("");setNotice("");try{await apiRequest("/expenses",token,{method:"POST",body:JSON.stringify({...form,amount:Number(form.amount)})});setNotice("Expense request submit ho gayi.");setForm({...form,description:"",amount:""});await load();}catch(e){setError((e as {message?:string}).message||"Submit nahi hua.");}finally{setBusy(false);}}
 async function act(id:string,action:"decision"|"paid",body?:object){if(!token)return;setBusy(true);setError("");setNotice("");try{await apiRequest("/expenses/"+id+"/"+action,token,{method:"PATCH",body:body?JSON.stringify(body):undefined});setNotice("Expense status update ho gaya.");await load();}catch(e){setError((e as {message?:string}).message||"Update nahi hua.");}finally{setBusy(false);}}
 if(!token)return <main className="login-required"><h1>Sign in required</h1><Link href="/login">Go to login</Link></main>;
 const field:React.CSSProperties={width:"100%",padding:"11px 12px",border:"1px solid #d9deea",borderRadius:9,background:"#fff",color:"#172033",font:"inherit",marginTop:6};
 const panel:React.CSSProperties={background:"#fff",border:"1px solid #e5e9f1",borderRadius:14,padding:18,marginBottom:16};
 const button:React.CSSProperties={background:"#263b80",color:"#fff",border:0,borderRadius:9,padding:"9px 13px",fontWeight:600,cursor:"pointer"};
 return <main className="app-shell"><aside className="sidebar"><Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link><Link className="side-link" href="/attendance">◷ <span>Attendance</span></Link><Link className="side-link" href="/leave">▤ <span>Leave</span></Link><Link className="side-link" href="/tasks">☷ <span>Tasks</span></Link><Link className="side-link selected" href="/expenses">₹ <span>Expenses</span></Link></aside>
 <section className="main-area"><header className="top-header"><div><span className="overline">FINANCE / REIMBURSEMENT</span><h1>Expense Management</h1></div><span className="preview-pill">LIVE API</span></header>
 <div className="employee-intro"><div><h2>{canReview?"Team expense claims":"My expense claims"}</h2><p>Travel, food, fuel and other work-related reimbursements.</p></div><button style={{...button,background:"#eef1f7",color:"#263044"}} onClick={()=>void load()}>Refresh</button></div>
 {error&&<p className="api-error" role="alert">{error}</p>}{notice&&<p role="status" style={{color:"#167447"}}>{notice}</p>}
 <section style={panel}><h2>Submit an expense</h2><form onSubmit={submit} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12}}>
 <label>Category<select style={field} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["TRAVEL","FOOD","ACCOMMODATION","OFFICE_SUPPLIES","FUEL","COMMUNICATION","OTHER"].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Amount (₹)<input required type="number" min="0.01" max="10000000" step="0.01" style={field} value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label>
 <label>Expense date<input required type="date" style={field} value={form.expenseDate} onChange={e=>setForm({...form,expenseDate:e.target.value})}/></label>
 <label style={{gridColumn:"1 / -1"}}>Description<textarea required minLength={3} maxLength={2000} rows={3} style={field} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
 <div><button disabled={busy} style={button}>{busy?"Saving…":"Submit claim"}</button></div></form><p style={{fontSize:12,color:"#687386"}}>Receipt upload will be added in a later phase. Submit only genuine work expenses.</p></section>
 <section style={panel}><h2>Expense claims ({rows.length})</h2>{!rows.length?<p style={{color:"#687386"}}>No expense claims yet.</p>:<div style={{display:"grid",gap:12}}>{rows.map(row=><article key={row.id} style={{border:"1px solid #e7eaf1",borderRadius:11,padding:14}}>
 <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h3 style={{margin:"0 0 5px"}}>{row.category.replaceAll("_"," ") } · {MONEY(row.amount)}</h3><p style={{margin:"0 0 7px",color:"#687386",fontSize:13}}>{row.employee.firstName} {row.employee.lastName||""} ({row.employee.employeeCode}) · {DATE(row.expenseDate)}</p><p style={{margin:0,whiteSpace:"pre-wrap"}}>{row.description}</p>{row.decisionNote&&<p style={{fontSize:13,color:"#687386"}}>Note: {row.decisionNote}</p>}</div><span className="preview-pill">{row.status}</span></div>
 {canReview&&row.status==="PENDING"&&<div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}><button disabled={busy} style={button} onClick={()=>void act(row.id,"decision",{status:"APPROVED"})}>Approve</button><button disabled={busy} style={{...button,background:"#9b2c2c"}} onClick={()=>{const note=window.prompt("Reason for rejection (optional):")||"";void act(row.id,"decision",{status:"REJECTED",decisionNote:note});}}>Reject</button></div>}
 {canPay&&row.status==="APPROVED"&&<button disabled={busy} style={{...button,marginTop:12}} onClick={()=>{if(window.confirm("Confirm that this reimbursement has actually been paid?"))void act(row.id,"paid");}}>Mark as paid</button>}
 </article>)}</div>}</section><footer className="page-footer">HR Hub Services · Expense reimbursement workflow</footer></section></main>;
}