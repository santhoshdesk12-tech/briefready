export default function Dashboard({ history, user, onOpen, onLogin }) {
  const list = Array.isArray(history) ? history : [];
  const count = (o) => list.filter((h) => h.outcome === o).length;
  const cards = [
    [list.length, "Projects recorded"],
    [count("Success"), "Success"],
    [count("Partial success"), "Partial success"],
    [count("Failure"), "Failure"],
    [list.length ? `${Math.round((100 * count("Success")) / list.length)}%` : "—", "Success rate"],
  ];

  return (
    <section>
      <h2>Dashboard</h2>
      {!user && <div className="row"><button type="button" onClick={onLogin}>Log in</button></div>}
      <p className="muted">Based on the latest 20 saved project outcomes.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        {cards.map(([n, label]) => (
          <article key={label} className="req">
            <strong style={{ display: "block", fontSize: "1.8rem" }}>{n}</strong>
            <span className="muted">{label}</span>
          </article>
        ))}
      </div>
      {list.length === 0 && <p className="muted">Analyse a request, then record how the project went to fill this dashboard.</p>}
      {list.map((h, i) => (
        <article key={h.id ?? i} className="req">
          <strong>{h.title || "Untitled project"}</strong> <span className="muted">{h.outcome}</span>
          {h.lessons && <p>{h.lessons}</p>}
          <div className="row"><button type="button" className="ghost" onClick={() => onOpen(h)}>Open</button></div>
        </article>
      ))}
    </section>
  );
}
