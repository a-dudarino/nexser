import { useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

export default function AuthScreen({ initialMode = "login", onPendingVerification, onGuest }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isSupabaseConfigured()) {
    return (
      <section className="card">
        <h1 className="page-title">Authentication not configured</h1>
        <p className="card-text">
          Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env to enable sign-up and login.
        </p>
      </section>
    );
  }

  const [forgot, setForgot] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const sendReset = async () => {
    if (!email) { setMessage("Enter your email first."); return; }
    setLoading(true); setMessage("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      if (error) throw error;
      setResetSent(true);
      setMessage("Password reset email sent.");
    } catch (err) {
      setMessage(err.message || "Failed to send reset email.");
    } finally {
      setLoading(false);
    }
  };
  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          try {
            localStorage.setItem("solace-pending-verification-email", email);
          } catch {}
          onPendingVerification?.(email);
          setMessage("Check your email to confirm your account.");
        } else {
          setMessage("Account created.");
        }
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
      {mode === "login" && (
        <button className="btn btn-ghost" style={{ marginTop: "8px" }} onClick={sendReset} disabled={loading}>
          Forgot password?
        </button>
      )}
      <button className="btn btn-ghost" style={{ marginTop: "12px" }} onClick={() => setMode(mode === "login" ? "signup" : "login")}>
        {mode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
      </button>
      {onGuest && (
        <button className="btn btn-ghost" style={{ marginTop: "8px" }} onClick={onGuest}>
          Continue as Guest
        </button>
      )}
      <p className="card-text" style={{ marginTop: "12px", fontSize: "12px" }}>
        Guest data is stored locally and may be lost if browser data is cleared.
      </p>
    </section>
  );
}
