import { useEffect, useRef, useState } from "react";
import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { requestTutor } from "../api";

const CATEGORIES = ["Beginner", "Balance", "Strength", "Relaxation"];

const POSES = [
  { name: "Warrior Pose", category: "Strength", instruction: "Step back, bend front knee, arms raised." },
  { name: "Tree Pose", category: "Balance", instruction: "Stand on one leg, place the other foot on the inner thigh or calf." },
  { name: "Plank Pose", category: "Strength", instruction: "Hold a straight push-up position, core engaged." },
  { name: "Goddess Pose", category: "Strength", instruction: "Wide stance, toes out, sink hips, arms raised." },
];

export default function Yoga() {
  const [category, setCategory] = useState("Beginner");
  const [poseIndex, setPoseIndex] = useState(0);
  const [duration, setDuration] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [running, setRunning] = useState(false);
  const [feedback, setFeedback] = useState("Position yourself in frame.");
  const [confidence, setConfidence] = useState(0);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [landmarker, setLandmarker] = useState(null);
  const [landmarksCount, setLandmarksCount] = useState(0);

  function assessPose(poseName, lm) {
    if (!lm || lm.length < 25) return null;
    const ls = lm[11], rs = lm[12], lh = lm[23], rh = lm[24];
    const lw = lm[15], rw = lm[16];
    const lk = lm[25], rk = lm[26];
    const la = lm[27], ra = lm[28];
    const vis = (p) => (p?.visibility ?? 0);
    if (vis(ls) < 0.5 || vis(rs) < 0.5 || vis(lh) < 0.5 || vis(rh) < 0.5) return null;
    if (poseName === "Mountain Pose") {
      const shoulderDiff = Math.abs(ls.y - rs.y);
      if (shoulderDiff > 0.05) return "Try keeping your shoulders level.";
      return "Shoulders look level. Keep breathing steadily.";
    }
    if (poseName === "Tree Pose") {
      const ankleDiff = Math.abs(la.y - ra.y);
      if (ankleDiff < 0.15) return "Lift one foot onto the inner thigh or calf.";
      return "Balance looks okay. Keep your gaze steady.";
    }
    if (poseName === "Warrior II") {
      const stance = Math.abs(la.x - ra.x);
      if (stance < 0.25) return "Widen your stance slightly.";
      return "Stance width looks good. Keep arms parallel to the floor.";
    }
    return "Hold the pose gently. Move only within a comfortable range.";
  }
  const [modelLoading, setModelLoading] = useState(false);
  const [modelError, setModelError] = useState(null);
  const [aiMessages, setAiMessages] = useState([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const askAI = async () => {
    if (!aiInput.trim() || aiLoading) return;
    const ctx = `Yoga guide context: pose=${pose.name}; instruction=${pose.instruction}; confidence=${(confidence * 100).toFixed(0)}%; assessment=${feedback}; landmarks=${landmarksCount}.`;
    const userMsg = { role: "user", content: `${ctx}\nQuestion: ${aiInput.trim()}` };
    setAiMessages([...aiMessages, userMsg]);
    setAiInput("");
    setAiLoading(true);
    try {
      const result = await requestTutor({ message: userMsg.content, mode: "chat" });
      setAiMessages((prev) => [...prev, { role: "assistant", content: result.reply }]);
    } catch (e) {
      setAiMessages((prev) => [...prev, { role: "assistant", content: `Error: ${e.message}` }]);
    } finally {
      setAiLoading(false);
    }
  };
  const canvasRef = useRef(null);

  const startDetection = async () => {
    if (landmarker) return;
    setModelLoading(true);
    setModelError(null);
    try {
      const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm");
      const lm = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task" },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      setLandmarker(lm);
    } catch (e) {
      setModelError("Failed to load pose model.");
    } finally {
      setModelLoading(false);
    }
  };

  useEffect(() => {
    if (!cameraEnabled || !landmarker) return;
    let raf;
    const video = document.querySelector("#yoga-video");
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext("2d");
    const loop = () => {
      if (video.readyState >= 2) {
        const res = landmarker.detectForVideo(video, performance.now());
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const lm = res.landmarks?.[0];
        setLandmarksCount(lm ? lm.length : 0);
        if (lm) {
          ctx.fillStyle = "lime";
          lm.forEach((p) => {
            ctx.beginPath();
            ctx.arc(p.x * canvas.width, p.y * canvas.height, 3, 0, Math.PI * 2);
            ctx.fill();
          });
          const avgVis = lm.reduce((a, p) => a + (p.visibility ?? 0), 0) / lm.length;
          setConfidence(avgVis);
          const newFb = assessPose(pose.name, lm);
          if (newFb) setFeedback(newFb);
        } else {
          setConfidence(0);
          setFeedback("Cannot detect pose. Reposition the camera.");
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cameraEnabled, landmarker]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!cameraEnabled) return;
    let stream;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        const v = document.querySelector("#yoga-video");
        if (v) v.srcObject = stream;
      } catch (e) {
        setModelError("Camera unavailable or permission denied.");
      }
    })();
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [cameraEnabled]);

  const filteredPoses = POSES.filter((pose) => pose.category === category);
  const visiblePoses = filteredPoses.filter((pose) =>
    pose.name.toLowerCase().includes(search.toLowerCase())
  );
  const pose = filteredPoses[poseIndex] || filteredPoses[0] || POSES[0];

  useEffect(() => {
    setPoseIndex(0);
  }, [category]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          setRunning(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    const handleClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selectPose = (selectedPose) => {
    const index = filteredPoses.findIndex((item) => item.name === selectedPose.name);
    if (index >= 0) setPoseIndex(index);
    setDropdownOpen(false);
    setSearch("");
  };

  const nextPose = () => setPoseIndex((index) => (index + 1) % filteredPoses.length);
  const previousPose = () => setPoseIndex((index) => (index - 1 + filteredPoses.length) % filteredPoses.length);

  return (
    <section>
      <h1 className="page-title">Yoga</h1>
      <p className="page-subtitle">Beginner-friendly poses and guided practice.</p>

      <div className="card">
        <h2 className="card-title">Practice categories</h2>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {CATEGORIES.map((item) => (
            <button
              key={item}
              className={`btn ${category === item ? "btn-primary" : ""}`}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
          <h2 className="card-title" style={{ margin: 0 }}>{pose.name}</h2>
          <div ref={dropdownRef} style={{ position: "relative" }}>
            <button className="btn" onClick={() => setDropdownOpen((value) => !value)}>
              All Asanas
            </button>
            {dropdownOpen && (
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "calc(100% + 8px)",
                  width: "260px",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  padding: "8px",
                  zIndex: 10,
                }}
              >
                <input
                  className="input"
                  style={{ width: "100%", marginBottom: "8px" }}
                  placeholder="Search asanas"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <div style={{ maxHeight: "220px", overflowY: "auto" }}>
                  {visiblePoses.map((item) => (
                    <button
                      key={item.name}
                      className="btn btn-ghost"
                      style={{ width: "100%", textAlign: "left" }}
                      onClick={() => selectPose(item)}
                    >
                      {item.name}
                    </button>
                  ))}
                  {visiblePoses.length === 0 && <p className="card-text">No matching asanas.</p>}
                </div>
              </div>
            )}
          </div>
        </div>
        <p className="card-text">{pose.instruction}</p>
        <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
          <button className="btn" onClick={previousPose}>Previous</button>
          <button className="btn" onClick={nextPose}>Next</button>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Guided practice</h2>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "12px" }}>
          <label className="file-meta">Duration</label>
          <select className="select" value={duration} onChange={(event) => {
            const value = Number(event.target.value);
            setDuration(value);
            setSecondsLeft(value * 60);
          }}>
            <option value={5}>5 minutes</option>
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
          </select>
        </div>
        <div style={{ fontSize: "32px", fontWeight: 600, marginBottom: "12px" }}>
          {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button className="btn btn-primary" onClick={() => setRunning(true)} disabled={running}>Start</button>
          <button className="btn" onClick={() => setRunning(false)} disabled={!running}>Pause</button>
          <button className="btn btn-ghost" onClick={() => { setRunning(false); setSecondsLeft(duration * 60); }}>Reset</button>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Future pose recognition</h2>
        <p className="card-text">
          Google Teachable Machine pose recognition is not connected yet. Camera access remains off until you enable it.
        </p>
        <label className="status-row">
          <input
            type="checkbox"
            checked={cameraEnabled}
            onChange={(event) => setCameraEnabled(event.target.checked)}
          />
          <span>Enable camera for future pose recognition</span>
        </label>
        {cameraEnabled && (
          <div style={{ marginTop: "8px" }}>
            <video id="yoga-video" autoPlay playsInline muted style={{ width: "100%", maxWidth: "320px" }} />
            <canvas ref={canvasRef} width={320} height={240} style={{ position: "absolute", left: 0, top: 0 }} />
            <p className="card-text">Feedback: {feedback}</p>
            <p className="card-text">Confidence: {(confidence * 100).toFixed(0)}%</p>
            {modelLoading && <p className="card-text">Loading model...</p>}
            {modelError && <p className="card-text">{modelError}</p>}
            {!landmarker && !modelLoading && (
              <button className="btn btn-primary" onClick={startDetection}>Start pose detection</button>
            )}
            <p className="card-text" style={{ fontSize: "12px" }}>Pose detection runs locally; no images are uploaded. Automated correction is not provided; manual instructions remain primary.</p>
          </div>
        )}
      </div>
      <div className="card">
        <h2 className="card-title">AI Yoga Guide</h2>
        <p className="card-text">Ask about {pose.name} or any supported asana. Camera images are never sent.</p>
        <div style={{ minHeight: "120px", marginBottom: "12px" }}>
          {aiMessages.map((m, i) => (
            <div key={i} style={{ marginBottom: "8px" }}>
              <div className="file-meta">{m.role}</div>
              <div>{m.content}</div>
            </div>
          ))}
          {aiLoading && <p className="card-text">Thinking...</p>}
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <input className="input" style={{ flex: 1 }} value={aiInput} onChange={(e) => setAiInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") askAI(); }} placeholder="Ask about this pose..." />
          <button className="btn btn-ghost" onClick={() => setAiMessages([])}>+ New Chat</button>
        </div>
      </div>
    </section>
  );
}
