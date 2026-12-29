import { useState, useEffect, useRef } from "react";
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
  Outcome: "After the project ends, record how it went. This teaches the AI.",
};

const score = (r) => r.requirements.length ? Math.round(100 * r.requirements.reduce((n, x) => n + (x.status === "Confirmed" ? 1 : x.status === "Unclear" ? 0.5 : 0), 0) / r.requirements.length) : 0;

function Highlight({ text, quote }) {
  const words = quote.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const m = quote && text.match(new RegExp(words.join("\\s+"), "i"));
  if (!m) return <blockquote translate="no">{text}</blockquote>;
  return <blockquote translate="no">{text.slice(0, m.index)}<mark>{m[0]}</mark>{text.slice(m.index + m[0].length)}</blockquote>;
}

// Put your real support address here.
const SUPPORT_EMAIL = "briefready.support@gmail.com";
const LANGUAGES = [["en", "English"], ["ta", "தமிழ்"], ["hi", "हिन्दी"], ["te", "తెలుగు"], ["ml", "മലയാളം"], ["kn", "ಕನ್ನಡ"], ["bn", "বাংলা"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"], ["pt", "Português"], ["ru", "Русский"], ["ar", "العربية"], ["zh", "中文"], ["ja", "日本語"], ["ko", "한국어"], ["id", "Bahasa Indonesia"]];
const ATTRS = ["placeholder", "aria-label", "title"];
const originals = new WeakMap();

// Translates the text on screen, and puts English back when English is chosen.
function useTranslation(lang) {
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    let cache = {}, timer, busy = false, stopped = false;
    const failed = new Set();
    try { cache = JSON.parse(localStorage.getItem(`tr-${lang}`)) || {}; } catch {}

    function apply() {
      const pending = new Set();
      const swap = (owner, field, current, write) => {
        const all = originals.get(owner) || {};
        let rec = all[field];
        if (!rec || current !== rec.out) rec = { src: current, out: current };
        const key = rec.src.trim();
        let out = rec.src;
        if (lang !== "en" && /[A-Za-z]{2}/.test(key) && key.length <= 600) {
          if (cache[key]) out = rec.src.replace(key, () => cache[key]);
          else if (!failed.has(key)) pending.add(key);
        }
        all[field] = { src: rec.src, out };
        originals.set(owner, all);
        if (out !== current) write(out);
      };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const node = n;
        if (!node.parentElement.closest('[translate="no"], textarea, script, style')) swap(node, "text", node.nodeValue, (v) => { node.nodeValue = v; });
      }
      for (const el of document.body.querySelectorAll("[placeholder], [aria-label], [title]"))
        for (const a of ATTRS) if (el.hasAttribute(a)) swap(el, a, el.getAttribute(a), (v) => el.setAttribute(a, v));
      return [...pending];
    }

    async function run() {
      const texts = apply().slice(0, 60);
      if (!texts.length || busy) return;
      busy = true;
      try {
        const r = await fetch("/api/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, texts }) });
        const d = await r.json();
        if (!r.ok) throw new Error();
        texts.forEach((t, i) => { cache[t] = d.texts[i]; });
        try { localStorage.setItem(`tr-${lang}`, JSON.stringify(cache)); } catch {}
      } catch { texts.forEach((t) => failed.add(t)); }
      busy = false;
      if (!stopped) run();
    }

    run();
    const watch = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(run, 150); });
    watch.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { stopped = true; clearTimeout(timer); watch.disconnect(); };
  }, [lang]);
}

const ICONS = {
  Review: "M3 11l9-8 9 8M5 10v10h14V10", Dashboard: "M3 6h6l2 2h10v11H3z", Checklists: "M8 4H5v17h14V4h-3M8 3h8v3H8zM8 13l3 3 5-6",
  Settings: "M4 7h16M4 17h16M9 4v6M15 14v6", Profile: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6", Stats: "M5 20v-7M12 20V4M19 20v-10",
  Help: "M9 9a3 3 0 115 2c-1 1-2 1.500-2 3M12 18v.1", About: "M12 11v7M12 7v.1",
};
const PAGES = { Review: "Dashboard", Dashboard: "My Projects", Checklists: "My Checklists", Settings: "Settings", Profile: "Profile", Stats: "Usage Stats", Help: "Help & Support", About: "About BriefReady" };
const GROUPS = [["Review", "Dashboard", "Checklists", "Settings", "Profile"], ["Stats", "Help", "About"]];

const readAccounts = () => { try { return JSON.parse(localStorage.getItem("accounts")) || []; } catch { return []; } };
const writeAccounts = (list) => { try { localStorage.setItem("accounts", JSON.stringify(list)); } catch {} };
const nameOf = (u) => (u ? u.name || u.email.split("@")[0] : "Guest");

function Avatar({ user, size }) {
  return user?.avatar
    ? <img src={user.avatar} alt="" width={size} height={size} style={{ borderRadius: "50%", objectFit: "cover", display: "block", flex: "none" }} />
    : <span translate="no" style={{ width: size, height: size, borderRadius: "50%", display: "grid", placeItems: "center", background: "#5b2be0", color: "#fff", fontWeight: 700, flex: "none" }}>{nameOf(user)[0].toUpperCase()}</span>;
}

