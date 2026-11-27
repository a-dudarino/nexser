export default function Overview({ onNavigate }) {
  const go = (id) => onNavigate && onNavigate(id);
  return (
    <section>
      <h1 className="page-title">AQUA</h1>
      <p className="page-subtitle">Make space for a better you.</p>

      <div className="card">
        <h2 className="card-title">Pillars</h2>
        <div className="pillars">
          <div className="pillar">
            <h3>Focus</h3>
            <p>Study support and syllabus-driven learning.</p>
          </div>
          <div className="pillar">
            <h3>Meditation</h3>
            <p>Guided breathing and calm sessions.</p>
          </div>
          <div className="pillar">
            <h3>Yoga</h3>
            <p>Pose search and mindful movement.</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Supporting Features</h2>
        <p className="card-text">AI Companion and Study Support.</p>
      </div>
    </section>
  );
}
