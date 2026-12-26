"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest, API_BASE_URL } from "../../lib/api";
import { useAuth } from "../../context/auth-context";

type Job = { id:string; title:string; jobCode:string; status:string; employmentType:string; location?:string|null; department?:{name:string}|null; _count?:{candidates:number} };
type Candidate = { id:string; firstName:string; lastName?:string|null; email?:string|null; phone?:string|null; stage:string; source?:string|null; resumeObjectKey?:string|null };
const JOB_STATES = ["DRAFT","OPEN","ON_HOLD","CLOSED","CANCELLED"];
const STAGES = ["APPLIED","SHORTLISTED","INTERVIEW","SELECTED","REJECTED","WITHDRAWN"];

export default function RecruitmentPage() {
  const { token, user } = useAuth();
  const [jobs,setJobs] = useState<Job[]>([]);
  const [selected,setSelected] = useState<Job|null>(null);
  const [candidates,setCandidates] = useState<Candidate[]>([]);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [showJob,setShowJob] = useState(false);
  const [showCandidate,setShowCandidate] = useState(false);
  const [jobForm,setJobForm] = useState({title:"",jobCode:"",employmentType:"FULL_TIME",location:"",description:""});
  const [candidateForm,setCandidateForm] = useState({firstName:"",lastName:"",email:"",phone:"",source:""});
  const canUse = (user?.roles||[]).some(r=>["Super Admin","HR Admin","HR Executive"].includes(r));

  const loadJobs = useCallback(async()=>{
    if(!token)return;
    try { const rows=await apiRequest<Job[]>("/recruitment/jobs",token); setJobs(rows); }
    catch(e){setError((e as {message?:string}).message||"Vacancies load nahi hui.");}
  },[token]);
  const loadCandidates = useCallback(async(job:Job)=>{
    if(!token)return;
    setSelected(job);
    try { setCandidates(await apiRequest<Candidate[]>(`/recruitment/jobs/${job.id}/candidates`,token)); }
    catch(e){setError((e as {message?:string}).message||"Candidates load nahi hue.");}
  },[token]);
  useEffect(()=>{void loadJobs();},[loadJobs]);

  async function createJob(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault(); if(!token)return; setBusy(true);setError("");setNotice("");
    try { const job=await apiRequest<Job>("/recruitment/jobs",token,{method:"POST",body:JSON.stringify(jobForm)});setNotice("Vacancy create ho gayi.");setShowJob(false);setJobForm({title:"",jobCode:"",employmentType:"FULL_TIME",location:"",description:""});await loadJobs();setSelected(job);setCandidates([]); }
    catch(err){setError((err as {message?:string}).message||"Vacancy create nahi hui.");} finally{setBusy(false);}
  }
  async function changeStatus(job:Job,status:string){
    if(!token)return;setBusy(true);setError("");setNotice("");
    try{await apiRequest<Job>(`/recruitment/jobs/${job.id}/status`,token,{method:"PATCH",body:JSON.stringify({status})});setNotice("Vacancy status update ho gaya.");await loadJobs();setSelected({...job,status});}
    catch(e){setError((e as {message?:string}).message||"Status update nahi hua.");}finally{setBusy(false);}
  }
  async function addCandidate(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(!token||!selected)return;setBusy(true);setError("");setNotice("");
    try{await apiRequest<Candidate>(`/recruitment/jobs/${selected.id}/candidates`,token,{method:"POST",body:JSON.stringify(candidateForm)});setNotice("Candidate add ho gaya.");setShowCandidate(false);setCandidateForm({firstName:"",lastName:"",email:"",phone:"",source:""});await loadCandidates(selected);}
    catch(err){setError((err as {message?:string}).message||"Candidate add nahi hua.");}finally{setBusy(false);}
  }

  async function uploadResume(candidate:Candidate,file?:File){
    if(!token||!file)return;
    if(file.type!=="application/pdf"){setError("Sirf PDF resume upload karein.");return;}
    if(file.size>5*1024*1024){setError("Resume 5 MB se chhota hona chahiye.");return;}
    setBusy(true);setError("");setNotice("");
    try{
      const form=new FormData();form.append("file",file);
      const response=await fetch(API_BASE_URL+`/recruitment/candidates/${candidate.id}/resume`,{method:"POST",headers:{Authorization:"Bearer "+token},body:form});
      const payload=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(typeof payload?.message==="string"?payload.message:"Resume upload nahi hua.");
      setNotice("Candidate ka resume securely upload ho gaya.");
      if(selected)await loadCandidates(selected);
    }catch(e){setError((e as Error).message||"Resume upload nahi hua.");}
    finally{setBusy(false);}
  }
  async function downloadResume(candidate:Candidate){
    if(!token)return;setBusy(true);setError("");
    try{
      const response=await fetch(API_BASE_URL+`/recruitment/candidates/${candidate.id}/resume`,{headers:{Authorization:"Bearer "+token}});
      if(!response.ok){const payload=await response.json().catch(()=>null);throw new Error(typeof payload?.message==="string"?payload.message:"Resume download nahi hua.");}
      const blob=await response.blob();const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download="candidate-resume.pdf";document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);
    }catch(e){setError((e as Error).message||"Resume download nahi hua.");}
    finally{setBusy(false);}
  }

  async function changeStage(candidate:Candidate,stage:string){
    if(!token)return;setBusy(true);setError("");setNotice("");
    try{await apiRequest<Candidate>(`/recruitment/candidates/${candidate.id}/stage`,token,{method:"PATCH",body:JSON.stringify({stage})});setNotice("Candidate stage update ho gaya.");if(selected)await loadCandidates(selected);}
    catch(e){setError((e as {message?:string}).message||"Stage update nahi hua.");}finally{setBusy(false);}
  }

  if(!token)return <main className="login-required"><h1>Sign in required</h1><Link href="/login">Go to login</Link></main>;
  if(!canUse)return <main className="login-required"><h1>Access restricted</h1><p>Recruitment module sirf HR Admin, HR Executive aur Super Admin ke liye hai.</p><Link href="/dashboard">Dashboard</Link></main>;

  const field:React.CSSProperties={width:"100%",padding:"11px 12px",border:"1px solid #d9deea",borderRadius:9,background:"#fff",color:"#172033",font:"inherit",marginTop:6};
  const panel:React.CSSProperties={background:"#fff",border:"1px solid #e5e9f1",borderRadius:14,padding:18,marginBottom:16};
  const primary:React.CSSProperties={background:"#263b80",color:"#fff",border:0,borderRadius:9,padding:"10px 15px",fontWeight:600,cursor:"pointer"};
  return <main className="app-shell">
    <aside className="sidebar"><Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link><Link className="side-link" href="/employees">♙ <span>Employees</span></Link><Link className="side-link selected" href="/recruitment">♧ <span>Recruitment</span></Link><Link className="side-link" href="/organization">⌂ <span>Organization</span></Link><Link className="side-link" href="/payroll">₹ <span>Payroll</span></Link></aside>
    <section className="main-area"><header className="top-header"><div><span className="overline">TALENT ACQUISITION</span><h1>Recruitment</h1></div><button style={primary} onClick={()=>setShowJob(v=>!v)}>＋ Create vacancy</button></header>
      <div className="employee-intro"><div><h2>Hiring workspace</h2><p>Vacancies aur candidates ko ek jagah manage karein.</p></div><span className="preview-pill">LIVE API</span></div>
      {error&&<p className="api-error" role="alert">{error}</p>}{notice&&<p role="status" style={{color:"#167447",margin:"10px 0"}}>{notice}</p>}
      {showJob&&<section style={panel}><h2>Create job opening</h2><form onSubmit={createJob} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12}}>
        <label>Job title<input required minLength={2} style={field} value={jobForm.title} onChange={e=>setJobForm({...jobForm,title:e.target.value})}/></label>
        <label>Job code<input required minLength={2} style={field} value={jobForm.jobCode} onChange={e=>setJobForm({...jobForm,jobCode:e.target.value.toUpperCase()})}/></label>
        <label>Employment type<select style={field} value={jobForm.employmentType} onChange={e=>setJobForm({...jobForm,employmentType:e.target.value})}><option value="FULL_TIME">Full time</option><option value="PART_TIME">Part time</option><option value="CONTRACT">Contract</option><option value="INTERN">Intern</option><option value="TEMPORARY">Temporary</option></select></label>
        <label>Location<input style={field} value={jobForm.location} onChange={e=>setJobForm({...jobForm,location:e.target.value})}/></label>
        <label style={{gridColumn:"1 / -1"}}>Description<textarea style={field} rows={3} value={jobForm.description} onChange={e=>setJobForm({...jobForm,description:e.target.value})}/></label>
        <div style={{gridColumn:"1 / -1",display:"flex",gap:8}}><button disabled={busy} style={primary}>{busy?"Saving…":"Save vacancy"}</button><button type="button" onClick={()=>setShowJob(false)} style={{...primary,background:"#eef1f7",color:"#263044"}}>Cancel</button></div>
      </form></section>}
      <section style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><h2>Job openings ({jobs.length})</h2><button onClick={()=>void loadJobs()} style={{...primary,background:"#eef1f7",color:"#263044"}}>Refresh</button></div>
        {jobs.length===0?<p style={{color:"#667085"}}>Abhi koi vacancy nahi hai. Pehli vacancy create karein.</p>:<div style={{display:"grid",gap:9}}>{jobs.map(job=><div key={job.id} style={{border:"1px solid #e7eaf1",borderRadius:10,padding:12,display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap",background:selected?.id===job.id?"#f3f6ff":"#fff"}}>
          <button onClick={()=>void loadCandidates(job)} style={{border:0,background:"transparent",textAlign:"left",cursor:"pointer",color:"#18233b",flex:"1 1 200px"}}><b>{job.title}</b><div style={{fontSize:12,color:"#687386",marginTop:4}}>{job.jobCode} · {job.employmentType} · {job.location||"Location not set"} · {job._count?.candidates??0} candidates</div></button>
          <select aria-label={`Status for ${job.title}`} disabled={busy} value={job.status} onChange={e=>void changeStatus(job,e.target.value)} style={{...field,width:"auto",margin:0}}>{JOB_STATES.map(s=><option key={s} value={s}>{s.replace("_"," ")}</option>)}</select>
        </div>)}</div>}
      </section>
      {selected&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><div><h2>{selected.title} — Candidates</h2><p style={{color:"#667085",marginTop:4}}>{selected.jobCode} · {selected.status}</p></div><button disabled={selected.status!=="OPEN"} onClick={()=>setShowCandidate(v=>!v)} style={primary}>＋ Add candidate</button></div>
        {selected.status!=="OPEN"&&<p style={{color:"#946200"}}>Candidate add karne ke liye vacancy status OPEN hona chahiye.</p>}
        {showCandidate&&<form onSubmit={addCandidate} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:10,margin:"14px 0",padding:12,background:"#f7f8fb",borderRadius:10}}>
          <label>First name<input required style={field} value={candidateForm.firstName} onChange={e=>setCandidateForm({...candidateForm,firstName:e.target.value})}/></label><label>Last name<input style={field} value={candidateForm.lastName} onChange={e=>setCandidateForm({...candidateForm,lastName:e.target.value})}/></label><label>Email<input type="email" style={field} value={candidateForm.email} onChange={e=>setCandidateForm({...candidateForm,email:e.target.value})}/></label><label>Phone<input style={field} value={candidateForm.phone} onChange={e=>setCandidateForm({...candidateForm,phone:e.target.value})}/></label><label>Source<input placeholder="Referral, website…" style={field} value={candidateForm.source} onChange={e=>setCandidateForm({...candidateForm,source:e.target.value})}/></label><div style={{display:"flex",gap:8,alignItems:"end"}}><button disabled={busy} style={primary}>Save candidate</button><button type="button" onClick={()=>setShowCandidate(false)} style={{...primary,background:"#eef1f7",color:"#263044"}}>Cancel</button></div>
        </form>}
        {candidates.length===0?<p style={{color:"#667085"}}>Is vacancy ke liye abhi candidates nahi hain.</p>:<div style={{display:"grid",gap:8,marginTop:12}}>{candidates.map(c=><div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",padding:11,border:"1px solid #e7eaf1",borderRadius:9}}><div style={{minWidth:180,flex:"1 1 180px"}}><b>{c.firstName} {c.lastName||""}</b><div style={{fontSize:12,color:"#687386"}}>{c.email||"No email"} · {c.phone||"No phone"} · {c.source||"Source not set"}</div><div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginTop:8}}>{c.resumeObjectKey?<button type="button" disabled={busy} onClick={()=>void downloadResume(c)} style={{...primary,padding:"6px 10px"}}>Download resume</button>:<span style={{fontSize:12,color:"#687386"}}>No resume attached</span>}<label style={{fontSize:12,color:"#263b80",cursor:"pointer"}}> {c.resumeObjectKey?"Replace PDF":"Upload PDF"} <input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{const file=e.target.files?.[0];void uploadResume(c,file);e.currentTarget.value="";}} style={{display:"block",maxWidth:190,fontSize:12,marginTop:4}}/></label></div></div><select aria-label={`Hiring stage for ${c.firstName}`} disabled={busy} value={c.stage} onChange={e=>void changeStage(c,e.target.value)} style={{...field,width:"auto",margin:0}}>{STAGES.map(s=><option key={s} value={s}>{s}</option>)}</select></div>)}</div>}
      </section>}
      <footer className="page-footer">HR Hub Services · Recruitment management · Candidate resumes: private PDF upload/download</footer>
    </section>
  </main>;
}
