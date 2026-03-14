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
      onAnalyze({ jobId: res.data.jobId, repoId: res.data.repoId });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
          RepoMind
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-lg">
          Understand any GitHub repository instantly
        </p>
      </div>

      {/* Input */}
      <div className="w-full max-w-2xl">
        <div className="flex gap-2">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="https://github.com/owner/repo"
            className="flex-1 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-medium transition-colors"
          >
            {loading ? "Starting..." : "Analyze"}
          </button>
        </div>

        {/* Error */}
        {error && <p className="mt-3 text-red-500 text-sm">{error}</p>}

        {/* Example repos */}
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="text-sm text-gray-400">Try:</span>
          {[
            "https://github.com/expressjs/express",
            "https://github.com/amankushwahacodes/Travel-list",
          ].map((repo) => (
            <button
              key={repo}
              onClick={() => setUrl(repo)}
              className="text-sm text-blue-500 hover:underline"
            >
              {repo.split("/").slice(-1)[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl w-full">
        {[
          {
            icon: "🔍",
            title: "Smart Analysis",
            desc: "Dependency graph + hub detection",
          },
          {
            icon: "⚡",
            title: "3 AI Calls Only",
            desc: "Fast, cheap, no rate limits",
          },
          {
            icon: "💬",
            title: "Ask Anything",
            desc: "Chat with your codebase",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="p-5 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-center"
          >
            <div className="text-3xl mb-2">{f.icon}</div>
            <div className="font-semibold mb-1">{f.title}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {f.desc}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
