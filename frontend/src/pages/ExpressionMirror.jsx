import { useEffect, useRef, useState } from "react";
import { EXPRESSION_MIRROR_CONFIG as config } from "../modules/expressionMirror/config";
import { getCooldownState } from "../modules/expressionMirror/checkinCooldown";
import { createExpressionEngine } from "../modules/expressionMirror/engine";

export default function ExpressionMirror() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [enabled, setEnabled] = useState(config.enabledByDefault);
  const [cameraStatus, setCameraStatus] = useState(config.statusLabels.disabled);
  const [cameraError, setCameraError] = useState(null);
  const [recognitionResult, setRecognitionResult] = useState(null);
  const [cooldown, setCooldown] = useState(() => getCooldownState(config));
  const engineRef = useRef(createExpressionEngine(config));

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStatus(config.statusLabels.stopped);
  };

  useEffect(() => {
    setCooldown(getCooldownState(config));
  }, []);

  useEffect(() => {
    if (cooldown.active) {
      setEnabled(false);
    }
  }, [cooldown.active]);

  useEffect(() => {
    if (!enabled) {
      stopCamera();
      setCameraStatus(config.statusLabels.disabled);
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setCameraStatus(config.statusLabels.cameraStarting);

    navigator.mediaDevices
      .getUserMedia(config.cameraConstraints)
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraStatus(config.statusLabels.cameraReady);
      })
      .catch((error) => {
        if (cancelled) return;
        setCameraError(error.message || "Camera permission denied");
        setCameraStatus(config.statusLabels.disabled);
        setEnabled(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || cameraStatus !== config.statusLabels.cameraReady) return;
    const interval = setInterval(async () => {
      const result = await engineRef.current.analyzeFrame();
      setRecognitionResult(result);
    }, 2000);
    return () => clearInterval(interval);
  }, [enabled, cameraStatus]);

  const recognitionStatus = config.recognitionConfigured
    ? "Recognition configured"
    : config.statusLabels.recognitionUnavailable;

  return (
    <section>
      <h1 className="page-title">Expression Mirror</h1>
      <p className="page-subtitle">Optional facial-expression awareness.</p>

      <div className="card">
        <h2 className="card-title">Opt-in</h2>
        <p className="card-text">
          Expression Mirror is off by default. Enable it only if you want camera-based expression awareness.
        </p>
        <label className="status-row">
          <input
            type="checkbox"
            checked={enabled}
            disabled={cooldown.active}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          <span>Enable Expression Mirror</span>
        </label>
        {cooldown.active && (
          <p className="card-text">
            A check-in was completed at {new Date(cooldown.lastCheckIn).toLocaleString()}. Next voluntary
            check-in is available at {new Date(cooldown.nextAvailableAt).toLocaleString()}.
          </p>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Camera</h2>
        <p className="card-text">
          The camera starts only after you enable the feature. No footage is saved or sent automatically.
        </p>
        <div className="status-row">
          <div className={`status-dot ${cameraStatus === config.statusLabels.cameraReady ? "connected" : "checking"}`} />
          <span className="status-text">{cameraStatus}</span>
        </div>
        {cameraError && <p className="error">{cameraError}</p>}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{ width: "100%", maxWidth: "480px", borderRadius: "8px", border: "1px solid var(--border)" }}
        />
        <div style={{ marginTop: "12px" }}>
          <button className="theme-toggle" onClick={stopCamera} disabled={!enabled}>
            Stop Camera
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Recognition status</h2>
        <div className="status-row">
          <div className="status-dot checking" />
          <span className="status-text">{recognitionStatus}</span>
        </div>
        {recognitionResult && (
          <div className="details">
            <div className="details-row">
              <span className="details-label">Predicted expression</span>
              <span>{recognitionResult.expression || "None"}</span>
            </div>
            <div className="details-row">
              <span className="details-label">Confidence</span>
              <span>{recognitionResult.confidence == null ? "Not available" : recognitionResult.confidence}</span>
            </div>
            <div className="details-row">
              <span className="details-label">Timestamp</span>
              <span>{recognitionResult.timestamp}</span>
            </div>
          </div>
        )}
        <p className="card-text">
          Expression Mirror estimates visible facial expressions. It does not determine your true emotional state.
          Recognition is not configured yet, so no expression data is produced.
        </p>
      </div>
    </section>
  );
}
