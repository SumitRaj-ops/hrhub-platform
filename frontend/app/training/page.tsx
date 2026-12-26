"use client";
import Link from "next/link";
import { FormEvent,useCallback,useEffect,useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/auth-context";
type Lesson={id:string;title:string;content?:string|null;resourceUrl?:string|null;sortOrder:number};
type Question={question:string;options:string[]};
type Assessment={id:string;title:string;passMark:number;questions:Question[]};
type Enrollment={id:string;completedAt?:string|null;certificateCode?:string|null;lessonCompletions:{lessonId:string}[];assessmentAttempts:{assessmentId:string;score:number;passed:boolean}[]};
type Course={id:string;title:string;description?:string|null;category?:string|null;level:string;isPublished:boolean;lessons:Lesson[];assessments:Assessment[];enrollments:Enrollment[]};
const HR=["Super Admin","HR Admin","HR Executive"];
export default function TrainingPage(){
 const {token,user}=useAuth();const roles=user?.roles||[];const canManage=roles.some(r=>HR.includes(r));
 const [courses,setCourses]=useState<Course[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");const [showForm,setShowForm]=useState(false);
 const [form,setForm]=useState({title:"",description:"",category:"",lessons:""});
 const [quizQuestion,setQuizQuestion]=useState("");const [quizOptions,setQuizOptions]=useState("Option A, Option B");const [correctIndex,setCorrectIndex]=useState("0");
 const [answers,setAnswers]=useState<Record<string,number[]>>({});
 const load=useCallback(async()=>{if(!token)return;try{setCourses(await apiRequest<Course[]>("/training",token));}catch(e){setError((e as {message?:string}).message||"Training data load nahi hua.");}},[token]);
 useEffect(()=>{void load();},[load]);
 async function createCourse(e:FormEvent){e.preventDefault();if(!token)return;setBusy(true);setError("");setNotice("");try{
  const lessons=form.lessons.split("\n").map(x=>x.trim()).filter(Boolean).map(title=>({title}));
  const questions=quizQuestion.trim()?[{question:quizQuestion.trim(),options:quizOptions.split(",").map(x=>x.trim()).filter(Boolean),correctIndex:Number(correctIndex)}]:[];
  await apiRequest("/training/courses",token,{method:"POST",body:JSON.stringify({...form,lessons,questions})});
  setForm({title:"",description:"",category:"",lessons:""});setQuizQuestion("");setShowForm(false);setNotice("Training course create ho gaya.");await load();
 }catch(e){setError((e as {message?:string}).message||"Course create nahi hua.");}finally{setBusy(false);}}
 async function action(path:string,method="POST",body?:unknown){if(!token)return;setBusy(true);setError("");setNotice("");try{await apiRequest(path,token,{method,body:body===undefined?undefined:JSON.stringify(body)});setNotice("Training progress update ho gaya.");await load();}catch(e){setError((e as {message?:string}).message||"Action complete nahi hua.");}finally{setBusy(false);}}
 if(!token)return <main className="login-required"><h1>Sign in required</h1><Link href="/login">Go to login</Link></main>;
 const field:React.CSSProperties={width:"100%",padding:"11px 12px",border:"1px solid #d9deea",borderRadius:9,background:"#fff",color:"#172033",font:"inherit",marginTop:6};
 const button:React.CSSProperties={background:"#263b80",color:"#fff",border:0,borderRadius:9,padding:"10px 15px",fontWeight:600,cursor:"pointer"};
 const panel:React.CSSProperties={background:"#fff",border:"1px solid #e5e9f1",borderRadius:14,padding:18,marginBottom:16};
 return <main className="app-shell"><aside className="sidebar"><Link href="/dashboard" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">PEOPLE DEVELOPMENT</p><Link className="side-link" href="/dashboard">▦ <span>Dashboard</span></Link><Link className="side-link selected" href="/training">▣ <span>Learning & Training</span></Link><Link className="side-link" href="/tasks">☷ <span>Tasks</span></Link><div className="sidebar-footer">{user?.email}</div></aside><section className="main-area">
 <header className="top-header"><div><span className="overline">PEOPLE DEVELOPMENT</span><h1>Learning & Training</h1></div>{canManage&&<button style={button} onClick={()=>setShowForm(v=>!v)}>＋ Create course</button>}</header>
 <div className="employee-intro"><div><h2>Course catalogue</h2><p>Training lessons, employee progress, assessments and completion certificates.</p></div><span className="preview-pill">LEARNING HUB</span></div>
 {error&&<p className="api-error" role="alert">{error}</p>}{notice&&<p role="status" style={{color:"#167447"}}>{notice}</p>}
 {showForm&&canManage&&<section style={panel}><h2>Create training course</h2><form onSubmit={createCourse} style={{display:"grid",gap:12}}>
 <label>Course title<input required minLength={3} maxLength={180} style={field} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 <label>Category<input style={field} value={form.category} onChange={e=>setForm({...form,category:e.target.value})} placeholder="e.g. Safety, Compliance, Skills"/></label>
 <label>Description<textarea rows={2} style={field} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
 <label>Lessons (one title per line)<textarea required rows={4} style={field} value={form.lessons} onChange={e=>setForm({...form,lessons:e.target.value})} placeholder={"Introduction\nCompany policies\nPractical training"}/></label>
 <details><summary>Optional assessment (one question)</summary><label>Question<input style={field} value={quizQuestion} onChange={e=>setQuizQuestion(e.target.value)} placeholder="Question text"/></label><label>Options (comma separated)<input style={field} value={quizOptions} onChange={e=>setQuizOptions(e.target.value)}/></label><label>Correct option index (starting from 0)<input type="number" min="0" style={field} value={correctIndex} onChange={e=>setCorrectIndex(e.target.value)}/></label></details>
 <div><button disabled={busy} style={button}>{busy?"Saving…":"Save course"}</button> <button type="button" style={{...button,background:"#eef1f7",color:"#263044"}} onClick={()=>setShowForm(false)}>Cancel</button></div></form></section>}
 {!courses.length?<section style={panel}><h3>No courses available</h3><p>HR team ke publish karne ke baad courses yahan dikhenge.</p></section>:courses.map(course=>{
 const enrollment=course.enrollments?.[0];const completedLessons=new Set(enrollment?.lessonCompletions?.map(x=>x.lessonId)||[]);
 const enrolled=!!enrollment;const pct=course.lessons.length?Math.round(completedLessons.size/course.lessons.length*100):0;
 return <section key={course.id} style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><div><h2 style={{margin:"0 0 5px"}}>{course.title}</h2><p style={{margin:"0 0 8px",color:"#667085"}}>{course.category||"General"} · {course.level} · {course.lessons.length} lessons</p>{course.description&&<p>{course.description}</p>}</div><span className="preview-pill">{course.isPublished?"PUBLISHED":"DRAFT"}</span></div>
 {canManage?<div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"12px 0"}}><button disabled={busy} style={button} onClick={()=>void action("/training/courses/"+course.id+"/publish","PATCH",{isPublished:!course.isPublished})}>{course.isPublished?"Unpublish":"Publish"}</button><span style={{alignSelf:"center",color:"#667085"}}>{course.enrollments?.length||0} enrolments</span></div>:!enrolled?<button disabled={busy||!course.isPublished} style={button} onClick={()=>void action("/training/courses/"+course.id+"/enroll")}>Enroll in course</button>:<div style={{margin:"12px 0"}}><b>My progress: {pct}%</b><div style={{height:8,background:"#e8edf5",borderRadius:8,marginTop:7}}><div style={{height:8,width:pct+"%",background:"#23865b",borderRadius:8}}/></div></div>}
 {enrolled&&<div style={{display:"grid",gap:10,marginTop:12}}><h3>Lessons</h3>{course.lessons.map(lesson=><div key={lesson.id} style={{border:"1px solid #e7eaf1",borderRadius:10,padding:12}}><div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center"}}><b>{lesson.sortOrder+1}. {lesson.title}</b>{completedLessons.has(lesson.id)?<span style={{color:"#167447"}}>Completed</span>:<button disabled={busy} style={button} onClick={()=>void action("/training/enrollments/"+enrollment.id+"/lessons/"+lesson.id+"/complete","PATCH")}>Mark complete</button>}</div>{lesson.content&&<p>{lesson.content}</p>}{lesson.resourceUrl&&<a href={lesson.resourceUrl} target="_blank" rel="noreferrer">Open resource</a>}</div>)}
 {course.assessments.map(a=><div key={a.id} style={{border:"1px solid #e7eaf1",borderRadius:10,padding:12}}><h3>{a.title} (Pass: {a.passMark}%)</h3>{a.questions.map((q,i)=><fieldset key={i} style={{border:0,padding:0,margin:"10px 0"}}><legend>{q.question}</legend>{q.options.map((o,j)=><label key={j} style={{display:"block",padding:4}}><input type="radio" name={a.id+"-"+i} checked={answers[a.id]?.[i]===j} onChange={()=>setAnswers(old=>({...old,[a.id]:Object.assign([],old[a.id]||[],{[i]:j})}))}/> {o}</label>)}</fieldset>)}<button style={button} disabled={busy} onClick={()=>void action("/training/enrollments/"+enrollment.id+"/assessments/"+a.id+"/submit","POST",{answers:answers[a.id]||[]})}>Submit assessment</button>{enrollment.assessmentAttempts?.filter(x=>x.assessmentId===a.id).map((x,i)=><p key={i}>Attempt: {x.score}% · {x.passed?"Passed":"Not passed"}</p>)}</div>)}
 {enrollment.completedAt&&<p style={{color:"#167447",fontWeight:700}}>Certificate earned: {enrollment.certificateCode}</p>}</div>}
 </section>})}
 <footer className="page-footer">HR Hub Services · Learning and employee development</footer></section></main>;
}