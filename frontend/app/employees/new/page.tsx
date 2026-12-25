"use client";

import Link from "next/link";
import { useState } from "react";

export default function NewEmployeePage() {
  const [form,setForm] = useState({employeeCode:"",firstName:"",lastName:"",workEmail:"",phone:"",dateOfJoining:"",employmentStatus:"ACTIVE"});
  const [message,setMessage] = useState("");
  function update(key:keyof typeof form,value:string){setForm(current=>({...current,[key]:value}));setMessage("");}
  function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!form.employeeCode.trim()||!form.firstName.trim()){setMessage("Employee ID and first name are required.");return;}setMessage("Form validation passed. Saving is disabled until secure login and Employees API are connected.");}
  return <main className="app-shell"><aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/">▦ <span>Overview</span></Link><Link className="side-link selected" href="/employees">♙ <span>Employees</span></Link><Link className="side-link" href="/payroll">₹ <span>Payroll</span></Link><div className="sidebar-footer"><span className="online-dot"/> Internal workspace<small>Development preview</small></div></aside>
  <section className="main-area"><header className="top-header"><div><span className="overline">PEOPLE MANAGEMENT</span><h1>Add employee</h1></div><Link href="/employees" className="back-link">← Employee directory</Link></header>
  <div className="employee-intro"><div><h2>Basic employment details</h2><p>Enter only the fields currently supported by the backend employee model.</p></div><span className="preview-pill">FORM PREVIEW</span></div>
  <form className="employee-form" onSubmit={submit}><div className="employee-form-grid">
    <label>Employee ID <em>*</em><input required maxLength={30} value={form.employeeCode} onChange={e=>update("employeeCode",e.target.value)} placeholder="e.g. HRH-001"/></label>
    <label>First name <em>*</em><input required maxLength={80} value={form.firstName} onChange={e=>update("firstName",e.target.value)} placeholder="First name"/></label>
    <label>Last name<input maxLength={80} value={form.lastName} onChange={e=>update("lastName",e.target.value)} placeholder="Last name"/></label>
    <label>Work email<input type="email" maxLength={160} value={form.workEmail} onChange={e=>update("workEmail",e.target.value)} placeholder="name@company.com"/></label>
    <label>Phone<input type="tel" maxLength={25} value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="Contact number"/></label>
    <label>Date of joining<input type="date" value={form.dateOfJoining} onChange={e=>update("dateOfJoining",e.target.value)}/></label>
    <label>Employment status<select value={form.employmentStatus} onChange={e=>update("employmentStatus",e.target.value)}><option value="ACTIVE">Active</option><option value="ON_LEAVE">On leave</option><option value="NOTICE_PERIOD">Notice period</option><option value="EXITED">Exited</option></select></label>
  </div><div className="employee-form-note"><b>Not included in this first form:</b> bank details, identity documents, personal address and salary information. These require dedicated permissions and secure workflows.</div>
  {message && <p className="employee-form-message" role="status">{message}</p>}
  <div className="employee-form-actions"><Link href="/employees" className="employee-secondary">Cancel</Link><button type="submit" className="employee-primary">Validate form</button></div>
  <p className="employee-privacy">This is a frontend preview only. It does not create or save an employee record yet.</p></form>
  <footer className="page-footer">HR Hub Services · Employee Management · Frontend preview</footer></section></main>;
}
