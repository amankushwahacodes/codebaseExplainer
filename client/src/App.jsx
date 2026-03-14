// src/App.jsx
import { useState } from "react";
import HomePage from "./pages/HomePage";
import ProgressPage from "./pages/ProgressPage";
import ResultsPage from "./pages/ResultsPage";

export default function App() {
  const [theme, setTheme] = useState("dark");
  const [page, setPage] = useState("home"); // "home" | "progress" | "results"
  const [jobId, setJobId] = useState(null);
  const [repoId, setRepoId] = useState(null);
  const [result, setResult] = useState(null);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const handleAnalyze = ({ jobId, repoId }) => {
    setJobId(jobId);
    setRepoId(repoId);
    setPage("progress");
  };

  const handleComplete = (result) => {
    setResult(result);
    setPage("results");
  };

  return (
    <div className={theme}>
      <div className="min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-300">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="fixed top-4 right-4 z-50 p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>

        {/* Pages */}
        {page === "home" && <HomePage onAnalyze={handleAnalyze} />}

        {page === "progress" && (
          <ProgressPage jobId={jobId} onComplete={handleComplete} />
        )}

        {page === "results" && (
          <ResultsPage
            result={result}
            repoId={repoId}
            onBack={() => setPage("home")}
          />
        )}
      </div>
    </div>
  );
}
