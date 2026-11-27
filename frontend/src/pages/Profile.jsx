import { useState } from "react";

export default function Profile({ onBack, onLogout }) {
  const [tab, setTab] = useState("profile");
  const [prefs, setPrefs] = useState(() => {
    try { return JSON.parse(localStorage.getItem("prana-prefs") || "{}"); } catch { return {}; }
  });
  const savePrefs = (next) => { setPrefs(next); try { localStorage.setItem("prana-prefs", JSON.stringify(next)); } catch {} };

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 className="page-title">Profile & Data</h1>
        <button className="btn btn-ghost" onClick={onBack}>Back</button>
        {onLogout && <button className="btn btn-ghost" onClick={onLogout}>Log out</button>}
      </div>
      <div className="card">
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {["profile","personalisation","knowledge","conversations","memory","privacy"].map((t) => (
            <button key={t} className={`btn ${tab === t ? "btn-primary" : ""}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
      </div>
      {tab === "profile" && (
        <div className="card">
          <p className="card-text">Account type: Guest / Signed-in (local).</p>
          <label className="file-meta">Display name
            <input className="input" style={{ marginLeft: "8px" }} value={prefs.name || ""} onChange={(e) => savePrefs({ ...prefs, name: e.target.value })} />
          </label>
        </div>
      )}
      {tab === "personalisation" && (
        <div className="card">
          <label className="file-meta">Communication style
            <select className="select" style={{ marginLeft: "8px" }} value={prefs.style || "balanced"} onChange={(e) => savePrefs({ ...prefs, style: e.target.value })}>
              <option value="concise">Concise</option>
              <option value="balanced">Balanced</option>
              <option value="detailed">Detailed</option>
            </select>
          </label>
          <label className="file-meta" style={{ display: "block", marginTop: "8px" }}>
            <input type="checkbox" checked={prefs.personalisationEnabled !== false} onChange={(e) => savePrefs({ ...prefs, personalisationEnabled: e.target.checked })} />
            Enable personalisation
          </label>
        </div>
      )}
      {tab === "knowledge" && (
        <div className="card"><p className="card-text">No uploaded documents available in this build.</p></div>
      )}
      {tab === "conversations" && (
        <div className="card"><p className="card-text">Stress Relief and Yoga conversations are stored locally where supported.</p></div>
      )}
      {tab === "memory" && (
        <div className="card"><p className="card-text">Memory controls available; personalisation can be disabled above.</p></div>
      )}
      {tab === "privacy" && (
        <div className="card"><p className="card-text">Data is stored locally. Camera processing stays in the browser. No camera frames are sent to AI.</p></div>
      )}
    </section>
  );
}
