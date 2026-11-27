import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import AuthScreen from "./components/AuthScreen";
import ResetPassword from "./components/ResetPassword";
import VerificationScreen from "./components/VerificationScreen";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import WorkspaceSwitcher from "./components/WorkspaceSwitcher";
import LandingPage from "./pages/LandingPage";
import Overview from "./pages/Overview";
import StressRelief from "./pages/StressRelief";
import Tasks from "./pages/Tasks";
import Meditation from "./pages/Meditation";
import Yoga from "./pages/Yoga";
import Profile from "./pages/Profile";
import "./index.css";

const PAGES = {
  overview: Overview,
  stressrelief: StressRelief,
  tasks: Tasks,
  meditation: Meditation,
  yoga: Yoga,
  profile: Profile,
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
  const [guest, setGuest] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authView, setAuthView] = useState(() => {
    try {
      return localStorage.getItem("solace-pending-verification-email") ? "verify" : "landing";
    } catch {
      return "landing";
    }
  });

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error(error);
      setSession(data?.session ?? null);
      if (data?.session?.user?.email_confirmed_at) {
        try { localStorage.removeItem("solace-pending-verification-email"); } catch {}
      }
      setAuthLoading(false);
    }).catch(() => setAuthLoading(false));
    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession ?? null);
      if (event === "PASSWORD_RECOVERY") setAuthView("reset");
    });
    return () => {
      try { listener?.subscription?.unsubscribe(); } catch {}
    };
  }, []);

  const handleLogout = async () => {
    if (supabase && session) await supabase.auth.signOut();
    setSession(null);
    setGuest(false);
    setAuthView("landing");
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

  if (authView === "reset") {
    return <ResetPassword onDone={() => { supabase?.auth.signOut(); setSession(null); setGuest(false); setAuthView("login"); }} />;
  }

  if (!session && !guest) {
    if (authView === "login") return <AuthScreen initialMode="login" onPendingVerification={() => setAuthView("verify")} onGuest={() => setGuest(true)} />;
    if (authView === "signup") return <AuthScreen initialMode="signup" onPendingVerification={() => setAuthView("verify")} onGuest={() => setGuest(true)} />;
    if (authView === "verify") return <VerificationScreen onBack={() => setAuthView("landing")} />;
    if (authView === "reset") return <ResetPassword onDone={() => setAuthView("login")} />;
    return <LandingPage onGetStarted={() => setAuthView("signup")} onSignIn={() => setAuthView("login")} />;
  }

  if (session && session.user && !session.user.email_confirmed_at) {
    return <VerificationScreen onBack={() => setAuthView("landing")} />;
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
          <div className="topbar-title">AQUA</div>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "light" ? "Dark" : "Light"}
          </button>
          {isSupabaseConfigured() && session && (
            <button className="btn btn-ghost" onClick={handleLogout}>Logout</button>
          )}
          <button className="btn btn-ghost" onClick={() => setActive("profile")}>Profile</button>
        </header>
        <main className="content">
          <Page onNavigate={setActive} storageKey={guest ? "prana-tasks-guest" : session?.user?.id ? `prana-tasks-${session.user.id}` : "prana-tasks"} onLogout={handleLogout} />
        </main>
      </div>
    </div>
  );
}
