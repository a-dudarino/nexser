export default function Sidebar({ active, onSelect, theme, onToggleTheme, open, onClose }) {
  const items = [
    { id: "overview", label: "Overview" },
    { id: "syllabus", label: "My Syllabus" },
    { id: "planner", label: "Study Planner" },
    { id: "tutor", label: "AI Tutor" },
    { id: "progress", label: "Progress" },
    { id: "expression", label: "Expression Mirror" },
  ];

  return (
    <>
      {open && <div className="overlay open" onClick={onClose} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">NEXSER</div>
        <div className="sidebar-tagline">The Future of Feeling Ready.</div>
        <nav className="nav">
          {items.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${active === item.id ? "active" : ""}`}
              onClick={() => onSelect(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="theme-toggle" onClick={onToggleTheme}>
            {theme === "light" ? "Switch to dark" : "Switch to light"}
          </button>
        </div>
      </aside>
    </>
  );
}
