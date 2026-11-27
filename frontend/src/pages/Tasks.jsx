import { useState } from "react";

const PRIORITIES = ["low", "medium", "high"];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function Tasks({ storageKey = "prana-tasks" }) {
  const [tasks, setTasks] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || "[]"); } catch { return []; }
  });
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [due, setDue] = useState("");
  const [editing, setEditing] = useState(null);
  const [view, setView] = useState("all");

  const persist = (next) => {
    setTasks(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
  };

  const addTask = () => {
    if (!title.trim()) return;
    persist([...tasks, { id: Date.now(), title: title.trim(), priority, due, done: false, subtasks: [] }]);
    setTitle(""); setDue(""); setPriority("medium");
  };

  const toggle = (id) => persist(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id) => persist(tasks.filter((t) => t.id !== id));
  const saveEdit = (id, newTitle) => {
    persist(tasks.map((t) => (t.id === id ? { ...t, title: newTitle } : t)));
    setEditing(null);
  };
  const addSubtask = (id, text) => {
    if (!text.trim()) return;
    persist(tasks.map((t) => (t.id === id ? { ...t, subtasks: [...(t.subtasks || []), { id: Date.now(), text: text.trim(), done: false }] } : t)));
  };
  const toggleSub = (taskId, subId) => {
    persist(tasks.map((t) => (t.id === taskId ? { ...t, subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) } : t)));
  };

  const filtered = tasks.filter((t) => {
    if (view === "today") return t.due === todayStr();
    if (view === "upcoming") return t.due && t.due > todayStr();
    return true;
  });

  return (
    <section>
      <h1 className="page-title">Tasks</h1>
      <p className="page-subtitle">Organise your responsibilities.</p>
      <div className="card">
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <input className="input" style={{ flex: 1 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New task" />
          <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <button className="btn btn-primary" onClick={addTask}>Add</button>
        </div>
      </div>
      <div className="card">
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          {["all", "today", "upcoming"].map((v) => (
            <button key={v} className={`btn ${view === v ? "btn-primary" : ""}`} onClick={() => setView(v)}>{v}</button>
          ))}
        </div>
        {filtered.length === 0 && <p className="card-text">No tasks.</p>}
        {filtered.map((t) => (
          <div key={t.id} className="file-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", justifyContent: "space-between" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
                {editing === t.id ? (
                  <input className="input" defaultValue={t.title} onBlur={(e) => saveEdit(t.id, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEdit(t.id, e.target.value); }} autoFocus />
                ) : (
                  <span style={{ textDecoration: t.done ? "line-through" : "none" }}>{t.title}</span>
                )}
                <span className="file-meta">({t.priority}{t.due ? ` · ${t.due}` : ""})</span>
              </label>
              <div style={{ display: "flex", gap: "8px" }}>
                <button className="btn btn-ghost" onClick={() => setEditing(t.id)}>Edit</button>
                <button className="btn btn-ghost" onClick={() => remove(t.id)}>Delete</button>
              </div>
            </div>
            <div style={{ marginLeft: "24px", marginTop: "8px" }}>
              {(t.subtasks || []).map((s) => (
                <label key={s.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <input type="checkbox" checked={s.done} onChange={() => toggleSub(t.id, s.id)} />
                  <span style={{ textDecoration: s.done ? "line-through" : "none" }}>{s.text}</span>
                </label>
              ))}
              <input className="input" placeholder="Add subtask" onKeyDown={(e) => { if (e.key === "Enter") { addSubtask(t.id, e.target.value); e.target.value = ""; } }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
