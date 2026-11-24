const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export async function checkHealth() {
  const response = await fetch(`${API_URL}/api/health`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function requestTutor({ message, mode = "study", context = null }) {
  const response = await fetch(`${API_URL}/api/tutor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, mode, context }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function uploadSyllabus(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_URL}/api/syllabus/upload`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function getProfile() {
  const response = await fetch(`${API_URL}/api/profile`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function updateProfile(profile) {
  const response = await fetch(`${API_URL}/api/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function getContext() {
  const response = await fetch(`${API_URL}/api/context`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
