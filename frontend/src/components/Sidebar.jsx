export default function Sidebar({ active, onSelect, theme, onToggleTheme, open, onClose }) {
  const items = [
    { id: "overview", label: "Home" },
    { id: "stressrelief", label: "Stress Relief AI" },
    { id: "tasks", label: "Tasks" },
    { id: "meditation", label: "Meditation" },
    { id: "yoga", label: "Yoga" },
  ];

  return (
    <>
      {open && <div className="overlay open" onClick={onClose} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand"><img src="/images/AQUALOGO.png" alt="AQUA" style={{ height: "56px", width: "auto", display: "block" }} /></div>
        <div className="sidebar-tagline">Make space for a better you.</div>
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
