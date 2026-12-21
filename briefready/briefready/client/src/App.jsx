import { useState, useEffect } from "react";

const EXAMPLE = "Build a modern website with login and payment. Finish ASAP.";
const STATUSES = ["Confirmed", "Unclear", "Missing"];

function toBrief(r) {
  const L = (a) => a.map((x) => `- ${x}`).join("\n") || "- To Be Confirmed";
  return `PROJECT BRIEF\n\nSummary\n${r.brief.summary}\n\nConfirmed deliverables\n${L(r.brief.deliverables)}\n\nUnresolved decisions (To Be Confirmed)\n${L(r.brief.unresolved)}\n\nChecklist\n${r.checklist.map((c) => `[ ] ${c.task} (${c.status})`).join("\n")}\n\nQuestions for the client\n${r.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n`;
}

export default function App() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [brief, setBrief] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [fb, setFb] = useState({ title: "", outcome: "Success", lessons: "" });
  const [fbMsg, setFbMsg] = useState("");
  const [history, setHistory] = useState([]);

  const loadHistory = () => fetch("/api/history").then((r) => r.json()).then(setHistory).catch(() => {});
  useEffect(() => { loadHistory(); }, []);

  async function analyze() {
    setLoading(true); setError(""); setResult(null);
    try {
      const r = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setResult(data); setBrief(toBrief(data));
    } catch (e) { setError(e.message || "Something went wrong. Try again."); }
    setLoading(false);
  }

  async function copy() {
    try { await navigator.clipboard.writeText(brief); } catch { document.querySelector("#brief").select(); document.execCommand("copy"); }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  }

  async function sendFeedback(e) {
    e.preventDefault(); setFbMsg("");
    const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...fb, original_message: result?.message }) });
    const d = await r.json();
    if (r.ok) { setFbMsg("Saved to project history."); setFb({ title: "", outcome: "Success", lessons: "" }); loadHistory(); }
    else setFbMsg(d.error);
  }

  return (
    <main>
      <header>
        <h1>BriefReady</h1>
        <p>Turn a vague client message into a clear project brief. See what is confirmed, what is unclear and what is missing.</p>
        <ol className="steps">
          <li>Paste the client's message</li>
          <li>Review confirmed, unclear and missing items</li>
          <li>Edit the brief and copy it</li>
        </ol>
      </header>

      <section>
        <label htmlFor="msg">Client message</label>
        <textarea id="msg" rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Paste a WhatsApp message, email or project description" />
        <div className="row">
          <button onClick={analyze} disabled={loading || message.trim().length < 10}>{loading ? "Analysing…" : "Analyse request"}</button>
          <button className="ghost" onClick={() => setMessage(EXAMPLE)}>Use example message</button>
        </div>
        {error && <p role="alert" className="err">{error}</p>}
      </section>

      {result && (<>
        <section>
          <h2>Original message</h2>
          <blockquote>{result.message}</blockquote>
        </section>

        <section>
          <h2>Requirements</h2>
          {STATUSES.map((s) => {
            const items = result.requirements.filter((r) => r.status === s);
            return (
              <div key={s} className="group">
                <h3><span className={`tag ${s}`}>{s}</span> {items.length}</h3>
                {items.length === 0 && <p className="muted">Nothing in this group.</p>}
                {items.map((r, i) => (
                  <article key={i} className={`req ${s}`}>
                    <strong>{r.name}</strong> <span className="muted">{r.category}</span>
                    <p>{r.reason}</p>
                    {r.evidence ? <q>{r.evidence}</q> : <p className="muted">No supporting phrase in the message.</p>}
                  </article>
                ))}
              </div>
            );
          })}
        </section>

        <section>
          <h2>Project brief, checklist and client questions</h2>
          <p className="muted">Edit anything below, then copy it.</p>
          <textarea id="brief" rows={22} value={brief} onChange={(e) => setBrief(e.target.value)} />
          <div className="row"><button onClick={copy}>{copied ? "Copied" : "Copy brief"}</button></div>
        </section>

        <section>
          <h2>Record the project outcome</h2>
          <form onSubmit={sendFeedback}>
            <label htmlFor="t">Project name</label>
            <input id="t" value={fb.title} onChange={(e) => setFb({ ...fb, title: e.target.value })} />
            <label htmlFor="o">Outcome</label>
            <select id="o" value={fb.outcome} onChange={(e) => setFb({ ...fb, outcome: e.target.value })}>
              <option>Success</option><option>Partial success</option><option>Failure</option>
            </select>
            <label htmlFor="l">Lessons learned</label>
            <textarea id="l" rows={3} value={fb.lessons} onChange={(e) => setFb({ ...fb, lessons: e.target.value })} />
            <div className="row"><button type="submit">Save outcome</button>{fbMsg && <span role="status">{fbMsg}</span>}</div>
          </form>
        </section>
      </>)}

      <section>
        <h2>Project history</h2>
        {history.length === 0 ? <p className="muted">No outcomes saved yet. Analyse a request, then record how the project went.</p> :
          history.map((h, i) => (
            <article key={i} className="req hist">
              <strong>{h.title}</strong> <span className="muted">{h.outcome}</span>
              {h.lessons && <p>{h.lessons}</p>}
            </article>
          ))}
      </section>
    </main>
  );
}
