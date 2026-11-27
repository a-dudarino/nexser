import { useEffect, useRef, useState } from "react";
import { requestTutor } from "../api";

function getSessionId() {
  try {
    let id = sessionStorage.getItem("aqua-guest-session");
    if (!id) { id = (crypto.randomUUID && crypto.randomUUID()) || `g-${Date.now()}-${Math.random()}`; sessionStorage.setItem("aqua-guest-session", id); }
    return id;
  } catch { return "guest"; }
}
function loadSession() {
  try {
    const raw = localStorage.getItem(`prana-stress-session-${getSessionId()}`);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !s.eligible || Date.now() >= s.eligible) return null;
    return s;
  } catch { return null; }
}
function nextEligible() {
  const d = new Date();
  d.setHours(1, 0, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d.getTime();
}
function loadConversations() {
  try { return JSON.parse(localStorage.getItem("prana-stress-conversations") || "[]"); } catch { return []; }
}
function saveConversations(conversations) {
  try { localStorage.setItem("prana-stress-conversations", JSON.stringify(conversations)); } catch {}
}

const CATEGORIES = ["School or work", "Friends or relationships", "Family", "Future or uncertainty", "Something personal", "Something else"];
const PREFERENCES = ["Talk about it", "Organise my thoughts", "Find a practical solution", "Try a calming exercise", "I'm not sure yet"];

export default function StressRelief() {
  const saved = loadSession();
  const [phase, setPhase] = useState(saved ? "chat" : "checkin");
  const [checkin, setCheckin] = useState(saved?.checkin || { bother: null, category: null, detail: "", intensity: 5, preference: null });
  const [step, setStep] = useState(0);
  const [messages, setMessages] = useState(saved?.messages || []);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState(loadConversations);
  const [activeId, setActiveId] = useState(null);
  useEffect(() => {
    if (phase === "chat") {
      try { localStorage.setItem(`prana-stress-session-${getSessionId()}`, JSON.stringify({ checkin, messages, eligible: nextEligible() })); } catch {}
    }
  }, [phase, checkin, messages]);
  const [showHistory, setShowHistory] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const toggleCamera = async () => {
    if (cameraOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
      setCameraError(null);
    } catch (e) {
      setCameraError("Camera unavailable or permission denied.");
    }
  };

  const finishCheckin = async () => {
    if (loading) return;
    const ctx = `Stress check-in context (user answers, not a diagnosis): bother=${checkin?.bother ?? "not provided"}; category=${checkin?.category || "none"}; detail=${checkin?.detail || "not provided"}; intensity=${checkin?.intensity ?? 5}/10; preference=${checkin?.preference || "not specified"}; camera_analysis=not used (optional, low influence).`;
    const first = { role: "user", content: ctx, timestamp: new Date().toISOString() };
    setMessages([]);
    setPhase("chat");
    setLoading(true);
    try {
      const result = await requestTutor({ message: first.content, mode: "stress", history: [] });
      const assistant = { role: "assistant", content: result.reply, timestamp: result.timestamp || new Date().toISOString() };
      setMessages([assistant]);
    } catch (err) {
      setMessages([{ role: "assistant", content: `Error: ${err.message}`, timestamp: new Date().toISOString() }]);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMessage = { role: "user", content: input.trim(), timestamp: new Date().toISOString() };
    const next = [...messages, userMessage];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const result = await requestTutor({ message: userMessage.content, mode: "stress", history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })) });
      const assistant = { role: "assistant", content: result.reply, timestamp: result.timestamp || new Date().toISOString() };
      const updated = [...next, assistant];
      setMessages(updated);
      persistConversation(updated);
    } catch (err) {
      setMessages([...next, { role: "assistant", content: `Error: ${err.message}`, timestamp: new Date().toISOString() }]);
    } finally {
      setLoading(false);
    }
  };

  const persistConversation = (updated) => {
    const id = activeId || `conv-${Date.now()}`;
    const title = updated.find((m) => m.role === "user")?.content.slice(0, 48) || "New conversation";
    const record = { id, title, messages: updated, updatedAt: new Date().toISOString() };
    const existing = conversations.filter((c) => c.id !== id);
    const next = [record, ...existing];
    setConversations(next);
    setActiveId(id);
    saveConversations(next);
  };

  if (phase === "checkin") {
    return (
      <section>
        <h1 className="page-title">Make space to breathe.</h1>
        <p className="page-subtitle">A place to pause, untangle your thoughts, and find your next small step.</p>

        <div className="card">
          <h2 className="card-title">Optional camera check-in</h2>
          <p className="card-text">Camera is never activated automatically. No images are stored or uploaded. Expression analysis has low influence and is optional.</p>
          <button className="btn" onClick={toggleCamera}>{cameraOn ? "Stop camera" : "Use camera (optional)"}</button>
          {cameraError && <p className="card-text">{cameraError}</p>}
          {cameraOn && <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", maxWidth: "320px", marginTop: "12px" }} />}
          {cameraOn && <p className="card-text">Expression analysis is not available in this build; camera is preview only.</p>}
        </div>

        <div className="card">
          {step === 0 && (
            <>
              <p className="card-text">Hey, is there anything on your mind right now?</p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {["Yes", "A little", "No", "I'm not sure"].map((o) => (
                  <button key={o} className="btn" onClick={() => { setCheckin({ ...checkin, bother: o }); setStep(o === "No" ? 4 : 1); }}>{o}</button>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <p className="card-text">What's been weighing on you the most?</p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {CATEGORIES.map((c) => (
                  <button key={c} className="btn" onClick={() => { setCheckin({ ...checkin, category: c }); setStep(2); }}>{c}</button>
                ))}
              </div>
              <button className="btn btn-ghost" onClick={() => setStep(4)}>Skip</button>
            </>
          )}
          {step === 2 && (
            <>
              <p className="card-text">Would you like to share a little more about it?</p>
              <textarea className="input" rows={3} value={checkin.detail} onChange={(e) => setCheckin({ ...checkin, detail: e.target.value })} />
              <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                <button className="btn btn-primary" onClick={() => setStep(3)}>Continue</button>
                <button className="btn btn-ghost" onClick={() => setStep(3)}>Skip</button>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <p className="card-text">On a scale of 1 to 10, how intense does it feel right now?</p>
              <input type="range" min="1" max="10" value={checkin.intensity} onChange={(e) => setCheckin({ ...checkin, intensity: Number(e.target.value) })} />
              <span>{checkin.intensity}</span>
              <div style={{ marginTop: "8px" }}>
                <button className="btn btn-primary" onClick={() => setStep(4)}>Continue</button>
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <p className="card-text">What kind of support would feel most helpful?</p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {PREFERENCES.map((p) => (
                  <button key={p} className="btn" onClick={() => { setCheckin({ ...checkin, preference: p }); finishCheckin(); }}>{p}</button>
                ))}
              </div>
              <button className="btn btn-ghost" onClick={() => finishCheckin()}>Skip</button>
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <div>
          <h1 className="page-title">Make space to breathe.</h1>
          <p className="page-subtitle">A place to pause, untangle your thoughts, and find your next small step.</p>
        </div>
        <button className="btn" onClick={() => setShowHistory((v) => !v)}>Previous Chats</button>
      </div>
      {showHistory && (
        <div className="card">
          {conversations.length === 0 && <p className="card-text">No saved conversations.</p>}
          {conversations.map((c) => (
            <div key={c.id} className="file-row">
              <div>{c.title}</div>
              <button className="btn btn-ghost" onClick={() => { setMessages(c.messages || []); setActiveId(c.id); setShowHistory(false); }}>Open</button>
            </div>
          ))}
        </div>
      )}
      <div className="card">
        <div style={{ minHeight: "240px", marginBottom: "12px" }}>
          {messages.length === 0 && <p className="card-text">Start a conversation.</p>}
          {messages.map((m, i) => (
            <div key={i} style={{ marginBottom: "12px" }}>
              <div className="file-meta">{m.role}</div>
              <div>{m.content}</div>
            </div>
          ))}
          {loading && <p className="card-text">Thinking...</p>}
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <input className="input" style={{ flex: 1 }} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") sendMessage(); }} placeholder="Type a message..." />
          <button className="btn btn-primary" onClick={sendMessage} disabled={loading || !input.trim()}>Send</button>
        </div>
        <button className="btn btn-ghost" style={{ marginTop: "8px" }} onClick={() => { try { localStorage.removeItem(`prana-stress-session-${getSessionId()}`); } catch {} setPhase("checkin"); setCheckin({ bother: null, category: null, detail: "", intensity: 5, preference: null }); setStep(0); setMessages([]); }}>New check-in</button>
        <button className="btn btn-ghost" style={{ marginTop: "8px" }} onClick={() => { setMessages([]); setActiveId(null); setInput(""); }}>+ New Chat</button>
      </div>
    </section>
  );
}
