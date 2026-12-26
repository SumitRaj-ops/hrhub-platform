"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/auth-context";
import "./login.css";

export default function LoginPage() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const {login}=useAuth();
  const router=useRouter();
  async function handleSubmit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setMessage("");setBusy(true);
    try{await login(email,password);router.push("/dashboard");}
    catch(error){setMessage(error instanceof Error?error.message:"Unable to sign in. Check API URL and server.");}
    finally{setBusy(false);}
  }
  return <main className="login-page"><section className="login-brand"><div className="login-logo">HR</div><p className="login-kicker">HUMAN RESOURCES HUB SERVICES</p><h1>People first.<br/>Work smarter.</h1><p className="login-description">One workspace for your people, attendance, leave and everyday HR operations.</p><div className="login-foot">INTERNAL HRMS WORKSPACE</div></section><section className="login-panel"><div className="login-card"><div className="login-small-logo">HR HUB <span> SERVICES</span></div><p className="login-welcome">WELCOME BACK</p><h2>Employee &amp; Admin Sign In</h2><p className="login-subtitle">Sign in with your company account. Your access is based on your assigned role.</p><form onSubmit={handleSubmit}><label htmlFor="email">Work email address</label><input id="email" type="email" autoComplete="username" placeholder="name@company.com" value={email} onChange={e=>setEmail(e.target.value)} required/><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={e=>setPassword(e.target.value)} required/><button type="submit" disabled={busy}>{busy?"Signing in…":"Continue"} <span>→</span></button></form>{message&&<p className="login-message" role="alert">{message}</p>}<p className="login-security">Sign-in uses the HR Hub backend. Your session renews securely while active. Sign out to end the session on all devices.</p><a className="back-dashboard" href="/">← Back to dashboard preview</a></div><footer className="login-copyright">© {new Date().getFullYear()} HR Hub Services</footer></section></main>;
}
