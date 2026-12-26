import { useState, useEffect } from "react";
import Dashboard from "./Dashboard.jsx";
import Account from "./Account.jsx";

const EXAMPLE = "Build a modern website with login and payment. Finish ASAP.";
const STATUSES = ["Confirmed", "Unclear", "Missing"];

function toBrief(r) {
  const L = (a) => a.map((x) => `- ${x}`).join("\n") || "- To Be Confirmed";
  return `PROJECT BRIEF\n\nSummary\n${r.brief.summary}\n\nConfirmed deliverables\n${L(r.brief.deliverables)}\n\nUnresolved decisions (To Be Confirmed)\n${L(r.brief.unresolved)}\n\nChecklist\n${r.checklist.map((c) => `[ ] ${c.task} (${c.status})`).join("\n")}\n\nQuestions for the client\n${r.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n`;
}

const SAMPLES = [
  ["Website", EXAMPLE],
  ["Online shop", "Need an e-commerce site for my clothing store with product management and online payment. Should look premium. Launch before the festival season."],
  ["Mobile app", "We want an app for our gym. Members should book classes and get reminders. Budget is limited, need it soon."],
];

const TABS = ["Requirements", "Brief", "Ask client", "Outcome"];

const HELP = {
  Requirements: "What the client asked for, what is vague and what is missing.",
  Brief: "A ready-made project brief you can edit and copy.",
  "Ask client": "Send your questions, then paste the reply to update the results.",
  AI: "Compares this request with your past projects and writes the best message to send.",
  Outside: "General AI advice for this kind of project. It does not use your history or live web search.",
  Outcome: "After the project ends, record how it went. This teaches the AI.",
};

const score = (r) => r.requirements.length ? Math.round(100 * r.requirements.reduce((n, x) => n + (x.status === "Confirmed" ? 1 : x.status === "Unclear" ? 0.5 : 0), 0) / r.requirements.length) : 0;

