const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export async function checkHealth() {
  const response = await fetch(`${API_URL}/api/health`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function requestTutor({ message, mode = "study", context = null, history = null }) {
  let personalisation = null;
  try { personalisation = JSON.parse(localStorage.getItem("prana-prefs") || "null"); } catch {}
  const response = await fetch(`${API_URL}/api/tutor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, mode, context, history, personalisation }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function uploadSyllabus(file, subjectId = null) {
  const formData = new FormData();
  formData.append("file", file);
  if (subjectId) formData.append("subjectId", subjectId);
  const response = await fetch(`${API_URL}/api/syllabus/upload`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function extractSyllabus() {
  const response = await fetch(`${API_URL}/api/syllabus/extract`, { method: "POST" });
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

export async function getSubjects() {
  const response = await fetch(`${API_URL}/api/subjects`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function createSubject(name) {
  const response = await fetch(`${API_URL}/api/subjects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function renameSubject(id, name) {
  const response = await fetch(`${API_URL}/api/subjects/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function deleteSubject(id) {
  const response = await fetch(`${API_URL}/api/subjects/${id}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

export async function assignFileToSubject(subjectId, syllabusId) {
  const response = await fetch(`${API_URL}/api/subjects/${subjectId}/files`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ syllabusId }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
