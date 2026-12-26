"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, type Employee, type EmployeeList } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type Task = {
  id:string; title:string; description?:string|null; priority:string; status:string; dueDate?:string|null;
  assignedTo:{id:string;employeeCode:string;firstName:string;lastName?:string|null;department?:{name:string}|null};
  createdBy?:{email:string}; activities?:{id:string;action:string;note?:string|null;createdAt:string}[];
};
const MANAGER_ROLES=["Super Admin","HR Admin","HR Executive","Department Manager","Field Supervisor"];
const STATUSES=["TODO","IN_PROGRESS","IN_REVIEW","COMPLETED","CANCELLED"];
const PRIORITIES=["LOW","MEDIUM","HIGH","URGENT"];
const dateLabel=(v?:string|null)=>v?new Date(v).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"No due date";

export default function TasksPage(){
  const {token,user}=useAuth();
  const roles=user?.roles||[];
  const canManage=roles.some(r=>MANAGER_ROLES.includes(r));
  const [tasks,setTasks]=useState<Task[]>([]);
  const [employees,setEmployees]=useState<Employee[]>([]);
  const [showForm,setShowForm]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [form,setForm]=useState({title:"",description:"",assignedToId:"",priority:"MEDIUM",dueDate:""});
  const load=useCallback(async()=>{
    if(!token)return;
    try{
      const rows=await apiRequest<Task[]>("/tasks",token);setTasks(rows);
      if(canManage){
        const list=await apiRequest<EmployeeList>("/employees?page=1&limit=100",token);
        setEmployees(list.items.filter(e=>e.employmentStatus!=="EXITED"));
      }
    }catch(e){setError((e as {message?:string}).message||"Tasks load nahi hue.");}
  },[token,canManage]);
  useEffect(()=>{void load();},[load]);
  async function createTask(e:FormEvent){
    e.preventDefault();if(!token)return;setBusy(true);setError("");setNotice("");
    try{
      await apiRequest("/tasks",token,{method:"POST",body:JSON.stringify({...form,dueDate:form.dueDate||undefined,description:form.description||undefined})});
      setNotice("Task successfully assign ho gaya.");setShowForm(false);
      setForm({title:"",description:"",assignedToId:"",priority:"MEDIUM",dueDate:""});await load();
    }catch(e){setError((e as {message?:string}).message||"Task assign nahi hua.");}
    finally{setBusy(false);}
  }
  async function updateStatus(task:Task,status:string){
    if(!token)return;setBusy(true);setError("");setNotice("");
    try{
      await apiRequest("/tasks/"+task.id+"/status",token,{method:"PATCH",body:JSON.stringify({status})});
      setNotice("Task status update ho gaya.");await load();
    }catch(e){setError((e as {message?:string}).message||"Status update nahi hua.");}
    finally{setBusy(false);}
  }
  if(!token)return <main className="login-required"><h1>Sign in required</h1><Link href="/login">Go to login</Link></main>;
  const field:React.CSSProperties={width:"100%",padding:"11px 12px",border:"1px solid #d9deea",borderRadius:9,background:"#fff",color:"#172033",font:"inherit",marginTop:6};
  const panel:React.CSSProperties={background:"#fff",border:"1px solid #e5e9f1",borderRadius:14,padding:18,marginBottom:16};
  const primary:React.CSSProperties={background:"#263b80",color:"#fff",border:0,borderRadius:9,padding:"10px 15px",fontWeight:600,cursor:"pointer"};
  return <main className="app-shell">
    <aside className="sidebar"><Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link><Link className="side-link" href="/attendance">◷ <span>My Attendance</span></Link><Link className="side-link" href="/leave">▤ <span>Leave & Holidays</span></Link><Link className="side-link selected" href="/tasks">☷ <span>Tasks</span></Link></aside>
    <section className="main-area">
      <header className="top-header"><div><span className="overline">WORK MANAGEMENT</span><h1>Tasks & Projects</h1></div>{canManage&&<button style={primary} onClick={()=>setShowForm(v=>!v)}>＋ Assign task</button>}</header>
      <div className="employee-intro"><div><h2>{canManage?"Team task board":"My tasks"}</h2><p>Assigned work, priority aur progress yahan manage karein.</p></div><span className="preview-pill">LIVE API</span></div>
      {error&&<p className="api-error" role="alert">{error}</p>}{notice&&<p role="status" style={{color:"#167447",margin:"10px 0"}}>{notice}</p>}
      {showForm&&canManage&&<section style={panel}><h2>Assign new task</h2><form onSubmit={createTask} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12}}>
        <label>Task title<input required minLength={3} maxLength={160} style={field} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
        <label>Assign to employee<select required style={field} value={form.assignedToId} onChange={e=>setForm({...form,assignedToId:e.target.value})}><option value="">Select employee</option>{employees.map(emp=><option key={emp.id} value={emp.id}>{emp.employeeCode} — {emp.firstName} {emp.lastName||""}</option>)}</select></label>
        <label>Priority<select style={field} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{PRIORITIES.map(p=><option key={p} value={p}>{p}</option>)}</select></label>
        <label>Due date<input type="date" style={field} value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label>
        <label style={{gridColumn:"1 / -1"}}>Description<textarea rows={3} maxLength={3000} style={field} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
        <div style={{gridColumn:"1 / -1",display:"flex",gap:8}}><button disabled={busy||!employees.length} style={primary}>{busy?"Saving…":"Assign task"}</button><button type="button" onClick={()=>setShowForm(false)} style={{...primary,background:"#eef1f7",color:"#263044"}}>Cancel</button></div>
        {!employees.length&&<p>No active employee records found.</p>}
      </form></section>}
      <section style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><h2>Tasks ({tasks.length})</h2><button onClick={()=>void load()} style={{...primary,background:"#eef1f7",color:"#263044"}}>Refresh</button></div>
        {!tasks.length?<p style={{color:"#667085"}}>Abhi koi task assigned nahi hai.</p>:<div style={{display:"grid",gap:12,marginTop:12}}>{tasks.map(task=><article key={task.id} style={{border:"1px solid #e7eaf1",borderRadius:11,padding:14}}>
          <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",alignItems:"start"}}><div style={{flex:"1 1 220px"}}><h3 style={{margin:"0 0 6px"}}>{task.title}</h3><p style={{fontSize:13,color:"#687386",margin:"0 0 8px"}}>Assigned to: {task.assignedTo.firstName} {task.assignedTo.lastName||""} ({task.assignedTo.employeeCode}) · {task.assignedTo.department?.name||"No department"}</p>{task.description&&<p style={{margin:"8px 0",whiteSpace:"pre-wrap"}}>{task.description}</p>}<p style={{fontSize:12,color:"#687386",margin:"8px 0 0"}}>Priority: <b>{task.priority}</b> · Due: {dateLabel(task.dueDate)}</p></div>
          <select aria-label={"Status for "+task.title} disabled={busy} value={task.status} onChange={e=>void updateStatus(task,e.target.value)} style={{...field,width:"auto",margin:0}}>{STATUSES.filter(s=>canManage||s!=="CANCELLED").map(s=><option key={s} value={s}>{s.replace("_"," ")}</option>)}</select></div>
          {task.activities?.length? <p style={{fontSize:12,color:"#687386",marginBottom:0}}>Latest activity: {task.activities[0].action.replaceAll("_"," ")} · {dateLabel(task.activities[0].createdAt)}</p>:null}
        </article>)}</div>}
      </section>
      <footer className="page-footer">HR Hub Services · Task assignment and progress tracking</footer>
    </section>
  </main>;
}
