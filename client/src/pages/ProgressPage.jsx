// src/pages/ProgressPage.jsx
import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/repos";

export default function ProgressPage({ jobId, onComplete }) {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("Starting...");
  const [error, setError] = useState("");

  useEffect(() => {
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
      } catch (err) {
        clearInterval(interval);
        setError("Lost connection to server.");
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [jobId]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        {/* Animated icon */}
        <div className="text-6xl mb-8 animate-pulse">🔍</div>

        <h2 className="text-2xl font-bold mb-2">Analyzing Repository</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm">{stage}</p>

        {/* Progress bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3 mb-4">
          <div
            className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400">
          {progress}% complete
        </p>

        {/* Stages */}
        <div className="mt-10 text-left space-y-3">
          {[
            { pct: 10, label: "Cloning repository" },
            { pct: 30, label: "Static analysis" },
            { pct: 60, label: "Analyzing hub files" },
            { pct: 80, label: "Analyzing clusters" },
            { pct: 90, label: "Generating architecture" },
            { pct: 100, label: "Completed" },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs
                ${
                  progress >= s.pct
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 dark:bg-gray-800 text-gray-400"
                }`}
              >
                {progress >= s.pct ? "✓" : ""}
              </div>
              <span
                className={`text-sm ${progress >= s.pct ? "text-gray-900 dark:text-gray-100" : "text-gray-400"}`}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {error && <p className="mt-6 text-red-500 text-sm">{error}</p>}
      </div>
    </div>
  );
}
