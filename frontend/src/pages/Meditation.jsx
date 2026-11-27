import { useEffect, useRef, useState } from "react";
import VinylPlayer from "../components/VinylPlayer";

const SESSIONS = [
  { id: "breath", title: "Breathing meditation", minutes: 3, instruction: "Follow the inhale/exhale circle." },
  { id: "mindfulness", title: "Mindfulness", minutes: 5, instruction: "Notice thoughts without judgment." },
  { id: "body", title: "Body awareness", minutes: 8, instruction: "Scan from head to toe." },
  { id: "relax", title: "Short relaxation", minutes: 3, instruction: "Let go of tension." },
  { id: "quiet", title: "Guided quiet time", minutes: 10, instruction: "Sit in silence." },
];

const INHALE_SECONDS = 4;
const EXHALE_SECONDS = 4;

export default function Meditation() {
  const [selected, setSelected] = useState(SESSIONS[0]);
  const [secondsLeft, setSecondsLeft] = useState(SESSIONS[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [phase, setPhase] = useState("inhale");
  const [phaseSeconds, setPhaseSeconds] = useState(INHALE_SECONDS);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [audioError, setAudioError] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          setRunning(false);
          setCompleted(true);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setPhaseSeconds((value) => {
        if (value <= 1) {
          setPhase((current) => (current === "inhale" ? "exhale" : "inhale"));
          return currentPhaseDuration(phase === "inhale" ? "exhale" : "inhale");
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, phase]);

  const currentPhaseDuration = (nextPhase) => (nextPhase === "inhale" ? INHALE_SECONDS : EXHALE_SECONDS);

  useEffect(() => {
    if (!running) {
      setPhase("inhale");
      setPhaseSeconds(INHALE_SECONDS);
    }
  }, [running]);

  const reset = () => {
    setRunning(false);
    setCompleted(false);
    setPhase("inhale");
    setPhaseSeconds(INHALE_SECONDS);
    setSecondsLeft(selected.minutes * 60);
  };

  const selectSession = (session) => {
    setSelected(session);
    setRunning(false);
    setCompleted(false);
    setPhase("inhale");
    setPhaseSeconds(INHALE_SECONDS);
    setSecondsLeft(session.minutes * 60);
  };

  const formatTime = (value) => {
    const minutes = Math.floor(value / 60);
    const seconds = value % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  };

  const circleScale = phase === "inhale" ? 1.25 : 1;

  return (
    <section>
      <h1 className="page-title">Meditation</h1>
      <p className="page-subtitle">Guided sessions, breathing and calm audio.</p>

      <div className="card">
        <h2 className="card-title">Sessions</h2>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {SESSIONS.map((session) => (
            <button
              key={session.id}
              className={`btn ${selected.id === session.id ? "btn-primary" : ""}`}
              onClick={() => selectSession(session)}
            >
              {session.title} · {session.minutes}m
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Breathing guide</h2>
        <div style={{ display: "flex", justifyContent: "center", margin: "24px 0" }}>
          <div
            style={{
              width: "160px",
              height: "160px",
              borderRadius: "50%",
              border: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: running ? `scale(${circleScale})` : "scale(1)",
              transition: "transform 4s ease-in-out",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "18px", fontWeight: 600 }}>
                {phase === "inhale" ? "Breathe In" : "Breathe Out"}
              </div>
              <div className="file-meta">{running ? phaseSeconds : INHALE_SECONDS}</div>
            </div>
          </div>
        </div>
        <div style={{ textAlign: "center", fontSize: "32px", fontWeight: 600 }}>
          {formatTime(secondsLeft)}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "16px" }}>
          <button className="btn btn-primary" onClick={() => setRunning(true)} disabled={running || completed}>
            Start
          </button>
          <button className="btn" onClick={() => setRunning(false)} disabled={!running}>
            Pause
          </button>
          <button className="btn btn-ghost" onClick={reset}>
            Reset
          </button>
        </div>
        {completed && <p className="card-text" style={{ textAlign: "center", marginTop: "12px" }}>Session complete.</p>}
      </div>

      <div className="card">
        <h2 className="card-title">Ambient audio</h2>
        <p className="card-text">Royalty-free track: Deep Relaxing Meditation Music by Alexander Blu (CC BY 4.0).</p>
        <audio
          ref={audioRef}
          src="/audio/deep-relaxing-meditation-music.mp3"
          loop
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setAudioError("Audio failed to load.")}
        />
        {audioError && <p className="card-text">{audioError}</p>}
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!audioRef.current) return;
              if (playing) audioRef.current.pause();
              else audioRef.current.play().catch(() => setAudioError("Playback failed."));
            }}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <label className="file-meta">
            Volume
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(event) => {
                const value = Number(event.target.value);
                setVolume(value);
                if (audioRef.current) audioRef.current.volume = value;
              }}
              style={{ marginLeft: "8px" }}
            />
          </label>
        </div>
      </div>
      <VinylPlayer />
    </section>
  );
}
