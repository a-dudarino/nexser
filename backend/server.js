import express from "express";
import cors from "cors";
import multer from "multer";
import mammoth from "mammoth";
import { generate, checkLlmHealth } from "./services/llm.js";
import { extractPdf } from "./services/pdf.js";
import { extractSyllabusStructure } from "./services/syllabusStructure.js";
import {
  registerDevice,
  heartbeat,
  getDeviceStatus,
  createCommand,
  getPendingCommands,
  acknowledgeCommand,
} from "./services/robot.js";

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

app.use(cors({ origin: FRONTEND_URL, credentials: false }));
app.use(express.json({ limit: "10kb" }));

// Temporary in-memory storage for Stage 1 only.
const store = {
  profile: { name: null, level: null, goals: [] },
  syllabus: null,
  syllabuses: [],
  subjects: [],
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

const SYSTEM_PROMPTS = {
  study:
    "You are NEXSER in Study Mode, a patient and effective study coach. Explain concepts at the student's level, break difficult topics into clear steps, and use hints and questions to encourage understanding. Generate practice questions when asked. Check answers and explain mistakes constructively. Never claim to know the student's syllabus or textbook unless that material is explicitly provided. If material is missing, say so and ask for it.",
  chat:
    "You are NEXSER in Chat Mode, a flexible learning assistant. Support natural conversation, explain ideas, answer questions, and brainstorm. Avoid forcing every conversation into a lesson structure. Maintain a natural, helpful tone.",
};

app.get("/api/llm/health", async (req, res) => {
  const result = await checkLlmHealth();
  res.status(result.ok ? 200 : 503).json(result);
});

app.post("/api/tutor", async (req, res) => {
  const details = validateTutor(req.body || {});
  if (details.length) return sendError(res, 400, "invalid_request", details);

  try {
    const reply = await generate({
      system: SYSTEM_PROMPTS[req.body.mode],
      messages: [{ role: "user", content: req.body.message }],
      temperature: req.body.mode === "study" ? 0.3 : 0.6,
      maxTokens: 700,
    });
    res.json({
      reply,
      mode: req.body.mode,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    if (error.message === "ollama_timeout") {
      return sendError(res, 504, "llm_timeout");
    }
    if (error.message === "ollama_malformed_response") {
      return sendError(res, 502, "llm_malformed_response");
    }
    return sendError(res, 503, "llm_unavailable");
  }
});

app.post("/api/syllabus/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return sendError(res, 400, "invalid_request", ["file is required"]);
  }

  const allowed = {
    "application/pdf": "pdf",
    "text/plain": "txt",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  };
  const kind = allowed[req.file.mimetype];
  if (!kind) {
    return sendError(res, 400, "invalid_request", ["unsupported file type"]);
  }

  try {
    let extracted;
    if (kind === "pdf") {
      extracted = await extractPdf(req.file.buffer);
    } else if (kind === "txt") {
      const text = req.file.buffer.toString("utf8");
      if (text.trim().length === 0) {
        return sendError(res, 422, "no_extractable_text", ["The text file is empty"]);
      }
      extracted = {
        pageCount: 1,
        charCount: text.length,
        text,
        pages: [{ pageNumber: 1, text }],
      };
    } else {
      const result = await mammoth.extractRawText({ buffer: req.file.buffer });
      const text = result.value || "";
      if (text.trim().length === 0) {
        return sendError(res, 422, "no_extractable_text", ["The DOCX file contains no extractable text"]);
      }
      extracted = {
        pageCount: 1,
        charCount: text.length,
        text,
        pages: [{ pageNumber: 1, text }],
      };
    }

    const syllabus = {
      syllabusId: `syllabus-${Date.now()}`,
      title: req.file.originalname,
      type: kind,
      pageCount: extracted.pageCount,
      charCount: extracted.charCount,
      topics: [],
      text: extracted.text,
      pages: extracted.pages,
      subjectId: req.body?.subjectId || null,
    };
    store.syllabuses.push(syllabus);
    store.syllabus = syllabus;

    if (syllabus.subjectId) {
      const subject = store.subjects.find((item) => item.id === syllabus.subjectId);
      if (subject && !subject.fileIds.includes(syllabus.syllabusId)) {
        subject.fileIds.push(syllabus.syllabusId);
      }
    }

    res.json({
      syllabusId: syllabus.syllabusId,
      title: syllabus.title,
      type: syllabus.type,
      pageCount: syllabus.pageCount,
      charCount: syllabus.charCount,
      topics: syllabus.topics,
      subjectId: syllabus.subjectId,
    });
  } catch (error) {
    if (error.message === "no_extractable_text") {
      return sendError(res, 422, "no_extractable_text", ["OCR is not supported yet; the file contains no extractable text"]);
    }
    if (error.message === "password_protected_pdf") {
      return sendError(res, 400, "password_protected_pdf");
    }
    return sendError(res, 400, "invalid_file");
  }
});

app.get("/api/subjects", (req, res) => {
  res.json({ subjects: store.subjects });
});

app.post("/api/subjects", (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name) return sendError(res, 400, "invalid_request", ["name is required"]);
  const subject = { id: `subject-${Date.now()}`, name, fileIds: [] };
  store.subjects.push(subject);
  res.status(201).json(subject);
});

app.put("/api/subjects/:id", (req, res) => {
  const subject = store.subjects.find((item) => item.id === req.params.id);
  if (!subject) return sendError(res, 404, "subject_not_found");
  const name = String(req.body?.name || "").trim();
  if (!name) return sendError(res, 400, "invalid_request", ["name is required"]);
  subject.name = name;
  res.json(subject);
});

