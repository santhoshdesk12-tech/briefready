import { useState } from "react";

const STYLE = { Success: "Confirmed", "Partial success": "Unclear", Failure: "Missing" };

export default function Dashboard({ history, user, onOpen, onLogin }) {
  const [filter, setFilter] = useState("All");

  if (!user) return (
    <section>
      <h2>Dashboard</h2>
      <p>Log in to see your saved projects.</p>
      <button onClick={onLogin}>Log in</button>
    </section>
  );

  const count = (o) => history.filter((h) => h.outcome === o).length;
  const rate = history.length ? `${Math.round((100 * count("Success")) / history.length)}%` : "—";
  const cards = [
    ["All", history.length, "Projects recorded"],
    ["Success", count("Success"), "Success"],
    ["Partial success", count("Partial success"), "Partial success"],
    ["Failure", count("Failure"), "Failure"],
  ];
  const shown = filter === "All" ? history : history.filter((h) => h.outcome === filter);

  return (
    <section>
      <h2>Dashboard</h2>
      <p className="muted">Based on the latest 20 saved project outcomes. Success rate: {rate}</p>
      <div role="group" aria-label="Filter projects" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        {cards.map(([key, n, label]) => (
          <button key={key} type="button" className="ghost" aria-pressed={filter === key} onClick={() => setFilter(key)}
            style={{ textAlign: "left", borderRadius: 18, padding: "16px 20px", borderColor: filter === key ? "var(--brand)" : "var(--line)", background: filter === key ? "rgba(139,124,255,.16)" : "transparent" }}>
            <span style={{ display: "block", fontSize: "1.8rem" }}>{n}</span>
            <span className="muted">{label}</span>
          </button>
        ))}
      </div>

      <h3>{filter === "All" ? "All projects" : `${filter} projects`} ({shown.length})</h3>
      {shown.length === 0 && <p className="muted">No projects here yet. Analyse a request, then save its result in the Outcome tab.</p>}
      {shown.map((h, i) => (
        <article key={h.id ?? i} className={`req ${STYLE[h.outcome] || ""}`}>
          <strong>{h.title || "Untitled project"}</strong> <span className="muted">{h.outcome}{h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString()}` : ""}</span>
          {h.lessons && <p>{h.lessons}</p>}
          <div className="row"><button type="button" onClick={() => onOpen(h)}>View project</button></div>
        </article>
      ))}
    </section>
  );
}
