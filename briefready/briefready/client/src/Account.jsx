import { useState, useEffect } from "react";

export default function Account({ user, onUser, onSkip }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState("");
  // The signup page lives at #signup, so the browser Back button returns to log in.
  const [signup, setSignup] = useState(() => location.hash === "#signup");

  useEffect(() => {
    const onHash = () => { setSignup(location.hash === "#signup"); setPassword(""); setConfirm(""); setError(""); };
    addEventListener("hashchange", onHash);
    return () => {
      removeEventListener("hashchange", onHash);
      if (location.hash === "#signup") history.replaceState(null, "", location.pathname);
    };
  }, []);

  async function send(route) {
    if (route === "signup" && password !== confirm) return setError("Passwords do not match.");
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const d = await r.json();
      if (r.ok) onUser(d); else setError(d.error);
    } catch { setError("Something went wrong. Try again."); }
    setBusy(false);
  }

  if (user) return (
    <section>
      <h2>Your account</h2>
      <p>Logged in as {user.email}</p>
      <button onClick={() => onUser(null)}>Log out</button>
    </section>
  );

  return (
    <section className="login-card">
      <div className="card-head">
        <svg width="62" height="70" viewBox="0 0 62 70" aria-hidden="true">
          <path d="M31 2 59 12v22c0 17-11 28-28 34C14 62 3 51 3 34V12Z" fill="#5b2be0" stroke="#a78bfa" strokeWidth="3" />
          <path d="m18 34 9 9 18-19" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div>
          <h2>{signup ? <>Create <span>Account</span></> : <>Welcome <span>Back!</span></>}</h2>
          <p>{signup ? "Sign up to continue with " : "Sign in to continue with "}<span>BriefReady</span></p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(signup ? "signup" : "login"); }}>
        <label htmlFor="em">Email</label>
        <input id="em" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="pw">Password (6 or more characters)</label>
        <input id="pw" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        {signup && <>
          <label htmlFor="pw2">Confirm password</label>
          <input id="pw2" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </>}
        <div className="row">
          <button type="submit" disabled={busy} style={{ width: "100%" }}>{signup ? "Create account" : "Log in"}</button>
        </div>
        {error && <p role="alert" className="err">{error}</p>}
        <p style={{ textAlign: "center" }}>{signup ? <>Already have an account? <a href="#login">Log in</a></> : <a href="#signup">Create account</a>}</p>
        {onSkip && <div className="row" style={{ justifyContent: "center" }}><button type="button" className="ghost" onClick={onSkip}>Continue without account</button></div>}
      </form>
    </section>
  );
}
