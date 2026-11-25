import { useEffect, useRef, useState } from "react";

const CATEGORIES = ["Beginner", "Balance", "Strength", "Relaxation"];

const POSES = [
  { name: "Mountain Pose", category: "Beginner", instruction: "Stand tall, feet grounded, shoulders relaxed." },
  { name: "Child's Pose", category: "Beginner", instruction: "Kneel, fold forward, arms extended or resting." },
  { name: "Cat-Cow", category: "Beginner", instruction: "On hands and knees, arch and round the spine slowly." },
  { name: "Downward Dog", category: "Beginner", instruction: "Hands and feet on the floor, hips raised, spine long." },
  { name: "Tree Pose", category: "Balance", instruction: "Stand on one leg, place the other foot on the inner thigh or calf." },
  { name: "Warrior III", category: "Balance", instruction: "Balance on one leg, torso and lifted leg parallel to the floor." },
  { name: "Eagle Pose", category: "Balance", instruction: "Wrap one leg and arm around the other, sit back slightly." },
  { name: "Warrior I", category: "Strength", instruction: "Step back, bend front knee, arms raised." },
  { name: "Chair Pose", category: "Strength", instruction: "Sit back as if into a chair, arms overhead." },
  { name: "Plank Pose", category: "Strength", instruction: "Hold a straight push-up position, core engaged." },
  { name: "Seated Forward Bend", category: "Relaxation", instruction: "Sit with legs extended, fold forward gently." },
  { name: "Legs Up the Wall", category: "Relaxation", instruction: "Lie on your back with legs resting against a wall." },
  { name: "Corpse Pose", category: "Relaxation", instruction: "Lie flat, relax the body, breathe naturally." },
];

export default function Yoga() {
  const [category, setCategory] = useState("Beginner");
  const [poseIndex, setPoseIndex] = useState(0);
  const [duration, setDuration] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [running, setRunning] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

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
          <p className="card-text" style={{ marginTop: "8px" }}>
            Camera permission requested. No pose prediction is performed yet.
          </p>
        )}
      </div>
    </section>
  );
}
