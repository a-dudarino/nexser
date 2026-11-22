export default function WorkspaceSwitcher({ mode, onChange }) {
  return (
    <div className="workspace-switcher" role="tablist" aria-label="Workspace mode">
      <button
        className={`workspace-tab ${mode === "study" ? "active" : ""}`}
        onClick={() => onChange("study")}
        role="tab"
        aria-selected={mode === "study"}
      >
        Study
      </button>
      <button
        className={`workspace-tab ${mode === "chat" ? "active" : ""}`}
        onClick={() => onChange("chat")}
        role="tab"
        aria-selected={mode === "chat"}
      >
        Chat
      </button>
    </div>
  );
}
