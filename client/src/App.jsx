// src/App.jsx
import { useState } from "react";
import HomePage from "./pages/HomePage";
import ProgressPage from "./pages/ProgressPage";
import ResultsPage from "./pages/ResultsPage";

export default function App() {
  const [page, setPage] = useState("home");
  const [jobId, setJobId] = useState(null);
  const [repoId, setRepoId] = useState(null);
  const [result, setResult] = useState(null);

  const handleAnalyze = ({ jobId, repoId, cached, result }) => {
    if (cached) {
      // skip progress page entirely
      setResult(result);
      setRepoId(repoId);
      setPage("results");
      return;
    }
    setJobId(jobId);
    setRepoId(repoId);
    setPage("progress");
  };

  const handleComplete = (result) => {
    setResult(result);
    setPage("results");
  };

  return (
    <>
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
    </>
  );
}