// A settings row: a simple pill that opens downward. Only one stays open at a time.
function Section({ title, children }) {
  return (
    <details name="settings" className="setting" style={{ marginTop: 12 }}>
      <summary style={{ listStyle: "none", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, cursor: "pointer", padding: "18px 32px", border: "1px solid rgba(255,255,255,.14)", borderRadius: 999, fontWeight: 700 }}>
        <span>{title}</span><span className="arrow" aria-hidden="true">▾</span>
      </summary>
      <div style={{ padding: "4px 16px 12px" }}>{children}</div>
    </details>
  );
}

// Choose or take a picture, then move and zoom it inside the circle before saving.
function PhotoEditor({ busy, onSave }) {
  const [img, setImg] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [stream, setStream] = useState(null);
  const [problem, setProblem] = useState("");
  const canvas = useRef(null), video = useRef(null), file = useRef(null), drag = useRef(null);
  const SIZE = 240;

  // Keeps the picture covering the whole circle.
  const clamp = (p, z) => {
    const scale = (SIZE / Math.min(img.width, img.height)) * z;
    const mx = (img.width * scale - SIZE) / 2, my = (img.height * scale - SIZE) / 2;
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) };
  };
  useEffect(() => {
    if (!img) return;
    const scale = (SIZE / Math.min(img.width, img.height)) * zoom;
    const w = img.width * scale, h = img.height * scale;
    const c = canvas.current.getContext("2d");
    c.clearRect(0, 0, SIZE, SIZE);
    c.drawImage(img, (SIZE - w) / 2 + pos.x, (SIZE - h) / 2 + pos.y, w, h);
  }, [img, zoom, pos]);
  useEffect(() => {
    if (stream && video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [stream]);

  const use = (bitmap) => { setImg(bitmap); setZoom(1); setPos({ x: 0, y: 0 }); setProblem(""); };
  const close = () => { setImg(null); setStream(null); };
  async function openCamera() {
    setProblem(""); setImg(null);
    try { setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } })); }
    catch { setProblem("The camera could not be opened. Allow camera access, or choose a picture instead."); }
  }
  async function capture() {
    const v = video.current;
    if (!v.videoWidth) return;
    const frame = document.createElement("canvas");
    frame.width = v.videoWidth; frame.height = v.videoHeight;
    frame.getContext("2d").drawImage(v, 0, 0);
    use(await createImageBitmap(frame));
    setStream(null);
  }

  return <div style={{ marginTop: 12 }}>
    <div className="row">
      <button type="button" className="ghost" disabled={busy} onClick={() => file.current.click()}>Choose picture</button>
      <button type="button" className="ghost" disabled={busy} onClick={openCamera}>Take photo</button>
    </div>
    <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; setStream(null); try { use(await createImageBitmap(f)); } catch { setProblem("That picture could not be read."); } }} />
    {problem && <p role="alert" className="err">{problem}</p>}
    {stream && <div style={{ textAlign: "center" }}>
      <video ref={video} autoPlay playsInline muted style={{ width: SIZE, height: SIZE, borderRadius: "50%", objectFit: "cover", border: "3px solid #a78bfa" }} />
      <div className="row" style={{ justifyContent: "center" }}><button type="button" onClick={capture}>Capture</button><button type="button" className="ghost" onClick={close}>Cancel</button></div>
    </div>}
    {img && <div style={{ textAlign: "center" }}>
      <p className="muted">Drag the picture to adjust it.</p>
      <canvas ref={canvas} width={SIZE} height={SIZE} aria-label="Picture preview"
        style={{ borderRadius: "50%", border: "3px solid #a78bfa", cursor: "grab", touchAction: "none", maxWidth: "100%" }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }; }}
        onPointerMove={(e) => { if (drag.current) setPos(clamp({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }, zoom)); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
      <label htmlFor="zoom">Zoom</label>
      <input id="zoom" type="range" min="1" max="3" step="0.01" value={zoom} onChange={(e) => { const z = Number(e.target.value); setZoom(z); setPos(clamp(pos, z)); }} style={{ width: "100%", maxWidth: 300 }} />
      <div className="row" style={{ justifyContent: "center" }}><button type="button" disabled={busy} onClick={() => { onSave(canvas.current.toDataURL("image/jpeg", 0.85)); close(); }}>Save picture</button><button type="button" className="ghost" onClick={close}>Cancel</button></div>
    </div>}
  </div>;
}

