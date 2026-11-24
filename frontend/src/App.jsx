import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import WorkspaceSwitcher from "./components/WorkspaceSwitcher";
import Overview from "./pages/Overview";
import Syllabus from "./pages/Syllabus";
import Planner from "./pages/Planner";
import Tutor from "./pages/Tutor";
import ExpressionMirror from "./pages/ExpressionMirror";
import "./index.css";

const PAGES = {
  overview: Overview,
  syllabus: Syllabus,
  planner: Planner,
  tutor: Tutor,
  progress: Progress,
  expression: ExpressionMirror,
};

export default function App() {
  const [active, setActive] = useState("overview");
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("nexser-theme") || "light";
    } catch {
      return "light";
    }
  });
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem("nexser-mode") || "study";
    } catch {
      return "study";
    }
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleTheme = () => {
    setTheme((t) => {
      const next = t === "light" ? "dark" : "light";
      try {
        localStorage.setItem("nexser-theme", next);
      } catch {}
      return next;
    });
  };

  const changeMode = (next) => {
    setMode(next);
    try {
      localStorage.setItem("nexser-mode", next);
    } catch {}
  };

  const Page = PAGES[active] || Overview;

  return (
    <div className={`app theme-${theme}`}>
      <Sidebar
        active={active}
        onSelect={(id) => {
          setActive(id);
          setSidebarOpen(false);
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="main">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            ☰
          </button>
          <div className="topbar-title">NEXSER</div>
          <WorkspaceSwitcher mode={mode} onChange={changeMode} />
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "light" ? "Dark" : "Light"}
          </button>
        </header>
        <main className="content">
          <Page />
        </main>
      </div>
    </div>
  );
}
