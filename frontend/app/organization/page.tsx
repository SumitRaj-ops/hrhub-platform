"use client";

import Link from "next/link";
import { useState } from "react";

type Section = "branches" | "departments" | "designations";
const content:Record<Section,{title:string;singular:string;description:string;fields:string[];endpoint:string}> = {
  branches:{title:"Branches",singular:"Branch",description:"Manage office locations and branch codes.",fields:["Branch name","Branch code","Address","City","State"],endpoint:"GET /api/v1/organization/branches · POST /api/v1/organization/branches"},
  departments:{title:"Departments",singular:"Department",description:"Organize teams and functional departments.",fields:["Department name","Department code","Description"],endpoint:"GET /api/v1/organization/departments · POST /api/v1/organization/departments"},
  designations:{title:"Designations",singular:"Designation",description:"Maintain job titles and designation codes.",fields:["Designation title","Designation code","Description"],endpoint:"GET /api/v1/organization/designations · POST /api/v1/organization/designations"}
};

export default function OrganizationPage(){
 const [section,setSection]=useState<Section>("departments");
 const active=content[section];
 return <main className="app-shell"><aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/">▦ <span>Overview</span></Link><Link className="side-link" href="/employees">♙ <span>Employees</span></Link><Link className="side-link selected" href="/organization">⌂ <span>Organization</span></Link><div className="sidebar-footer"><span className="online-dot"/> Internal workspace<small>Development preview</small></div></aside>
 <section className="main-area"><header className="top-header"><div><span className="overline">COMPANY SETUP</span><h1>Organization</h1></div><Link href="/employees" className="back-link">← Employees</Link></header>
 <div className="employee-intro"><div><h2>Organization structure</h2><p>Set up the structure used by employee profiles and reporting.</p></div><span className="preview-pill">API CONNECTION PENDING</span></div>
 <div className="org-tabs" role="tablist" aria-label="Organization sections">{(["branches","departments","designations"] as Section[]).map(key=><button key={key} type="button" role="tab" aria-selected={section===key} className={section===key?"active":""} onClick={()=>setSection(key)}>{content[key].title}</button>)}</div>
 <section className="employee-form org-panel"><div className="org-panel-heading"><div><h3>{active.title}</h3><p>{active.description}</p></div><span className="preview-pill">PREVIEW</span></div><div className="org-placeholder"><span className="employee-empty-icon">⌂</span><h3>No {active.title.toLowerCase()} connected</h3><p>Existing {active.title.toLowerCase()} will load here after secure API integration.</p></div><div className="org-api-note"><b>Backend endpoints already available</b><code>{active.endpoint}</code></div></section>
 <section className="employee-profile-card org-add-card"><h3>Fields supported by backend</h3><div className="org-field-list">{active.fields.map(field=><span key={field}>{field}</span>)}</div><p className="employee-privacy">Create and edit actions are not enabled on this preview. They will be connected after authentication and API integration.</p></section>
 <footer className="page-footer">HR Hub Services · Organization Management · Frontend preview</footer></section></main>;
}
