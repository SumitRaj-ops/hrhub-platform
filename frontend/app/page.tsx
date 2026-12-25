const metrics = [
  { label: "Total Employees", value: "—", note: "Connect employee records" },
  { label: "Present Today", value: "—", note: "Attendance module pending" },
  { label: "On Leave", value: "—", note: "Leave module pending" },
  { label: "Open Positions", value: "—", note: "Recruitment module pending" }
];

const modules = [
  ["Employees", "Employee profiles, documents and job details", "01"],
  ["Attendance", "Office and field check-in / check-out", "02"],
  ["Leave", "Leave requests, balances and approvals", "03"],
  ["Payroll", "Salary structures, payroll and payslips", "04"],
  ["Recruitment", "Vacancies, applicants and interviews", "05"],
  ["Reports", "Workforce and HR reports", "06"]
];

export default function Home() {
  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">HR</div><div><strong>HR HUB</strong><span>SERVICES</span></div></div>
        <div className="side-label">WORKSPACE</div>
        <a className="nav active" href="#overview">▦ <span>Overview</span></a>
        <a className="nav" href="#modules">♙ <span>HR Modules</span></a>
        <a className="nav" href="#setup">⚙ <span>System Setup</span></a>
        <div className="sidebar-bottom"><span className="status-dot"/> Development workspace <small>Phase 1 · Starter build</small></div>
      </aside>

      <section className="content">
        <header className="topbar"><div><span className="eyebrow">HUMAN RESOURCES HUB SERVICES</span><h1>HRMS Dashboard</h1></div><div className="admin-chip"><span className="avatar">A</span><span><b>Administrator</b><small>Preview workspace</small></span></div></header>
        <section className="welcome" id="overview"><div><span className="eyebrow light">COMPANY WORKSPACE</span><h2>Welcome to HR Hub</h2><p>Your workforce management system starts here. Set up your organization and build each HR module step by step.</p></div><div className="welcome-icon">✦</div></section>
        <div className="section-heading"><div><h2>Workforce overview</h2><p>Live figures will appear after database integration.</p></div><span className="preview-tag">DEVELOPMENT PREVIEW</span></div>
        <div className="metrics">{metrics.map((m) => <article className="metric" key={m.label}><span>{m.label}</span><strong>{m.value}</strong><small>{m.note}</small></article>)}</div>
        <div className="section-heading modules-heading" id="modules"><div><h2>HR modules</h2><p>Planned areas of the HR Hub system.</p></div></div>
        <div className="module-grid">{modules.map(([name, desc, number]) => <article className="module" key={name}><div className="module-number">{number}</div><h3>{name}</h3><p>{desc}</p><span className="module-state">Planned module <b>↗</b></span></article>)}</div>
        <footer id="setup">HR Hub Services · Internal HRMS · Initial development build</footer>
      </section>
    </main>
  );
}
