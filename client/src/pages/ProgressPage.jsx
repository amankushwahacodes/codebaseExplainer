// src/pages/ProgressPage.jsx
import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/repos";

const STAGES = [
  { pct: 10, label: "Cloning repository" },
  { pct: 30, label: "Static analysis" },
  { pct: 60, label: "Analyzing hub files" },
  { pct: 80, label: "Analyzing clusters" },
  { pct: 90, label: "Generating architecture" },
  { pct: 100, label: "Completed" },
];

export default function ProgressPage({ jobId, onComplete }) {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("Waiting to start...");
  const [error, setError] = useState("");

 useEffect(() => {
   if (!jobId) return; // 👈 don't poll if no jobId (cache hit)

   const interval = setInterval(async () => {
     try {
       const res = await axios.get(`${API}/status/${jobId}`);
       const { status, progress, stage, result } = res.data;

       setProgress(progress || 0);
       setStage(stage || "Processing...");

       if (status === "completed") {
         clearInterval(interval);
         setTimeout(() => onComplete(result), 500);
       }
       if (status === "failed") {
         clearInterval(interval);
         setError("Analysis failed. Please try again.");
       }
     } catch {
       clearInterval(interval);
       setError("Analysis failed. Please try again."); // 👈 consistent message
     }
   }, 2000);

   return () => clearInterval(interval);
 }, [jobId]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0d1117",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",   
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        padding: "40px 20px",
      }}
    >
      <div style={{ width: "100%", maxWidth: "440px" }}>
        {/* Header */}
        <div style={{ marginBottom: "32px" }}>
          <div
            style={{
              color: "#e6edf3",
              fontSize: "18px",
              fontWeight: "500",
              marginBottom: "6px",
            }}
          >
            Analyzing repository
          </div>
          <div style={{ color: "#8b949e", fontSize: "13px" }}>{stage}</div>
        </div>

        {/* Progress bar */}
        <div
          style={{
            background: "#21262d",
            borderRadius: "4px",
            height: "4px",
            marginBottom: "8px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              background: "#238636",
              borderRadius: "4px",
              width: `${progress}%`,
              transition: "width 0.7s ease",
            }}
          />
        </div>
        <div
          style={{
            color: "#8b949e",
            fontSize: "12px",
            textAlign: "right",
            marginBottom: "32px",
          }}
        >
          {progress}%
        </div>

        {/* Stage checklist */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {STAGES.map((s) => {
            const done = progress >= s.pct;
            return (
              <div
                key={s.label}
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <div
                  style={{
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    flexShrink: 0,
                    background: done ? "#238636" : "#21262d",
                    border: `0.5px solid ${done ? "#2ea043" : "#30363d"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {done && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path
                        d="M2 5l2 2 4-4"
                        stroke="#fff"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </div>
                <span
                  style={{
                    fontSize: "13px",
                    color: done ? "#e6edf3" : "#484f58",
                  }}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>

        {error && (
          <div
            style={{
              marginTop: "24px",
              background: "#1c1317",
              border: "0.5px solid #6e2b2b",
              borderRadius: "6px",
              padding: "10px 14px",
              color: "#f85149",
              fontSize: "13px",
            }}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