function ForgotPassword({ user, onDone, onBack }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(path, body) {
    setBusy(true); setError("");
    try {
      const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${user.token}` }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      return d;
    } catch (e) { setError(e.message || "Something went wrong. Try again."); }
    finally { setBusy(false); }
  }
  const send = async () => { if (await post("/api/reset/send", {})) setSent(true); };

  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      if (!sent) return send();
      if (next !== again) return setError("The new passwords do not match.");
      const d = await post("/api/reset/confirm", { code, next });
      if (d) onDone(d.token);
    }}>
      {!sent ? <p>We will email a one-time code to <b translate="no">{user.email}</b>.</p> : <>
        <p role="status">Code sent. Check your inbox and spam folder.</p>
        <label htmlFor="otp">Code from the email</label>
        <input id="otp" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
        <label htmlFor="rp1">New password</label>
        <input id="rp1" type="password" autoComplete="new-password" required minLength={6} value={next} onChange={(e) => setNext(e.target.value)} />
        <label htmlFor="rp2">New password again</label>
        <input id="rp2" type="password" autoComplete="new-password" required minLength={6} value={again} onChange={(e) => setAgain(e.target.value)} />
      </>}
      {error && <p role="alert" className="err">{error}</p>}
      <div className="row">
        <button type="submit" disabled={busy}>{sent ? "Set new password" : "Send code"}</button>
        {sent && <button type="button" className="ghost" disabled={busy} onClick={send}>Send again</button>}
        <button type="button" className="ghost" onClick={onBack}>Back</button>
      </div>
    </form>
  );
}

function AccountSettings({ user, history, onUpdate, onProjectDeleted, onDeleted, onExpired }) {
  const [name, setName] = useState(user.name || "");
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const [mail, setMail] = useState({ current: "", email: "" });
  const [gone, setGone] = useState("");
  const [sure, setSure] = useState("");
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  async function send(part, path, method, body, done) {
    setBusy(true); setMsg({});
    try {
      const r = await fetch(path, { method, headers: { "content-type": "application/json", authorization: `Bearer ${user.token}` }, body: body && JSON.stringify(body) });
      const d = await r.json();
      if (r.status === 401) return onExpired();
      if (!r.ok) throw new Error(d.error);
      setMsg({ part, text: done(d) });
    } catch (e) { setMsg({ part, text: e.message || "Something went wrong. Try again.", bad: true }); }
    finally { setBusy(false); }
  }
  const note = (part) => msg.part === part && <p role="status" className={msg.bad ? "err" : "muted"}>{msg.text}</p>;
  const saveProfile = (extra) => send("profile", "/api/profile", "POST", { name: name.trim(), ...extra }, (d) => { onUpdate({ name: d.name, avatar: d.avatar }); return "Profile saved."; });

  return <>
    <Section title="Profile">
      <Avatar user={user} size={72} />
      <PhotoEditor busy={busy} onSave={(photo) => saveProfile({ photo })} />
      <label htmlFor="pname">Profile name</label>
      <input id="pname" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
      <div className="row"><button disabled={busy} onClick={() => saveProfile()}>Save name</button>{user.avatar && <button className="ghost" disabled={busy} onClick={() => saveProfile({ removePhoto: true })}>Remove picture</button>}</div>
      {note("profile")}
    </Section>

    <Section title="Change password">
    {forgot
      ? <ForgotPassword user={user} onBack={() => setForgot(false)} onDone={(token) => { setForgot(false); onUpdate({ token }); setMsg({ part: "pw", text: "Password changed." }); }} />
      : <form onSubmit={(e) => { e.preventDefault(); if (pw.next !== pw.again) return setMsg({ part: "pw", text: "The new passwords do not match.", bad: true }); send("pw", "/api/password", "POST", pw, () => { setPw({ current: "", next: "", again: "" }); return "Password changed."; }); }}>
      {[["current", "Current password", "current-password"], ["next", "New password", "new-password"], ["again", "New password again", "new-password"]].map(([k, label, auto]) => <div key={k}>
        <label htmlFor={`pw-${k}`}>{label}</label>
        <input id={`pw-${k}`} type="password" autoComplete={auto} required minLength={k === "current" ? 1 : 6} value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} />
        {k === "current" && <button type="button" onClick={() => { setForgot(true); setMsg({}); }} style={{ background: "none", border: 0, boxShadow: "none", padding: 0, margin: "8px 0", minWidth: 0, color: "#b9a8ff", textDecoration: "underline" }}>Forgot password?</button>}
      </div>)}
      <div className="row"><button type="submit" disabled={busy}>Change password</button></div>
      {note("pw")}
    </form>}
    </Section>

    <Section title="Change email address">
    <form onSubmit={(e) => { e.preventDefault(); send("mail", "/api/email", "POST", mail, (d) => { if (d.pending) return "Check your inbox and confirm the change. Your old email works until then."; onUpdate({ email: d.email }); setMail({ current: "", email: "" }); return "Email changed."; }); }}>
      <p className="muted">Current: <span translate="no">{user.email}</span></p>
      <label htmlFor="newmail">New email address</label>
      <input id="newmail" type="email" required value={mail.email} onChange={(e) => setMail({ ...mail, email: e.target.value })} />
      <label htmlFor="mailpw">Current password</label>
      <input id="mailpw" type="password" autoComplete="current-password" required value={mail.current} onChange={(e) => setMail({ ...mail, current: e.target.value })} />
      <div className="row"><button type="submit" disabled={busy}>Change email</button></div>
      {note("mail")}
    </form>
    </Section>

    <Section title="Delete project history">
      <p>Choose the project to delete. Its brief and lessons are removed. This cannot be undone.</p>
      {!history.length && <p className="muted">No saved projects.</p>}
      {history.map((h) => <div className="row" key={h.id}>
        <span translate="no">{h.title}</span>
        {sure === h.id
          ? <><button disabled={busy} onClick={() => send("history", `/api/history/${h.id}`, "DELETE", null, () => { setSure(""); onProjectDeleted(h.id); return "Project deleted."; })}>Yes, delete</button><button className="ghost" onClick={() => setSure("")}>Cancel</button></>
          : <button className="ghost" onClick={() => setSure(h.id)}>Delete</button>}
      </div>)}
      {note("history")}
    </Section>

    <Section title="Delete account">
    <form onSubmit={(e) => { e.preventDefault(); send("gone", "/api/account/delete", "POST", { current: gone }, () => { onDeleted(); return "Account deleted."; }); }}>
      <p>Permanently deletes your login, profile and saved projects. This cannot be undone.</p>
      <label htmlFor="delpw">Type your password to confirm</label>
      <input id="delpw" type="password" autoComplete="current-password" required value={gone} onChange={(e) => setGone(e.target.value)} />
      <div className="row"><button type="submit" disabled={busy || !gone}>Delete my account</button></div>
      {note("gone")}
    </form>
    </Section>
  </>;
}

function ProfileMenu({ user, page, others, notice, onSwitch, onAdd, onLogin, onLogout, onNavigate }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const close = (e) => { if (e.key === "Escape" || (e.type === "pointerdown" && !box.current.contains(e.target))) setOpen(false); };
    addEventListener("pointerdown", close);
    addEventListener("keydown", close);
    return () => { removeEventListener("pointerdown", close); removeEventListener("keydown", close); };
  }, []);
  const name = nameOf(user);
  const go = (p) => { setOpen(false); onNavigate(p); };
  return (
    <div className="profile" ref={box}>
      <button type="button" className="avatar" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Avatar user={user} size={40} />
      </button>
      {open && (
        <div className="menu">
          <div className="who">
            <Avatar user={user} size={48} />
            <div><strong translate={user ? "no" : "yes"}>{name}</strong>{user && <small translate="no">{user.email}</small>}</div>
          </div>
          {onNavigate && GROUPS.map((group, i) => <div className="group" key={i}>
            {group.map((p) => <button type="button" key={p} className={p === page ? "item on" : "item"} onClick={() => go(p)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{(p === "Help" || p === "About") && <circle cx="12" cy="12" r="10" />}<path d={ICONS[p]} /></svg>
              {PAGES[p]}
            </button>)}
          </div>)}
          {(user || others.length > 0) && <div className="group">
            {others.map((a) => <button type="button" key={a.email} className="item" onClick={() => { setOpen(false); onSwitch(a); }}><Avatar user={a} size={28} /><span translate="no" style={{ overflowWrap: "anywhere" }}>{a.email}</span></button>)}
            {user && <button type="button" className="item" onClick={() => { setOpen(false); onAdd(); }}>+ Add another account</button>}
            {notice && <p role="status" className="muted">{notice}</p>}
          </div>}
          <button type="button" className="logout" onClick={() => { setOpen(false); user ? onLogout() : onLogin(); }}>{user ? "Log out" : "Log in"}</button>
        </div>
      )}
    </div>
  );
}

// Checklist lines are stored inside each saved brief as "[ ] task (status)".
function Checklists({ history, current }) {
  const [done, setDone] = useState(() => { try { return JSON.parse(localStorage.getItem("ticks")) || {}; } catch { return {}; } });
  const toggle = (key) => { const next = { ...done, [key]: !done[key] }; setDone(next); try { localStorage.setItem("ticks", JSON.stringify(next)); } catch {} };
  const lists = [
    ...(current ? [{ id: "current", title: "Current request", tasks: current.checklist.map((c) => `${c.task} (${c.status})`) }] : []),
    ...history.map((h) => ({ id: h.id || h.created_at, title: h.title, tasks: [...String(h.brief || "").matchAll(/^\[ \] (.+)$/gm)].map((m) => m[1]) })),
  ].filter((l) => l.tasks.length);
  if (!lists.length) return <p className="muted">No checklists yet. Analyse a request or save a project outcome.</p>;
  return lists.map((l) => <div key={l.id}>
    <h3>{l.title}</h3>
    {l.tasks.map((t) => <label className="tick" key={t}><input type="checkbox" checked={!!done[`${l.id}:${t}`]} onChange={() => toggle(`${l.id}:${t}`)} /> <span>{t}</span></label>)}
  </div>);
}

// Five scores (0-100) worked out from the saved projects.
function Insights({ history }) {
  const total = history.length;
  if (!total) return <p>Save your first project outcome to draw your pentagon.</p>;
  const pc = (n, d) => (d ? Math.round((100 * n) / d) : 0);
  const count = (o) => history.filter((h) => h.outcome === o).length;
  const tasks = history.flatMap((h) => [...String(h.brief || "").matchAll(/^\[ \] .+\((Confirmed|To Be Confirmed|Unclear|Missing)\)$/gm)].map((m) => m[1]));
  const lessons = history.filter((h) => h.lessons?.trim());
  const axes = [
    ["Success", pc(count("Success"), total), "Agree on the scope in writing before you start."],
    ["Clarity", pc(tasks.filter((t) => t === "Confirmed").length, tasks.length), "Get the open questions answered before building."],
    ["Lessons", pc(lessons.length, total), "Write a lesson each time you save a project."],
    ["Detail", pc(lessons.filter((h) => h.lessons.trim().split(/\s+/).length >= 8).length, total), "Write fuller lessons: what happened and what you will change."],
    ["Experience", pc(Math.min(total, 20), 20), "Save more finished projects so the AI has more to learn from."],
  ];
  const CX = 260, CY = 225, R = 145;
  const at = (i, r) => { const a = (Math.PI * 2 * i) / 5 - Math.PI / 2; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; };
  const size = ([, v]) => Math.max(v, 6) * R / 100;
  const shape = (radius) => axes.map((x, i) => at(i, radius(x)).join(",")).join(" ");
  return <>
    <div className="stats">
      <svg viewBox="0 0 520 440" role="img" aria-label={axes.map(([n, v]) => `${n} ${v}%`).join(", ")} style={{ width: "100%", maxWidth: 580, justifySelf: "center", fontFamily: "inherit" }}>
        <defs>
          <linearGradient id="pgBase" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b2a8f" /><stop offset="1" stopColor="#172a6e" /></linearGradient>
          <linearGradient id="pgData" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c084fc" /><stop offset="0.5" stopColor="#8b5cf6" /><stop offset="1" stopColor="#3b82f6" /></linearGradient>
          <filter id="pgGlow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="9" floodColor="#8b5cf6" floodOpacity="0.8" /></filter>
        </defs>
        {[18, 15, 12, 9, 6, 3].map((d) => <polygon key={d} points={shape(() => R)} transform={`translate(0 ${d})`} fill={d > 12 ? "#0f0b2e" : "#241a66"} />)}
        {[1, 0.8, 0.6, 0.4, 0.2].map((f, i) => <polygon key={f} points={shape(() => R * f)} fill={i % 2 ? "#2b2370" : "url(#pgBase)"} stroke="#7c6cf0" strokeWidth="1.2" />)}
        {axes.map((x, i) => <line key={i} x1={CX} y1={CY} x2={at(i, R)[0]} y2={at(i, R)[1]} stroke="#7c6cf0" strokeWidth="1.2" />)}
        {[10, 8, 6, 4, 2].map((d) => <polygon key={d} points={shape(size)} transform={`translate(0 ${d})`} fill="#4c1d95" fillOpacity="0.55" />)}
        <polygon points={shape(size)} fill="url(#pgData)" fillOpacity="0.82" stroke="#e9d5ff" strokeWidth="3" strokeLinejoin="round" filter="url(#pgGlow)" />
        {axes.map((x, i) => { const [px, py] = at(i, size(x)); return <circle key={i} cx={px} cy={py} r="6.5" fill="#fff" stroke="#6d28d9" strokeWidth="3.5" />; })}
        {axes.map(([n, v], i) => { const [px, py] = at(i, R + 48); return (
          <g key={n}>
            <rect x={px - 62} y={py - 24} width="124" height="48" rx="16" fill="#1b1550" stroke="#a78bfa" strokeWidth="1.5" />
            <text x={px} y={py - 6} textAnchor="middle" dominantBaseline="middle" fill="#ddd6fe" fontSize="14">{n}</text>
            <text x={px} y={py + 12} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize="16" fontWeight="700">{`${v}%`}</text>
          </g>
        ); })}
      </svg>
      <div>
        {axes.map(([n, v]) => <div key={n} className="score"><span>{n}</span><b>{v}%</b><progress max="100" value={v} aria-label={n} /></div>)}
        <p className="muted">From your latest {total} saved projects. Success: {count("Success")}, Partial: {count("Partial success")}, Failure: {count("Failure")}.</p>
      </div>
    </div>
    <div style={{ color: "#c9c2e8", margin: "20px 0" }}>
      <h3 style={{ margin: "0 0 8px" }}>How to read this graph</h3>
      <p style={{ margin: "0 0 8px" }}>Each corner is a score from 0 to 100%. The further the point is from the centre, the better.</p>
      <ul style={{ margin: 0, paddingInlineStart: 20 }}>
        {[["Success", "Saved projects that ended in success."], ["Clarity", "Checklist items in your saved briefs that the client confirmed."], ["Lessons", "Saved projects where you wrote what you learned."], ["Detail", "Of those lessons, the ones with 8 words or more."], ["Experience", "How many projects you have saved. 20 gives 100%."]].map(([n, d]) => <li key={n}><b>{n}</b>: <span>{d}</span></li>)}
      </ul>
      <p style={{ margin: "8px 0 0" }}>To raise Lessons and Detail, fill in Lessons learned in the Outcome tab when you save a project.</p>
    </div>
    <h3>Lesson Wall</h3>
    {!lessons.length && <p className="muted">Your lessons will appear here.</p>}
    <div className="wall">
      {lessons.map((h) => <article key={h.id || h.created_at} className={`req ${h.outcome === "Success" ? "Confirmed" : "Unclear"}`}>
        <strong>{h.outcome === "Success" ? "Repeat this" : "Avoid this"}</strong>
        <p translate="no">{h.lessons}</p>
        <p className="muted" translate="no">{h.title}</p>
      </article>)}
    </div>
  </>;
}

const card = { border: "1px solid #2f2a5c", borderRadius: 18, padding: 20, background: "#17152a" };

// The language row lists the choices directly underneath.
function LanguagePicker({ lang, setLang }) {
  const [find, setFind] = useState("");
  const english = new Intl.DisplayNames(["en"], { type: "language" });
  const shown = LANGUAGES.filter(([code, name]) => `${name} ${english.of(code)}`.toLowerCase().includes(find.trim().toLowerCase()));
  const current = LANGUAGES.find(([code]) => code === lang)?.[1] || "English";
  return (
    <Section title={<><span>Language</span>: <span translate="no">{current}</span></>}>
      <input type="search" aria-label="Search language" placeholder="Search language" value={find} onChange={(e) => setFind(e.target.value)} />
      {!shown.length && <p className="muted">No language found.</p>}
      <div role="group" aria-label="Languages" translate="no" style={{ maxHeight: 280, overflowY: "auto", marginTop: 8 }}>
        {shown.map(([code, name]) => (
          <button type="button" key={code} aria-pressed={code === lang} onClick={(e) => { setLang(code); setFind(""); e.currentTarget.closest("details").open = false; }} style={{ display: "block", width: "100%", margin: 0, textAlign: "start", background: code === lang ? "#2a2358" : "transparent", color: "#fff", border: 0, borderRadius: 10, padding: "10px 16px", boxShadow: "none" }}>{name}</button>
        ))}
      </div>
    </Section>
  );
}

// Decoration only: wireframe cubes and atom drawn on a canvas. No state, no text.
function Scene3D() {
  const spot = useRef(null), canvas = useRef(null);
  useEffect(() => {
    const c = canvas.current, g = c.getContext("2d");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame, W, H;
    const resize = () => {
      const d = devicePixelRatio || 1;
      W = innerWidth; H = innerHeight;
      c.width = W * d; c.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    const rot = ([x, y, z], ax, ay, az = 0) => {
      [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
      [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
      [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
      return [x, y, z];
    };
    const flat = ([x, y, z], cx, cy) => { const k = 600 / (600 + z); return [cx + x * k, cy + y * k]; };
    const line = (pts, color) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.strokeStyle = color; g.stroke();
    };
    const V = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    // left, top (fractions of the screen), half size, speed
    const CUBES = [[0.05, 0.18, 30, 1], [0.95, 0.14, 38, -0.7], [0.07, 0.62, 44, -0.6], [0.93, 0.56, 28, 1.3], [0.48, 0.9, 24, 0.9], [0.6, 0.12, 20, -1.1]];
    const circle = (r, ax, ay, az) => Array.from({ length: 73 }, (_, i) => rot([r * Math.cos(i * Math.PI / 36), r * Math.sin(i * Math.PI / 36), 0], ax, ay, az));
    const draw = (ms) => {
      const t = still ? 2 : ms / 1000;
      g.clearRect(0, 0, W, H);
      g.lineWidth = 1.5;
      const small = W < 620;
      CUBES.slice(0, small ? 4 : 6).forEach(([x, y, size, speed], n) => {
        const cy = y * H + Math.sin(t * 0.8 + n) * 14;
        const p = V.map((v) => flat(rot(v.map((q) => q * size * (small ? 0.6 : 1)), t * 0.5 * speed + n, t * 0.7 * speed), x * W, cy));
        E.forEach(([i, j]) => line([p[i], p[j]], n % 2 ? "#38e1ffaa" : "#a78bfacc"));
      });
      const box = spot.current.getBoundingClientRect();
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const R = Math.min(110, box.width / 3), sway = Math.sin(t * 0.4) * 0.6;
      for (let i = 0; i < 3; i++) {
        line(circle(24, (i * Math.PI) / 3, t * 0.8, 0).map((p) => flat(p, cx, cy)), "#c9bbffcc");
        const turn = (i * Math.PI) / 3;
        line(circle(R, 1.26, sway, turn).map((p) => flat(p, cx, cy)), "#a78bfa99");
        const a = t * (2 - i * 0.4) + i * 2;
        const [ex, ey] = flat(rot([R * Math.cos(a), R * Math.sin(a), 0], 1.26, sway, turn), cx, cy);
        g.beginPath(); g.arc(ex, ey, 6, 0, Math.PI * 2);
        g.strokeStyle = "#38e1ff"; g.stroke();
      }
      frame = requestAnimationFrame(draw);
    };
    resize();
    addEventListener("resize", resize);
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", resize); };
  }, []);
  return <>
    <div className="scene3d" ref={spot} aria-hidden="true" />
    <canvas className="bg3d" ref={canvas} aria-hidden="true" />
  </>;
}

export default function App() {
  const [lang, setLang] = useState(() => { try { return localStorage.getItem("lang") || "en"; } catch { return "en"; } });
  useEffect(() => { try { localStorage.setItem("lang", lang); } catch {} }, [lang]);
  useTranslation(lang);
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

  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } });
  const [accounts, setAccounts] = useState(readAccounts);
  const [notice, setNotice] = useState("");
  const keep = (list) => { setAccounts(list); writeAccounts(list); };
  const saveUser = (u) => { setUser(u); try { u ? localStorage.setItem("user", JSON.stringify(u)) : localStorage.removeItem("user"); } catch {} };
  const signIn = (u) => {
    saveUser(u); setHistory([]); setFbMsg(""); setApproach(null); setNotice("");
    if (u) keep([u, ...readAccounts().filter((x) => x.email !== u.email)]);
  };
  const forget = (email) => keep(readAccounts().filter((x) => x.email !== email));
  const updateUser = (changes) => {
    const next = { ...user, ...changes };
    saveUser(next);
    keep([next, ...readAccounts().filter((x) => x.email !== user.email && x.email !== next.email)]);
  };
  // Fetch the saved name and picture after logging in.
  useEffect(() => {
    if (!user?.token) return;
    fetch("/api/me", { headers: { authorization: `Bearer ${user.token}` } }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.email) updateUser(d); }).catch(() => {});
  }, [user?.token]);
  const authHeader = user ? { authorization: `Bearer ${user.token}` } : {};
  const [guest, setGuest] = useState(false);
  const loadHistory = () => user && fetch("/api/history", { headers: authHeader }).then((r) => { if (r.status === 401) signIn(null); return r.ok ? r.json() : []; }).then(setHistory).catch(() => {});
  useEffect(() => { loadHistory(); }, [user?.token]);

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
      setApproach(null); setApproachError(""); setResult(data); setBrief(toBrief(data)); setBefore(previous); setReply(""); setTab("Requirements");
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

  function startAgain() {
    setMessage(""); setResult(null); setSaved(null); setBrief(""); setBefore(null); setReply(""); setQuote(""); setError(""); setApproach(null); setApproachError(""); setTab("Requirements");
    document.querySelector("#msg")?.focus();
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

  const clearWork = () => { setResult(null); setSaved(null); setMessage(""); setBrief(""); setBefore(null); setFb({ title: "", outcome: "Success", lessons: "" }); };
  const changeUser = (u) => {
    if (!u && user) forget(user.email);
    signIn(u); setPage("Review");
    if (!u) { setGuest(false); clearWork(); }
  };
  async function switchTo(a) {
    const r = await fetch("/api/me", { headers: { authorization: `Bearer ${a.token}` } }).catch(() => null);
    if (r?.ok) { clearWork(); signIn(a); setPage("Review"); return; }
    if (r?.status === 401) { forget(a.email); setNotice("That login ended. Log in to it again."); }
    else setNotice("Could not switch. Try again.");
  }
  // Keeps the current account in the list and shows the login screen.
  const addAccount = () => { clearWork(); signIn(null); setGuest(false); setPage("Review"); };
  const menu = <ProfileMenu user={user} page={page} others={accounts.filter((a) => a.email !== user?.email)} notice={notice} onSwitch={switchTo} onAdd={addAccount} onNavigate={user || guest ? (p) => { setPage(p); loadHistory(); } : null} onLogout={() => changeUser(null)} onLogin={() => { if (guest) setPage("Account"); else document.querySelector("#em")?.focus(); }} />;

  if (!user && !guest) return (
    <main className="auth">
      {menu}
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
        {menu}
        <h1>BriefReady</h1>
        <p>Take a vague client request all the way to ready to start.</p>
        <Scene3D />
        <ol className="steps">
          <li>Paste the request and see the gaps</li>
          <li>Send the questions to your client</li>
          <li>Paste the reply and watch readiness update</li>
          <li>Record the outcome so the AI learns for next time</li>
        </ol>
      </header>

      {page !== "Review" && <div className="row"><button className="ghost" onClick={() => setPage("Review")}>← Back to dashboard</button></div>}

      {saved && page === "Review" && !result && (
        <section>
          <h2>Saved: {saved.title}</h2>
          <textarea aria-label="Saved brief" rows={14} value={brief} onChange={(e) => setBrief(e.target.value)} />
          <div className="row"><button onClick={() => navigator.clipboard.writeText(brief)}>Copy brief</button><button className="ghost" onClick={() => setSaved(null)}>Close</button></div>
        </section>
      )}

      {page === "Account" ? <Account user={user} onUser={changeUser} /> : page === "Review" ? <div className="work">
        <div>
          <section>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <label htmlFor="msg" style={{ fontWeight: 700, fontSize: "1.1rem" }}>Client message</label>
              <button type="button" className="ghost" aria-label="Clear and start again" title="Clear and start again" disabled={loading || (!message && !result)} onClick={startAgain} style={{ width: 42, height: 42, minWidth: 0, padding: 0, margin: 0, borderRadius: "50%", display: "grid", placeItems: "center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 11-2.6-6.4M21 3v6h-6" /></svg>
              </button>
            </div>
            <textarea id="msg" style={{ fontWeight: 600 }} rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Paste a WhatsApp message, email or project description" />
            <div className="row">
              <button onClick={() => analyze(message.trim())} disabled={loading || message.trim().length < 10}>{loading ? "Analysing…" : "Analyse request"}</button>
              <button className={result && tab === "AI" ? "" : "ghost"} title="Learns from your past projects" disabled={!result || loading || learning} onClick={() => { setTab("AI"); if (user && approach?.request !== result.message) getApproach(); setTimeout(() => document.querySelector("#results")?.scrollIntoView({ behavior: "smooth", block: "nearest" })); }}>✦ AI</button>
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
          <section id="results">
            <div className="row" role="group" aria-label="Views">
              {TABS.map((t) => <button key={t} className={t === tab ? "" : "ghost"} aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}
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
                          {r.evidence ? <button className="quote" translate="no" onClick={() => setQuote(r.evidence)}>“{r.evidence}”</button> : <p className="muted">No supporting phrase in the message.</p>}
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
              <blockquote translate="no">{note}</blockquote>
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

            {tab === "Outcome" && (
              <form onSubmit={sendFeedback}>
                <label htmlFor="t">Project name</label>
                <input id="t" value={fb.title} onChange={(e) => setFb({ ...fb, title: e.target.value })} />
                <label htmlFor="o">Outcome</label>
                <select id="o" value={fb.outcome} onChange={(e) => setFb({ ...fb, outcome: e.target.value })}>
                  <option value="Success">Success</option><option value="Partial success">Partial success</option><option value="Failure">Failure</option>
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
      </div> : page === "Dashboard" ? <div ref={(el) => el?.querySelectorAll("h2").forEach((h) => { if (h.textContent === "Dashboard") h.textContent = "My Projects"; })}><Dashboard history={history} user={user} onOpen={openSaved} onLogin={() => setPage("Account")} /></div> : <section>
        <h2>{PAGES[page]}</h2>
        {page === "Checklists" && <Checklists history={history} current={result} />}
        {page === "Settings" && <>
          <style>{".setting summary::-webkit-details-marker{display:none}.setting[open] .arrow{transform:rotate(180deg)}"}</style>
          <LanguagePicker lang={lang} setLang={setLang} />
          {user
            ? <AccountSettings key={user.email} user={user} onUpdate={updateUser} history={history} onProjectDeleted={(id) => { setHistory((list) => list.filter((h) => h.id !== id)); if (saved?.id === id) clearWork(); }} onDeleted={() => changeUser(null)} onExpired={() => changeUser(null)} />
            : <p className="muted">Log in to manage your account.</p>}
        </>}
        {page === "Profile" && (user
          ? <><div style={{ display: "flex", gap: 16, alignItems: "center" }}><Avatar user={user} size={72} /><strong translate="no">{nameOf(user)}</strong></div><p>Logged in as <span translate="no">{user.email}</span></p><div className="row"><button onClick={() => changeUser(null)}>Log out</button></div></>
          : <><p>You are using BriefReady as a guest.</p><div className="row"><button onClick={() => setPage("Account")}>Log in</button></div></>)}
        {page === "Stats" && (user ? <Insights history={history} /> : <p>Log in to see your statistics.</p>)}
        {page === "Help" && <>
          <p className="muted">Learn the four steps, or send us a message.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))", gap: 16 }}>
            <div style={card}>
              <h3 style={{ marginTop: 0 }}>How it works</h3>
              {["Paste the client request and press Analyse request.", "Send the questions to your client.", "Paste the reply to update the results.", "Save the outcome so the AI learns for next time."].map((t, i) => (
                <div key={t} style={{ display: "flex", gap: 12, alignItems: "center", margin: "12px 0" }}>
                  <b translate="no" style={{ flex: "none", width: 30, height: 30, borderRadius: "50%", display: "grid", placeItems: "center", background: "#8b7cf6", color: "#0b0b0f" }}>{i + 1}</b>
                  <span>{t}</span>
                </div>
              ))}
            </div>
            <div style={card}>
              <h3 style={{ marginTop: 0 }}>Contact support</h3>
              <p>Found a problem or have a question? Email us and describe what happened. A screenshot helps.</p>
              <p translate="no" style={{ fontWeight: 700, color: "#c9bbff", overflowWrap: "anywhere" }}>{SUPPORT_EMAIL}</p>
              <div className="row">
                <a href={`https://mail.google.com/mail/?view=cm&to=${SUPPORT_EMAIL}&su=BriefReady%20support`} target="_blank" rel="noreferrer">Write in Gmail</a>
                <button type="button" className="ghost" onClick={(e) => { const b = e.currentTarget; navigator.clipboard.writeText(SUPPORT_EMAIL).then(() => { b.textContent = "Copied"; }).catch(() => {}); }}>Copy address</button>
              </div>
            </div>
          </div>
        </>}
        {page === "About" && <>
          {["BriefReady turns a vague client request into a clear project brief.", "It shows what is confirmed, what is unclear and what is still missing.", "It prepares a checklist and polite questions that you can send to your client.", "It can also use your past project lessons to suggest a better approach."].map((line) => <p key={line} style={{ margin: "4px 0" }}>{line}</p>)}
          <h3>Note: how to use it</h3>
          <p>Paste the client’s message and press Analyse request. Send the questions to your client, then paste the reply to update the results. When the project ends, save the outcome and what you learned.</p>
          <h3>Who it is useful for</h3>
          <p>Freelancers, web and app developers, designers, small agencies and students who take on client projects.</p>
        </>}
      </section>}

    </main>
  );
}
