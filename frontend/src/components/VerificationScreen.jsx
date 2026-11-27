import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

export default function VerificationScreen({ onBack }) {
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem("solace-pending-verification-email") || "";
    } catch {
      return "";
    }
  });
  const [status, setStatus] = useState("pending");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hash = window.location.hash || "";
    if (hash.includes("error=")) {
      const params = new URLSearchParams(hash.replace(/^#/, ""));
      setMessage(params.get("error_description") || "Verification link is invalid or expired.");
      setStatus("error");
      return;
    }

    if (!isSupabaseConfigured()) return;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setMessage(error.message);
        setStatus("error");
        return;
      }
      const user = data.session?.user;
      if (user?.email_confirmed_at) {
        try {
          localStorage.removeItem("solace-pending-verification-email");
        } catch {}
        setStatus("verified");
        setMessage("Email verified. You can now access SOLACE.");
      }
    });
  }, []);

  const resend = async () => {
    if (!email) {
      setMessage("Enter the email you used to sign up.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email });
      if (error) throw error;
      setMessage("Verification email sent.");
    } catch (error) {
      setMessage(error.message || "Could not resend verification email.");
    } finally {
      setLoading(false);
    }
  };

  if (status === "verified") {
    return (
      <section className="card" style={{ maxWidth: "460px", margin: "40px auto" }}>
        <h1 className="page-title">Email verified</h1>
        <p className="card-text">Your account is ready. You can now use SOLACE.</p>
      </section>
    );
  }

  return (
    <section className="card" style={{ maxWidth: "460px", margin: "40px auto" }}>
      <h1 className="page-title">Verify your email</h1>
      <p className="card-text">
        We sent a verification link to your email address. Open it to continue.
      </p>
      <div style={{ display: "grid", gap: "12px", marginTop: "16px" }}>
        <input
          className="input"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
        />
        <button className="btn btn-primary" onClick={resend} disabled={loading}>
          {loading ? "Sending..." : "Resend verification email"}
        </button>
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
      </div>
      {message && <p className="card-text" style={{ marginTop: "12px" }}>{message}</p>}
    </section>
  );
}
