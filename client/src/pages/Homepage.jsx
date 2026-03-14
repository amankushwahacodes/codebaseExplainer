// src/pages/HomePage.jsx
import { useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/repos";

export default function HomePage({ onAnalyze }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

 const handleSubmit = async () => {
   if (!url.trim()) return;
   if (!url.startsWith("https://github.com/")) {
     setError("Please enter a valid GitHub URL");
     return;
   }
   setError("");
   setLoading(true);
   try {
     const res = await axios.post(`${API}/analyze`, { repoUrl: url });

     if (res.data.cached) {
       onAnalyze({
         cached: true,
         result: res.data.result,
         repoId: res.data.result._id,
       });
     } else {
       onAnalyze({ jobId: res.data.jobId, repoId: res.data.repoId });
     }
   } catch (err) {
     setError(err.response?.data?.message || "Something went wrong");
   } finally {
     setLoading(false);
   }
 };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0d1117",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      {/* Logo */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          marginBottom: "12px",
        }}
      >
        <div
          style={{
            width: "28px",
            height: "28px",
            background: "#388bfd",
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 12 12" fill="white">
            <path d="M2 2h3v3H2zm5 0h3v3H7zm-5 5h3v3H2zm5 0h3v3H7z" />
          </svg>
        </div>
        <span style={{ color: "#e6edf3", fontSize: "22px", fontWeight: "500" }}>
          RepoMind
        </span>
      </div>

      <p style={{ color: "#8b949e", fontSize: "14px", marginBottom: "40px" }}>
        Understand any GitHub repository instantly
      </p>

      {/* Input */}
      <div style={{ width: "100%", maxWidth: "580px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="https://github.com/owner/repo"
            style={{
              flex: 1,
              background: "#161b22",
              border: "0.5px solid #30363d",
              color: "#e6edf3",
              fontSize: "13px",
              padding: "10px 14px",
              borderRadius: "6px",
              fontFamily:
                "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
              outline: "none",
            }}
          />
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              background: loading ? "#1a3329" : "#238636",
              border: "0.5px solid #2ea043",
              color: "#fff",
              fontSize: "13px",
              padding: "10px 20px",
              borderRadius: "6px",
              cursor: loading ? "not-allowed" : "pointer",
              whiteSpace: "nowrap",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Starting..." : "Analyze →"}
          </button>
        </div>

        {error && (
          <p style={{ color: "#f85149", fontSize: "12px", marginTop: "8px" }}>
            {error}
          </p>
        )}

        {/* Example repos */}
        <div
          style={{
            marginTop: "12px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <span style={{ color: "#8b949e", fontSize: "12px" }}>Try:</span>
          {[
            "https://github.com/expressjs/express",
            "https://github.com/amankushwahacodes/Travel-list",
          ].map((repo) => (
            <button
              key={repo}
              onClick={() => setUrl(repo)}
              style={{
                background: "none",
                border: "none",
                color: "#58a6ff",
                fontSize: "12px",
                cursor: "pointer",
                padding: 0,
              }}
            >
              {repo.split("/").pop()}
            </button>
          ))}
        </div>
      </div>

      {/* Feature cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "10px",
          maxWidth: "580px",
          width: "100%",
          marginTop: "48px",
        }}
      >
        {[
          { label: "Analysis", val: "Dependency graph + hub detection" },
          { label: "AI calls", val: "3 total — fast & cheap" },
          { label: "Chat", val: "Ask anything about the code" },
        ].map((f) => (
          <div
            key={f.label}
            style={{
              background: "#161b22",
              border: "0.5px solid #30363d",
              borderRadius: "8px",
              padding: "14px 16px",
            }}
          >
            <div
              style={{
                color: "#8b949e",
                fontSize: "10px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "6px",
              }}
            >
              {f.label}
            </div>
            <div
              style={{ color: "#e6edf3", fontSize: "12px", lineHeight: "1.5" }}
            >
              {f.val}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
