import { useEffect, useRef, useState } from "react";

const TRACKS = [
  { id: "rain", name: "Rainfall", src: "/audio/ambient/rainfall.wav", available: true },
  { id: "ocean", name: "Ocean waves", src: "/audio/ambient/ocean-waves.wav", available: true },
  { id: "forest", name: "Forest ambience", src: "/audio/ambient/forest.wav", available: true },
  { id: "stream", name: "Flowing stream", src: "/audio/ambient/stream.wav", available: true },
  { id: "wind", name: "Wind", src: "/audio/ambient/wind.wav", available: true },
  { id: "instrumental", name: "Soft instrumental ambience", src: "/audio/ambient/soft-instrumental.wav", available: true },
  { id: "generated-wind", name: "Generated Wind", src: null, generated: true, available: true },
];

export default function VinylPlayer() {
  const audioRef = useRef(null);
  const ctxRef = useRef(null);
  const nodesRef = useRef(null);
  const [track, setTrack] = useState(TRACKS[0]);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
    if (nodesRef.current) nodesRef.current.gain.gain.value = volume;
  }, [volume]);

  useEffect(() => {
    setError(null);
    setPlaying(false);
    if (audioRef.current) { audioRef.current.pause(); }
    if (nodesRef.current) { try { nodesRef.current.source.stop(); } catch {} nodesRef.current = null; }
  }, [track]);

  const startGenerated = async () => {
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = ctxRef.current;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.3;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 400;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    nodesRef.current = { source, gain };
    setPlaying(true);
  };

  const stopGenerated = () => {
    if (nodesRef.current) { try { nodesRef.current.source.stop(); } catch {} nodesRef.current = null; }
    setPlaying(false);
  };

  const toggle = async () => {
    setError(null);
    if (track.generated) {
      if (playing) stopGenerated(); else await startGenerated();
      return;
    }
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setPlaying(true);
      } catch (e) {
        setError(`Playback failed: ${e.message || "audio unavailable"}.`);
        setPlaying(false);
      }
    }
  };

  return (
    <div className="card" style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ width: "96px", height: "96px", borderRadius: "50%", background: "radial-gradient(circle at 30% 30%, #333, #000)", border: "4px solid #111", position: "relative", animation: playing ? "spin 3s linear infinite" : "none" }}>
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: "24px", height: "24px", borderRadius: "50%", background: "#c9a227" }} />
      </div>
      <div style={{ flex: 1, minWidth: "200px" }}>
        <div className="file-meta">Now playing</div>
        <div style={{ fontWeight: 600 }}>{track.name}</div>
        {!track.available && !track.generated && <p className="card-text">Audio unavailable</p>}
        {error && <p className="card-text">{error}</p>}
        <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={toggle} disabled={!track.available && !track.generated}>{playing ? "Pause" : "Play"}</button>
          <select className="select" value={track.id} onChange={(e) => setTrack(TRACKS.find((t) => t.id === e.target.value))}>
            {TRACKS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <label className="file-meta">
            Volume
            <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} style={{ marginLeft: "8px" }} />
          </label>
        </div>
      </div>
      {!track.generated && track.available && <audio ref={audioRef} src={track.src} loop onError={() => setError("Audio failed to load.")} />}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
