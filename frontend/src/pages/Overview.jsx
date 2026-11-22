import { useEffect, useState } from "react";
import { checkHealth } from "../api";
import EmptyState from "../components/EmptyState";

export default function Overview() {
  const [status, setStatus] = useState("checking");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    checkHealth()
      .then((res) => {
        if (mounted) {
          setStatus("connected");
          setData(res);
        }
      })
      .catch((err) => {
        if (mounted) {
          setStatus("disconnected");
          setError(err.message);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section>
      <h1 className="page-title">Overview</h1>
      <p className="page-subtitle">Backend connection and platform status.</p>

      <div className="card">
        <h2 className="card-title">Backend Connection</h2>
        <div className={`status-row ${status}`}>
          <div className={`status-dot ${status}`} />
          <span className="status-text">
            {status === "connected" && "Connected"}
            {status === "disconnected" && "Disconnected"}
            {status === "checking" && "Checking..."}
          </span>
        </div>

        {data && status === "connected" && (
          <div className="details">
            <div className="details-row">
              <span className="details-label">Service</span>
              <span>{data.service}</span>
            </div>
            <div className="details-row">
              <span className="details-label">Status</span>
              <span>{data.status}</span>
            </div>
            <div className="details-row">
              <span className="details-label">Time</span>
              <span>{new Date(data.timestamp).toLocaleString()}</span>
            </div>
          </div>
        )}

        {error && status === "disconnected" && <p className="error">{error}</p>}
      </div>

      <div className="card">
        <h2 className="card-title">Getting started</h2>
        <p className="card-text">
          NEXSER is in Stage 0. Use the navigation to explore upcoming sections.
          Functionality for syllabus, planning, tutoring and progress will be added in later stages.
        </p>
      </div>
    </section>
  );
}
