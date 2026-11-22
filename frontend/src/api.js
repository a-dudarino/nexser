const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export async function checkHealth() {
  const response = await fetch(`${API_URL}/api/health`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

// Prepared interface for future AI requests. The selected mode must be sent
// with every request so the backend can apply the correct behaviour.
export async function requestTutor({ message, mode = "study", context = null }) {
  const response = await fetch(`${API_URL}/api/tutor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, mode, context }),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}
