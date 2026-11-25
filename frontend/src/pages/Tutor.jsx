import { useEffect, useRef, useState } from "react";
import { requestTutor } from "../api";

const MODES = ["study", "chat"];

function loadConversations() {
  try {
    return JSON.parse(localStorage.getItem("nexser-tutor-conversations") || "[]");
  } catch {
    return [];
  }
}

function saveConversations(conversations) {
  try {
    localStorage.setItem("nexser-tutor-conversations", JSON.stringify(conversations));
  } catch {
    // Ignore storage errors.
  }
}

export default function Tutor() {
  const [mode, setMode] = useState("study");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState(loadConversations);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [showHistory, setShowHistory] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMessage = { role: "user", content: input.trim(), timestamp: new Date().toISOString() };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const result = await requestTutor({ message: userMessage.content, mode });
      const assistantMessage = {
        role: "assistant",
        content: result.reply,
        timestamp: result.timestamp || new Date().toISOString(),
      };
      const updated = [...nextMessages, assistantMessage];
      setMessages(updated);
      persistConversation(updated, mode);
    } catch (error) {
      setMessages([...nextMessages, { role: "assistant", content: `Error: ${error.message}`, timestamp: new Date().toISOString() }]);
    } finally {
      setLoading(false);
    }
  };

  const persistConversation = (updatedMessages, currentMode) => {
    const id = activeConversationId || `conversation-${Date.now()}`;
    const title = updatedMessages.find((message) => message.role === "user")?.content.slice(0, 48) || "New conversation";
    const record = {
      id,
      title,
      mode: currentMode,
      messages: updatedMessages,
      updatedAt: new Date().toISOString(),
    };
    const existing = conversations.filter((conversation) => conversation.id !== id);
    const next = [record, ...existing];
    setConversations(next);
    setActiveConversationId(id);
    saveConversations(next);
  };

  const startNewConversation = () => {
    setMessages([]);
    setActiveConversationId(null);
    setShowHistory(false);
  };

  const openConversation = (conversation) => {
    setMessages(conversation.messages || []);
    setMode(conversation.mode || "study");
    setActiveConversationId(conversation.id);
    setShowHistory(false);
  };

  const deleteConversation = (id) => {
    const next = conversations.filter((conversation) => conversation.id !== id);
    setConversations(next);
    saveConversations(next);
    if (activeConversationId === id) {
      setMessages([]);
      setActiveConversationId(null);
    }
  };

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <div>
          <h1 className="page-title">AI Tutor</h1>
          <p className="page-subtitle">Study and Chat modes with saved conversations.</p>
        </div>
        <button className="btn" onClick={() => setShowHistory((value) => !value)}>
          Previous Chats
        </button>
      </div>

      <div className="card" style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          {MODES.map((item) => (
            <button
              key={item}
              className={`btn ${mode === item ? "btn-primary" : ""}`}
              onClick={() => setMode(item)}
            >
              {item === "study" ? "Study Mode" : "Chat Mode"}
            </button>
          ))}
          <button className="btn btn-ghost" onClick={startNewConversation}>
            New Chat
          </button>
        </div>
      </div>

      {showHistory && (
        <div className="card">
          <h2 className="card-title">Previous Chats</h2>
          {conversations.length === 0 && <p className="card-text">No saved conversations.</p>}
          {conversations.map((conversation) => (
            <div key={conversation.id} className="file-row">
              <div>
                <div>{conversation.title}</div>
                <div className="file-meta">
                  {conversation.mode} · {new Date(conversation.updatedAt).toLocaleString()}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button className="btn btn-ghost" onClick={() => openConversation(conversation)}>
                  Open
                </button>
                <button className="btn btn-ghost" onClick={() => deleteConversation(conversation.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div style={{ minHeight: "240px", marginBottom: "12px" }}>
          {messages.length === 0 && <p className="card-text">Start a conversation.</p>}
          {messages.map((message, index) => (
            <div key={index} style={{ marginBottom: "12px" }}>
              <div className="file-meta">{message.role}</div>
              <div>{message.content}</div>
            </div>
          ))}
          {loading && <p className="card-text">Thinking...</p>}
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            className="input"
            style={{ flex: 1 }}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") sendMessage();
            }}
            placeholder="Type a message..."
          />
          <button className="btn btn-primary" onClick={sendMessage} disabled={loading || !input.trim()}>
            Send
          </button>
        </div>
      </div>
    </section>
  );
}