app.delete("/api/subjects/:id", (req, res) => {
  const index = store.subjects.findIndex((item) => item.id === req.params.id);
  if (index === -1) return sendError(res, 404, "subject_not_found");
  store.subjects.splice(index, 1);
  res.status(204).send();
});

app.post("/api/subjects/:id/files", (req, res) => {
  const subject = store.subjects.find((item) => item.id === req.params.id);
  if (!subject) return sendError(res, 404, "subject_not_found");
  const syllabusId = req.body?.syllabusId;
  const syllabus = store.syllabuses.find((item) => item.id === syllabusId);
  if (!syllabus) return sendError(res, 404, "syllabus_not_found");
  if (!subject.fileIds.includes(syllabusId)) subject.fileIds.push(syllabusId);
  syllabus.subjectId = subject.id;
  res.json({ subject, syllabusId });
});

let syllabusExtractionInProgress = false;

app.post("/api/syllabus/extract", async (req, res) => {
  if (syllabusExtractionInProgress) {
    return sendError(res, 409, "extraction_in_progress");
  }
  if (!store.syllabus || !store.syllabus.text) {
    return sendError(res, 404, "syllabus_not_found");
  }

  syllabusExtractionInProgress = true;
  try {
    const structure = await extractSyllabusStructure({
      text: store.syllabus.text,
      pages: store.syllabus.pages,
    });
    store.syllabus.structure = structure;
    store.syllabus.reviewStatus = "pending_review";
    res.json({
      syllabusId: store.syllabus.syllabusId,
      title: store.syllabus.title,
      reviewStatus: store.syllabus.reviewStatus,
      structure,
    });
  } catch (error) {
    console.error("Syllabus extraction failed:", error?.message || error);
    if (error.message === "no_syllabus_text") {
      return sendError(res, 400, "no_syllabus_text");
    }
    if (error.message === "invalid_structure_json") {
      return sendError(res, 502, "invalid_structure_json");
    }
    if (error.message === "ollama_timeout") {
      return sendError(res, 504, "llm_timeout");
    }
    if (error.message === "ollama_malformed_response") {
      return sendError(res, 502, "llm_malformed_response");
    }
    return sendError(res, 503, "llm_unavailable");
  } finally {
    syllabusExtractionInProgress = false;
  }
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
  const syllabus = store.syllabus
    ? {
        syllabusId: store.syllabus.syllabusId,
        title: store.syllabus.title,
        type: store.syllabus.type,
        pageCount: store.syllabus.pageCount,
        charCount: store.syllabus.charCount,
        topics: store.syllabus.topics,
        structure: store.syllabus.structure || null,
        reviewStatus: store.syllabus.reviewStatus || null,
      }
    : null;
  res.json({
    profile: store.profile,
    syllabus,
    syllabuses: store.syllabuses.map((item) => ({
      syllabusId: item.syllabusId,
      title: item.title,
      type: item.type,
      pageCount: item.pageCount,
      charCount: item.charCount,
      subjectId: item.subjectId,
      reviewStatus: item.reviewStatus || null,
    })),
    subjects: store.subjects,
    materials: store.materials,
  });
});

app.use((err, req, res, next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return sendError(res, 413, "file_too_large");
  }
  return sendError(res, 500, "internal_error");
});

app.post("/api/robot/register", (req, res) => {
  try {
    const result = registerDevice(req.body?.deviceId);
    res.status(201).json(result);
  } catch (error) {
    return sendError(res, 400, error.message || "invalid_request");
  }
});

app.post("/api/robot/heartbeat", (req, res) => {
  const deviceId = req.body?.deviceId;
  const secret = req.headers["x-device-secret"];
  if (!heartbeat(deviceId, secret)) {
    return sendError(res, 401, "invalid_device_credentials");
  }
  res.json({ status: "ok", deviceId });
});

app.get("/api/robot/status/:deviceId", (req, res) => {
  const status = getDeviceStatus(req.params.deviceId);
  if (!status) return sendError(res, 404, "device_not_found");
  res.json(status);
});

app.post("/api/robot/command", (req, res) => {
  const deviceId = req.body?.deviceId;
  const command = req.body?.command;
  try {
    const result = createCommand(deviceId, command);
    res.status(201).json(result);
  } catch (error) {
    if (error.message === "device_not_found") return sendError(res, 404, "device_not_found");
    if (error.message === "invalid_command") return sendError(res, 400, "invalid_command");
    return sendError(res, 400, "invalid_request");
  }
});

app.get("/api/robot/commands", (req, res) => {
  const deviceId = req.query.deviceId;
  const secret = req.headers["x-device-secret"];
  const pending = getPendingCommands(deviceId, secret);
  if (pending === null) return sendError(res, 401, "invalid_device_credentials");
  res.json({ commands: pending });
});

app.post("/api/robot/commands/:id/ack", (req, res) => {
  const deviceId = req.body?.deviceId;
  const secret = req.headers["x-device-secret"];
  const ok = acknowledgeCommand(req.params.id, deviceId, secret);
  if (!ok) return sendError(res, 400, "command_ack_failed");
  res.json({ status: "acknowledged" });
});

app.listen(PORT, () => {
  console.log(`NEXSER backend running on http://localhost:${PORT}`);
  console.log(`CORS enabled for: ${FRONTEND_URL}`);
});
