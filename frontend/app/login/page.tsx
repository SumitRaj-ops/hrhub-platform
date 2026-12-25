"use client";

import { FormEvent, useState } from "react";
import "./login.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }
    setMessage("Login screen is ready. Secure sign-in will work after the backend authentication API is connected.");
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="login-logo">HR</div>
        <p className="login-kicker">HUMAN RESOURCES HUB SERVICES</p>
        <h1>People first.<br/>Work smarter.</h1>
        <p className="login-description">One workspace for your people, attendance, leave and everyday HR operations.</p>
        <div className="login-foot">INTERNAL HRMS WORKSPACE</div>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <div className="login-small-logo">HR HUB <span> SERVICES</span></div>
          <p className="login-welcome">WELCOME BACK</p>
          <h2>Admin sign in</h2>
          <p className="login-subtitle">Sign in to manage your company workspace.</p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" autoComplete="username" placeholder="admin@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit">Continue <span>→</span></button>
          </form>
          {message && <p className="login-message" role="status">{message}</p>}
          <p className="login-security">Your account access will be protected by role-based permissions.</p>
          <a className="back-dashboard" href="/">← Back to dashboard preview</a>
        </div>
        <footer className="login-copyright">© {new Date().getFullYear()} HR Hub Services</footer>
      </section>
    </main>
  );
}
