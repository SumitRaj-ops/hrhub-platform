import Link from "next/link";
const steps = [
 { number: "01", title: "Set salary structure", text: "Add each employee's basic salary, HRA, allowances and configured deductions." },
 { number: "02", title: "Process monthly payroll", text: "Create a monthly payroll run for active employees with an effective salary structure." },
 { number: "03", title: "Review and approve", text: "Accounts or Super Admin reviews the processed totals before approval." },
 { number: "04", title: "Mark payment complete", text: "Record the paid status after salary transfer has actually been completed." },
];
export default function PayrollPage() {
 return <main className="app-shell">
  <aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark">HR</span><span><b>HR HUB</b><small>SERVICES</small></span></Link><p className="side-caption">WORKSPACE</p><Link className="side-link" href="/">▦ <span>Overview</span></Link><Link className="side-link" href="/#employees">♙ <span>Employees</span></Link><Link className="side-link" href="/#attendance">◷ <span>Attendance</span></Link><Link className="side-link" href="/#leave">▤ <span>Leave</span></Link><Link className="side-link selected" href="/payroll">₹ <span>Payroll</span></Link><div className="sidebar-footer"><span className="online-dot" /> Internal workspace<small>Development preview</small></div></aside>
  <section className="main-area">
   <header className="top-header"><div><span className="overline">HR HUB SERVICES / FINANCE</span><h1>Payroll management</h1></div><Link href="/" className="back-link">← Dashboard</Link></header>
   <section className="payroll-banner"><div><span className="hero-label">PAYROLL WORKSPACE</span><h2>Salary, processing and payslips</h2><p>Manage monthly salary calculations with review and approval controls.</p></div><span className="payroll-symbol">₹</span></section>
   <div className="section-title"><div><h2>Payroll workflow</h2><p>Current frontend preview — API connection is not enabled yet.</p></div><span className="preview-pill">UI PREVIEW</span></div>
   <section className="workflow-grid">{steps.map(step => <article className="workflow-card" key={step.number}><span className="workflow-number">{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</section>
   <section className="payroll-note"><div><b>Important before live payroll</b><p>PF, ESI, tax, leave deductions and overtime require verified company policy and current statutory rules. This screen does not calculate or transfer real salaries.</p></div></section>
   <div className="section-title"><div><h2>API endpoints planned for connection</h2><p>These routes are documented in the backend.</p></div></div>
   <div className="endpoint-list"><code>POST /api/v1/payroll/salary-structures</code><code>POST /api/v1/payroll/runs</code><code>GET /api/v1/payroll/runs</code><code>GET /api/v1/payroll/payslips/me</code></div>
   <footer className="page-footer">HR Hub Services · Payroll UI Phase 1</footer>
  </section>
 </main>;
}
