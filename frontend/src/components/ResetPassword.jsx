import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

export default function ResetPassword({ onDone }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) { setMessage("Authentication not configured."); return; }
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data?.session) {
        setMessage("This recovery link is invalid or expired. Request a new one.");
      } else {
        setReady(true);
      }
    });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) { setMessage("Invalid or expired recovery link."); return; }
    if (password.length < 6) { setMessage("Password must be at least 6 characters."); return; }
    if (password !== confirm) { setMessage("Passwords do not match."); return; }
    setLoading(true); setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Password updated. You can now sign in.");
      setTimeout(() => onDone?.(), 1200);
    } catch (err) {
      setMessage(err.message || "Reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card" style={{ maxWidth: "420px", margin: "40px auto" }}>
      <h1 className="page-title">Reset password</h1>
      <form onSubmit={submit}>
        <div style={{ display: "grid", gap: "12px" }}>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" required />
          <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm password" required />
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Please wait..." : "Update password"}</button>
        </div>
      </form>
      {message && <p className="card-text" style={{ marginTop: "12px" }}>{message}</p>}
    </section>
  );
}
