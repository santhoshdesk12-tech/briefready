import { useState, useEffect } from "react";

export default function Account({ user, onUser, onSkip }) {
  const [signup, setSignup] = useState(location.hash === "#signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => { setSignup(location.hash === "#signup"); setPassword(""); setConfirm(""); setError(""); };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  async function send(e) {
    e.preventDefault();
    if (signup && password !== confirm) return setError("The two passwords do not match.");
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/${signup ? "signup" : "login"}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const d = await r.json();
      if (r.ok) { history.replaceState(null, "", location.pathname); onUser(d); } else setError(d.error);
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
    <section>
      <h2>{signup ? "Create your account" : "Log in"}</h2>
      <p className="muted">Optional. You only need it to save projects.</p>
      <form onSubmit={send}>
        <label htmlFor="em">Email</label>
        <input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="pw">Password (6 or more characters)</label>
        <input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        {signup && <>
          <label htmlFor="pw2">Confirm password</label>
          <input id="pw2" type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </>}
        <div className="row"><button type="submit" disabled={busy}>{signup ? "Create account" : "Log in"}</button></div>
        {error && <p role="alert" className="err">{error}</p>}
      </form>
      <p>{signup ? <>Already have an account? <a href="#login">Log in</a></> : <>New here? <a href="#signup">Create an account</a></>}</p>
      {onSkip && <div className="row"><button type="button" className="ghost" onClick={() => { history.replaceState(null, "", location.pathname); onSkip(); }}>Continue without account</button></div>}
    </section>
  );
}
