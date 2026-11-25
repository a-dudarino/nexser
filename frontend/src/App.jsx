import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import AuthScreen from "./components/AuthScreen";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import WorkspaceSwitcher from "./components/WorkspaceSwitcher";
import Overview from "./pages/Overview";
import Syllabus from "./pages/Syllabus";
import Tutor from "./pages/Tutor";
import Meditation from "./pages/Meditation";
import Yoga from "./pages/Yoga";
import "./index.css";

const PAGES = {
  overview: Overview,
  syllabus: Syllabus,
  tutor: Tutor,
  meditation: Meditation,
  yoga: Yoga,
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
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
  };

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

  if (authLoading) {
    return <div className={`app theme-${theme}`}><main className="content">Loading authentication...</main></div>;
  }

  if (isSupabaseConfigured() && !session) {
    return (
      <div className={`app theme-${theme}`}>
        <main className="content">
          <AuthScreen />
        </main>
      </div>
    );
  }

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