function Highlight({ text, quote }) {
  const words = quote.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const m = quote && text.match(new RegExp(words.join("\\s+"), "i"));
  if (!m) return <blockquote>{text}</blockquote>;
  return <blockquote>{text.slice(0, m.index)}<mark>{m[0]}</mark>{text.slice(m.index + m[0].length)}</blockquote>;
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
  const [page, setPage] = useState("Review");
  const [saved, setSaved] = useState(null);
  const [tab, setTab] = useState("Requirements");
  const [quote, setQuote] = useState("");
  const [reply, setReply] = useState("");
  const [before, setBefore] = useState(null);
  const [approach, setApproach] = useState(null);
  const [learning, setLearning] = useState(false);
  const [approachError, setApproachError] = useState("");
  const [outside, setOutside] = useState(null);
  const [asking, setAsking] = useState(false);
  const [outsideError, setOutsideError] = useState("");

  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } });
  const signIn = (u) => { setUser(u); setHistory([]); setFbMsg(""); setApproach(null); try { u ? localStorage.setItem("user", JSON.stringify(u)) : localStorage.removeItem("user"); } catch {} };
  const authHeader = user ? { authorization: `Bearer ${user.token}` } : {};
  const [guest, setGuest] = useState(false);
  const loadHistory = () => user && fetch("/api/history", { headers: authHeader }).then((r) => { if (r.status === 401) signIn(null); return r.ok ? r.json() : []; }).then(setHistory).catch(() => {});
  useEffect(() => { loadHistory(); }, [user]);

  function openSaved(h) {
    setMessage(h.original_message || ""); setBrief(h.brief || ""); setPage("Review");
    setResult(null); setBefore(null); setSaved(h);
  }

  async function analyze(text, previous = null) {
    if (text.length > 8000) return setError("Message and replies together must be under 8000 characters.");
    setLoading(true); setError(""); setQuote("");
    try {
      const r = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setApproach(null); setApproachError(""); setOutside(null); setOutsideError(""); setResult(data); setBrief(toBrief(data)); setBefore(previous); setReply(""); setTab("Requirements");
    } catch (e) { setError(e.message || "Something went wrong. Try again."); }
    setLoading(false);
  }

  async function getApproach() {
    setLearning(true); setApproachError("");
    try {
      const r = await fetch("/api/approach", { method: "POST", headers: { "content-type": "application/json", ...authHeader }, body: JSON.stringify({ message: result.message, questions: result.questions }) });
      const d = await r.json();
      if (r.status === 401 && user) signIn(null);
      if (!r.ok) throw new Error(d.error);
      setApproach({ ...d, request: result.message, draft: d.message });
    } catch (e) { setApproachError(e.message || "Something went wrong. Try again."); }
    setLearning(false);
  }

  async function getOutside() {
    setAsking(true); setOutsideError("");
    try {
      const r = await fetch("/api/outside", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: result.message, questions: result.questions }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setOutside({ ...d, request: result.message, draft: d.message });
    } catch (e) { setOutsideError(e.message || "Something went wrong. Try again."); }
    setAsking(false);
  }

  async function copy() {
    try { await navigator.clipboard.writeText(brief); } catch { document.querySelector("#brief").select(); document.execCommand("copy"); }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  }

  async function sendFeedback(e) {
    e.preventDefault(); setFbMsg("");
    const r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json", ...authHeader }, body: JSON.stringify({ ...fb, original_message: result?.message, brief }) });
    const d = await r.json();
    if (r.ok) { setFbMsg("Saved to project history."); setFb({ title: "", outcome: "Success", lessons: "" }); loadHistory(); }
    else setFbMsg(d.error);
  }

  const note = result ? `Hi! Thanks for the details. Before I start, could you help me with these?\n\n${result.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\nThank you!` : "";
  const risks = result ? ["Missing", "Unclear"].flatMap((s) => result.requirements.filter((r) => r.status === s)).slice(0, 3) : [];
  const pct = result ? score(result) : 0;

  if (!user && !guest) return (
    <main className="auth">
      <header>
        <h1>BriefReady</h1>
        <p>Turn a vague client request into a clear project brief.</p>
      </header>
      <Account user={null} onUser={(u) => { signIn(u); setPage("Review"); }} onSkip={() => setGuest(true)} />
    </main>
  );

  return (
    <main>
      <header>
        <h1>BriefReady</h1>
        <p>Take a vague client request all the way to ready to start.</p>
        <ol className="steps">
          <li>Paste the request and see the gaps</li>
          <li>Send the questions to your client</li>
          <li>Paste the reply and watch readiness update</li>
          <li>Record the outcome so the AI learns for next time</li>
        </ol>
      </header>

      <nav className="row" aria-label="Pages">
        {["Review", "Dashboard", "Account"].map((n) => <button key={n} className={n === page ? "" : "ghost"} onClick={() => { setPage(n); loadHistory(); }}>{n}{n === "Dashboard" && user ? ` (${history.length})` : ""}{n === "Account" && !user ? " / Log in" : ""}</button>)}
      </nav>

      {saved && page === "Review" && !result && (
        <section>
          <h2>Saved: {saved.title}</h2>
          <textarea aria-label="Saved brief" rows={14} value={brief} onChange={(e) => setBrief(e.target.value)} />
          <div className="row"><button onClick={() => navigator.clipboard.writeText(brief)}>Copy brief</button><button className="ghost" onClick={() => setSaved(null)}>Close</button></div>
        </section>
      )}

      {page === "Account" ? <Account user={user} onUser={(u) => { signIn(u); setPage("Review"); if (!u) { setGuest(false); setResult(null); setSaved(null); setMessage(""); setBrief(""); } }} /> : page === "Review" ? <div className="work">
        <div>
          <section>
            <label htmlFor="msg">Client message</label>
            <textarea id="msg" rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Paste a WhatsApp message, email or project description" />
            <div className="row">
              <button onClick={() => analyze(message.trim())} disabled={loading || message.trim().length < 10}>{loading ? "Analysing…" : "Analyse request"}</button>
            </div>
            {error && <p role="alert" className="err">{error}</p>}
          </section>
          {result && (
            <section>
              <h2>{pct}% ready to start</h2>
              <progress max="100" value={pct} aria-label="Readiness" />
              {before !== null && <p className="muted">Before the client’s reply: {before}%</p>}
              <p className="muted">Confirmed items count fully, Unclear items count half.</p>
              {risks.length > 0 && <><h3>Resolve first</h3><ul>{risks.map((r, i) => <li key={i}>{r.name} ({r.status})</li>)}</ul></>}
              <h3>Source text</h3>
              <p className="muted">Click a quote to highlight it here.</p>
              <Highlight text={result.message} quote={quote} />
            </section>
          )}
        </div>

        {result ? (
          <section>
            <div className="row" role="group" aria-label="Views">
              {TABS.map((t) => <button key={t} className={t === tab ? "" : "ghost"} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}
              <button className={tab === "AI" ? "" : "ghost"} aria-label="AI suggestion" title="AI suggestion" disabled={learning} onClick={() => { setTab("AI"); if (user && approach?.request !== result.message) getApproach(); }}>✦ My projects AI</button>
              <button className={tab === "Outside" ? "" : "ghost"} disabled={asking} onClick={() => { setTab("Outside"); if (outside?.request !== result.message) getOutside(); }}>✦ General AI</button>
            </div>

            <p className="muted">{HELP[tab]}</p>

            {tab === "Requirements" && (
              <div className="reqlist" tabIndex={0} aria-label="Requirements by status">
                {STATUSES.map((s) => {
                  const items = result.requirements.filter((r) => r.status === s);
                  return (
                    <div key={s}>
                      <h3><span className={`tag ${s}`}>{s}</span> {items.length}</h3>
                      {items.length === 0 && <p className="muted">Nothing in this group.</p>}
                      {items.map((r, i) => (
                        <article key={i} className={`req ${s}`}>
                          <strong>{r.name}</strong> <span className="muted">{r.category}</span>
                          <p>{r.reason}</p>
                          {r.evidence ? <button className="quote" onClick={() => setQuote(r.evidence)}>“{r.evidence}”</button> : <p className="muted">No supporting phrase in the message.</p>}
                        </article>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "Brief" && <>
              <p className="muted">Brief, checklist and questions. Edit anything, then copy.</p>
              <textarea id="brief" rows={22} value={brief} onChange={(e) => setBrief(e.target.value)} />
              <div className="row"><button onClick={copy}>{copied ? "Copied" : "Copy brief"}</button></div>
            </>}

            {tab === "Ask client" && <>
              <h3>Message to send</h3>
              <blockquote>{note}</blockquote>
              <div className="row">
                <button onClick={() => navigator.clipboard.writeText(note).then(() => setError("")).catch(() => setError("Select the text and copy it manually."))}>Copy message</button>
                <a href={`https://wa.me/?text=${encodeURIComponent(note)}`} target="_blank" rel="noreferrer">Open in WhatsApp</a>
                <a href={`mailto:?subject=${encodeURIComponent("A few questions about your project")}&body=${encodeURIComponent(note)}`}>Send by email</a>
              </div>
              <label htmlFor="reply">Client’s reply</label>
              <textarea id="reply" rows={5} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Paste what the client answered" />
              <p className="muted">Updating creates a new brief and replaces your edits.</p>
              <div className="row"><button disabled={loading || !reply.trim()} onClick={() => analyze(`${result.message}\n\nClient reply: ${reply.trim()}`, pct)}>{loading ? "Updating…" : "Update requirements"}</button></div>
              {error && <p role="alert" className="err">{error}</p>}
            </>}

            {tab === "AI" && <>
              {learning && <p role="status">Comparing with your past projects…</p>}
              {approachError && <div className="row"><button onClick={getApproach}>Try again</button></div>}
              {!user && <p className="muted">Log in to use your project history.</p>}
              {approachError && <p role="alert" className="err">{approachError}</p>}
              {approach?.request === result.message && <>
                <label htmlFor="ai">Suggested message to your client</label>
                <textarea id="ai" rows={10} value={approach.draft} onChange={(e) => setApproach({ ...approach, draft: e.target.value })} />
                <div className="row">
                  <button onClick={() => navigator.clipboard.writeText(approach.draft).catch(() => setApproachError("Select the text and copy it manually."))}>Copy message</button>
                  <a href={`https://wa.me/?text=${encodeURIComponent(approach.draft)}`} target="_blank" rel="noreferrer">Open in WhatsApp</a>
                </div>
                <p>{approach.summary}</p>
                {approach.plan?.length > 0 && <><h3>Recommended plan</h3><ol>{approach.plan.map((p, i) => <li key={i}>{p}</li>)}</ol></>}
                {[["What to do", approach.do], ["What to avoid", approach.avoid], ["Ask early", approach.ask]].map(([heading, tips]) => tips.length > 0 && <div key={heading}>
                  <h3>{heading}</h3>
                  <ul>{tips.map((t, i) => <li key={i}>{t.text} <span className="muted">From: {approach.sources[t.source - 1].title} ({approach.sources[t.source - 1].outcome})</span></li>)}</ul>
                </div>)}
              </>}
            </>}

            {tab === "Outside" && <>
              {asking && <p role="status">Getting advice…</p>}
              {outsideError && <><p role="alert" className="err">{outsideError}</p><div className="row"><button onClick={getOutside}>Try again</button></div></>}
              {outside?.request === result.message && <>
                <p>{outside.summary}</p>
                <label htmlFor="out">Suggested message to your client</label>
                <textarea id="out" rows={10} value={outside.draft} onChange={(e) => setOutside({ ...outside, draft: e.target.value })} />
                <div className="row">
                  <button onClick={() => navigator.clipboard.writeText(outside.draft).catch(() => setOutsideError("Select the text and copy it manually."))}>Copy message</button>
                  <a href={`https://wa.me/?text=${encodeURIComponent(outside.draft)}`} target="_blank" rel="noreferrer">Open in WhatsApp</a>
                </div>
                {[["What to do", outside.do], ["What to avoid", outside.avoid], ["Ask early", outside.ask]].map(([heading, tips]) => tips.length > 0 && <div key={heading}>
                  <h3>{heading}</h3>
                  <ul>{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
                </div>)}
              </>}
            </>}

            {tab === "Outcome" && (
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
            )}
          </section>
        ) : (
          <section>
            <h2>Try a sample request</h2>
            <p className="muted">Pick one to see a full review in a few seconds.</p>
            <div className="row">{SAMPLES.map(([n, t]) => <button key={n} className="ghost" disabled={loading} onClick={() => { setMessage(t); analyze(t); }}>{n}</button>)}</div>
            <h3>What you get</h3>
            <article className="req Confirmed"><strong>Confirmed</strong><p>What the client clearly asked for, with their exact words.</p></article>
            <article className="req Unclear"><strong>Unclear</strong><p>Vague wording such as “soon” or “premium”.</p></article>
            <article className="req Missing"><strong>Missing</strong><p>Decisions nobody has made yet, such as budget or page count.</p></article>
            <article className="req Confirmed"><strong>Learns from your projects</strong><p>Save how each project went, and get advice for the next similar one.</p></article>
            <p className="muted">Plus a readiness score, an editable brief and questions to send the client.</p>
          </section>
        )}
      </div> : <Dashboard history={history} user={user} onOpen={openSaved} onLogin={() => setPage("Account")} />}

    </main>
  );
}
