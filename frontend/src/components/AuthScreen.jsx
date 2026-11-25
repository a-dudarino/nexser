import { useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

export default function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isSupabaseConfigured()) {
    return (
      <section className="card">
        <h1 className="page-title">Authentication not configured</h1>
        <p className="card-text">
          Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env to enable sign-up and login.
        </p>
      </section>
    );
  }

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage("Check your email to confirm your account.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card" style={{ maxWidth: "420px", margin: "40px auto" }}>
      <h1 className="page-title">{mode === "login" ? "Login" : "Sign up"}</h1>
      <p className="page-subtitle">Use your email and password.</p>
      <form onSubmit={submit}>
        <div style={{ display: "grid", gap: "12px" }}>
          <input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" required />
          <input className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" required />
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Login" : "Sign up"}
          </button>
        </div>
      </form>
      {message && <p className="card-text" style={{ marginTop: "12px" }}>{message}</p>}
      <button className="btn btn-ghost" style={{ marginTop: "12px" }} onClick={() => setMode(mode === "login" ? "signup" : "login")}>
        {mode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
      </button>
    </section>
  );
}
