import Link from "next/link";

const stats = [
  { label: "Total employees", value: "—", detail: "Connect employee records" },
  { label: "Present today", value: "—", detail: "Attendance API pending" },
  { label: "Leave requests", value: "—", detail: "Approval queue pending" },
  { label: "Payroll this month", value: "—", detail: "Payroll API pending" },
];
const modules = [
  { title: "Employees", detail: "Profiles, departments and employment records", href: "/employees", code: "01", state: "Open module" },
  { title: "Organization", detail: "Branches, departments and designations", href: "/organization", code: "07", state: "Open module" },
  { title: "Attendance", detail: "Office and field attendance management", href: "#attendance", code: "02", state: "API foundation" },
  { title: "Leave", detail: "Applications, approvals and holidays", href: "#leave", code: "03", state: "API foundation" },
  { title: "Payroll", detail: "Salary structures, monthly runs and payslips", href: "/payroll", code: "04", state: "Open module" },
  { title: "Recruitment", detail: "Vacancies, applicants and interviews", href: "#recruitment", code: "05", state: "Coming next" },
  { title: "Reports", detail: "Workforce and operational reports", href: "#reports", code: "06", state: "Coming next" },
];
export default function Home() {
 return <main className="app-shell">
  <aside className="sidebar">
   <Link href="/" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link>
   <p className="side-caption">WORKSPACE</p>
   <Link className="side-link selected" href="/">▦ <span>Overview</span></Link>
   <Link className="side-link" href="/employees">♙ <span>Employees</span></Link>
   <Link className="side-link" href="/organization">⌂ <span>Organization</span></Link>
   <Link className="side-link" href="#attendance">◷ <span>Attendance</span></Link>
   <Link className="side-link" href="#leave">▤ <span>Leave</span></Link>
   <Link className="side-link" href="/payroll">₹ <span>Payroll</span></Link>
   <p className="side-caption side-caption-spaced">MANAGEMENT</p>
   <Link className="side-link" href="#recruitment">＋ <span>Recruitment</span></Link>
   <Link className="side-link" href="#reports">▥ <span>Reports</span></Link>
   <div className="sidebar-footer"><span className="online-dot" /> Internal workspace<small>Development preview</small></div>
  </aside>
  <section className="main-area">
   <header className="top-header"><div><span className="overline">HUMAN RESOURCES HUB SERVICES</span><h1>Overview</h1></div><div className="profile-chip"><Link href="/login" className="back-link">Sign in →</Link></div></header>
   <section className="hero-panel"><div><span className="hero-label">YOUR COMPANY WORKSPACE</span><h2>People first. Work smarter.</h2><p>Manage your workforce, attendance, leave and payroll from one secure HR workspace.</p><Link href="/payroll" className="hero-action">Explore payroll <span>→</span></Link></div><div className="hero-art" aria-hidden="true"><span>HR</span><i>✦</i></div></section>
   <div className="section-title"><div><h2>Workforce snapshot</h2><p>Live figures appear after secure API integration.</p></div><span className="preview-pill">PREVIEW DATA</span></div>
   <section className="stat-grid">{stats.map(item => <article className="stat-card" key={item.label}><span>{item.label}</span><strong>{item.value}</strong><small>{item.detail}</small></article>)}</section>
   <div className="section-title module-title"><div><h2>HR modules</h2><p>Open a module or continue development.</p></div></div>
   <section className="module-grid">{modules.map(item => <article className="module-card" key={item.code}><span className="module-code">{item.code}</span><h3>{item.title}</h3><p>{item.detail}</p><div className="module-bottom"><span>{item.state}</span><Link href={item.href} aria-label={"Open " + item.title}>↗</Link></div></article>)}</section>
   <footer className="page-footer">HR Hub Services · Internal HRMS · API integration phase</footer>
  </section>
 </main>;
}
