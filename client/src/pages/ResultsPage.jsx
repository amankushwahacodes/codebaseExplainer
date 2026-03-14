// src/pages/ResultsPage.jsx
import { useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/repos";

const ROLE_COLORS = {
  entry_point:
    "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  controller: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  service:
    "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  model:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  router:
    "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
  utility: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  config: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
};

export default function ResultsPage({ result, repoId, onBack }) {
  const [tab, setTab] = useState("architecture");
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const arch = result?.architecture || {};
  const hubs = result?.hubAnalysis || [];
  const clusters = result?.clusterAnalysis || [];

  const handleChat = async () => {
    if (!question.trim()) return;

    const userMsg = { role: "user", content: question };
    const newHistory = [...history, userMsg];
    setHistory(newHistory);
    setQuestion("");
    setChatLoading(true);

    try {
      const res = await axios.post(`${API}/chat`, {
        repoId,
        question,
        history: history.slice(-3),
      });

      setHistory([
        ...newHistory,
        {
          role: "assistant",
          content: res.data.answer,
          relevantFiles: res.data.relevantFiles,
        },
      ]);
    } catch (err) {
      setHistory([
        ...newHistory,
        {
          role: "assistant",
          content: "Sorry, chat failed. Please try again.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            ← Back
          </button>
          <div>
            <h1 className="font-bold text-lg">{result?.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {result?.description}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span>⭐ {result?.stars}</span>
          <span className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800">
            {result?.language}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-800 px-6">
        <div className="flex gap-6">
          {["architecture", "files", "chat"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`py-3 text-sm font-medium border-b-2 transition-colors capitalize
                ${
                  tab === t
                    ? "border-blue-500 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                }`}
            >
              {t === "architecture"
                ? "🏗 Architecture"
                : t === "files"
                  ? "📁 Files"
                  : "💬 Chat"}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto p-6 max-w-4xl w-full mx-auto">
        {/* Architecture Tab */}
        {tab === "architecture" && (
          <div className="space-y-6">
            {/* Summary */}
            <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
              <h3 className="font-semibold mb-2">📋 Summary</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                {arch.summary}
              </p>
              <div className="mt-3 flex gap-2 flex-wrap">
                <span className="px-2 py-1 rounded text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
                  {arch.projectType}
                </span>
                {(arch.entryPoints || []).map((e) => (
                  <span
                    key={e}
                    className="px-2 py-1 rounded text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300"
                  >
                    Entry: {e}
                  </span>
                ))}
              </div>
            </div>

            {/* Data Flow */}
            <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
              <h3 className="font-semibold mb-2">🔄 Data Flow</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                {arch.dataFlow}
              </p>
            </div>

            {/* Layers */}
            <div>
              <h3 className="font-semibold mb-3">🧱 Layers</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(arch.layers || []).map((layer) => (
                  <div
                    key={layer.name}
                    className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900"
                  >
                    <div className="font-medium mb-1">{layer.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                      {layer.responsibility}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(layer.folders || []).map((f) => (
                        <span
                          key={f}
                          className="text-xs px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-700"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Modules */}
            <div>
              <h3 className="font-semibold mb-3">📦 Main Modules</h3>
              <div className="space-y-2">
                {(arch.mainModules || []).map((mod) => (
                  <div
                    key={mod.name}
                    className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{mod.name}</span>
                      {(mod.dependsOn || []).length > 0 && (
                        <span className="text-xs text-gray-400">
                          depends on {mod.dependsOn.length} module
                          {mod.dependsOn.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {mod.responsibility}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Files Tab */}
        {tab === "files" && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-3">🔥 Hub Files</h3>
              <div className="space-y-2">
                {hubs.map((hub) => (
                  <div
                    key={hub.file}
                    className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-sm">{hub.file}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${ROLE_COLORS[hub.role] || ROLE_COLORS.utility}`}
                      >
                        {hub.role}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {hub.purpose}
                    </p>
                    {(hub.keyExports || []).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {hub.keyExports.map((e) => (
                          <span
                            key={e}
                            className="text-xs px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-700 font-mono"
                          >
                            {e}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Clusters */}
            <div>
              <h3 className="font-semibold mb-3">📂 Folder Clusters</h3>
              <div className="space-y-2">
                {clusters.map((cluster) => (
                  <div
                    key={cluster.folder}
                    className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900"
                  >
                    <div className="font-mono text-sm font-medium mb-1">
                      {cluster.folder}/
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {cluster.responsibility}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Chat Tab */}
        {tab === "chat" && (
          <div className="flex flex-col h-full" style={{ minHeight: "60vh" }}>
            {/* Messages */}
            <div className="flex-1 space-y-4 mb-4 overflow-auto">
              {history.length === 0 && (
                <div className="text-center text-gray-400 mt-20">
                  <div className="text-4xl mb-3">💬</div>
                  <p className="text-sm">Ask anything about this codebase</p>
                  <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    {[
                      "How does this project work?",
                      "What is the entry point?",
                      "How is state managed?",
                    ].map((q) => (
                      <button
                        key={q}
                        onClick={() => setQuestion(q)}
                        className="text-xs px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:text-blue-500 transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {history.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-lg px-4 py-3 rounded-2xl text-sm
                    ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    }`}
                  >
                    <p className="leading-relaxed">{msg.content}</p>
                    {msg.relevantFiles && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {msg.relevantFiles.map((f) => (
                          <span
                            key={f}
                            className="text-xs px-2 py-0.5 rounded bg-white/20 dark:bg-black/20 font-mono"
                          >
                            {f.split("/").pop()}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="flex justify-start">
                  <div className="px-4 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 text-sm text-gray-400">
                    Thinking...
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="flex gap-2 pt-4 border-t border-gray-200 dark:border-gray-800">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && !chatLoading && handleChat()
                }
                placeholder="Ask about this codebase..."
                className="flex-1 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <button
                onClick={handleChat}
                disabled={chatLoading || !question.trim()}
                className="px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-medium transition-colors"
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
