import express from "express";
import cors from "cors";
import multer from "multer";

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

app.use(cors({ origin: FRONTEND_URL, credentials: false }));
app.use(express.json());

// Temporary in-memory storage for Stage 1 only.
const store = {
  profile: { name: null, level: null, goals: [] },
  syllabus: null,
  materials: [],
};

function sendError(res, status, error, details = undefined) {
  const body = { error };
  if (details) body.details = details;
  return res.status(status).json(body);
}

function validateTutor(body) {
  const details = [];
  if (typeof body?.message !== "string" || body.message.trim().length === 0) {
    details.push("message must be a non-empty string");
  } else if (body.message.length > 4000) {
    details.push("message must be 4000 characters or fewer");
  }
  if (body?.mode !== "study" && body?.mode !== "chat") {
    details.push('mode must be "study" or "chat"');
  }
  if (body?.context != null && typeof body.context !== "object") {
    details.push("context must be an object or null");
  }
  return details;
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "nexser-backend",
    timestamp: new Date().toISOString(),
  });
});

app.post("/api/tutor", (req, res) => {
  const details = validateTutor(req.body || {});
  if (details.length) return sendError(res, 400, "invalid_request", details);

  res.json({
    reply: "Tutor responses are not implemented yet. This is a Stage 1 placeholder.",
    mode: req.body.mode,
    timestamp: new Date().toISOString(),
  });
});

app.post("/api/syllabus/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return sendError(res, 400, "invalid_request", ["file is required"]);
  }
  const allowed = ["application/pdf", "text/plain", "text/markdown"];
  if (!allowed.includes(req.file.mimetype)) {
    return sendError(res, 400, "invalid_request", ["unsupported file type"]);
  }

  const syllabus = {
    syllabusId: `syllabus-${Date.now()}`,
    title: req.file.originalname,
    topics: [],
  };
  store.syllabus = syllabus;
  res.json(syllabus);
});

app.get("/api/profile", (req, res) => {
  res.json({ profile: store.profile });
});

app.put("/api/profile", (req, res) => {
  const body = req.body || {};
  const details = [];
  if (body.name != null && typeof body.name !== "string") details.push("name must be a string");
  if (body.level != null && typeof body.level !== "string") details.push("level must be a string");
  if (body.goals != null && !Array.isArray(body.goals)) details.push("goals must be an array");
  if (details.length) return sendError(res, 400, "invalid_request", details);

  store.profile = {
    name: body.name ?? store.profile.name,
    level: body.level ?? store.profile.level,
    goals: body.goals ?? store.profile.goals,
  };
  res.json({ profile: store.profile });
});

app.get("/api/context", (req, res) => {
  res.json({
    profile: store.profile,
    syllabus: store.syllabus,
    materials: store.materials,
  });
});

app.use((err, req, res, next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return sendError(res, 413, "file_too_large");
  }
  return sendError(res, 500, "internal_error");
});

app.listen(PORT, () => {
  console.log(`NEXSER backend running on http://localhost:${PORT}`);
  console.log(`CORS enabled for: ${FRONTEND_URL}`);
});
