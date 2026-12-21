const OUTCOMES = ["Success", "Partial success", "Failure"];

export default function Dashboard({ history, user, onOpen, onLogin }) {
  const total = history.length;
  const count = (o) => history.filter((h) => h.outcome === o).length;
  const cards = [["Projects recorded", total], ...OUTCOMES.map((o) => [o, count(o)]),
    ["Success rate", total ? `${Math.round((count("Success") / total) * 100)}%` : "—"]];

  if (!user) return (
    <section>
      <h2>Dashboard</h2>
      <p>Log in to save projects and come back to them later.</p>
      <button onClick={onLogin}>Log in or create account</button>
    </section>
  );

  return (
    <section>
      <h2>Dashboard</h2>
      <p className="muted">Based on the latest 20 saved project outcomes.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10 }}>
        {cards.map(([label, value]) => (
          <div key={label} className="req">
            <strong style={{ fontSize: "1.7rem", display: "block" }}>{value}</strong>
            <span className="muted">{label}</span>
          </div>
        ))}
      </div>
      {total === 0 && <p className="muted">Analyse a request, then record how the project went to fill this dashboard.</p>}
      {total > 0 && <h3>Recent projects and lessons</h3>}
      {history.slice(0, 20).map((h, i) => (
        <article key={i} className="req">
          <strong>{h.title}</strong> <span className="muted">{h.outcome}</span>
          {h.lessons && <p>{h.lessons}</p>}
          <button className="ghost" onClick={() => onOpen(h)}>Open</button>
        </article>
      ))}
    </section>
  );
}
