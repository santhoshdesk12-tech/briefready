import { useState } from "react";

export default function Account({ user, onUser, onSkip }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(route) {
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
    <section>
      <h2>Log in or create an account</h2>
      <p className="muted">Optional. You only need it to save projects.</p>
      <form onSubmit={(e) => { e.preventDefault(); send("login"); }}>
        <label htmlFor="em">Email</label>
        <input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="pw">Password (6 or more characters)</label>
        <input id="pw" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="row">
          <button type="submit" disabled={busy}>Log in</button>
          <button type="button" className="ghost" disabled={busy} onClick={() => send("signup")}>Create account</button>
        </div>
        {error && <p role="alert" className="err">{error}</p>}
        {onSkip && <div className="row"><button type="button" className="ghost" onClick={onSkip}>Continue without account</button></div>}
      </form>
    </section>
  );
}
