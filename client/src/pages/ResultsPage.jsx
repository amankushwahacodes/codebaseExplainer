// src/pages/ResultsPage.jsx
import { useState } from "react";
import axios from "axios";
import GraphTab from "../components/GraphTab";

const API = "http://localhost:5000/api/repos";

const ROLE_STYLES = {
  entry_point: {
    background: "#1a3329",
    color: "#3fb950",
    border: "0.5px solid #2ea043",
  },
  controller: {
    background: "#1c2d3e",
    color: "#58a6ff",
    border: "0.5px solid #388bfd",
  },
  service: {
    background: "#2a1f3e",
    color: "#d2a8ff",
    border: "0.5px solid #8957e5",
  },
  model: {
    background: "#282118",
    color: "#d29922",
    border: "0.5px solid #9e6a03",
  },
  router: {
    background: "#2d1c1c",
    color: "#ffa198",
    border: "0.5px solid #da3633",
  },
  utility: {
    background: "#1c2128",
    color: "#8b949e",
    border: "0.5px solid #30363d",
  },
  config: {
    background: "#2d1c1c",
    color: "#ffa198",
    border: "0.5px solid #da3633",
  },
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
    if (!question.trim() || chatLoading) return;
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
    } catch {
      setHistory([
        ...newHistory,
        { role: "assistant", content: "Chat failed. Please try again." },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const s = { fontFamily: "var(--font-mono, monospace)" };

  return (
    <div
      style={{
        ...s,
        minHeight: "100vh",
        background: "#0d1117",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Nav */}
      <div
        style={{
          background: "#161b22",
          borderBottom: "0.5px solid #30363d",
          padding: "12px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            onClick={onBack}
            style={{
              background: "none",
              border: "none",
              color: "#8b949e",
              cursor: "pointer",
              fontSize: "13px",
            }}
          >
            ← back
          </button>
          <div>
            <div
              style={{ color: "#e6edf3", fontSize: "14px", fontWeight: "500" }}
            >
              {result?.name}
            </div>
            <div style={{ color: "#8b949e", fontSize: "12px" }}>
              {result?.description}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <span style={{ color: "#8b949e", fontSize: "12px" }}>
            ★ {result?.stars}
          </span>
          <span
            style={{
              background: "#21262d",
              border: "0.5px solid #30363d",
              color: "#8b949e",
              fontSize: "11px",
              padding: "3px 8px",
              borderRadius: "20px",
            }}
          >
            {result?.language}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          background: "#161b22",
          borderBottom: "0.5px solid #30363d",
          display: "flex",
          padding: "0 20px",
        }}
      >
        {[
          { id: "architecture", label: "Architecture" },
          { id: "files", label: "Files" },
          { id: "chat", label: "Chat" },
          { id: "graph", label: "Graph" },
          ,
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              background: "none",
              border: "none",
              borderBottom: `2px solid ${tab === t.id ? "#f78166" : "transparent"}`,
              color: tab === t.id ? "#e6edf3" : "#8b949e",
              fontSize: "13px",
              padding: "12px 16px",
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "20px",
          maxWidth: "860px",
          width: "100%",
          margin: "0 auto",
        }}
      >
        {/* ── Architecture tab ── */}
        {tab === "architecture" && (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            {/* Stats row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "10px",
              }}
            >
              {[
                { label: "Project type", val: arch.projectType || "—" },
                {
                  label: "Files scanned",
                  val: result?.stats?.totalScanned || "—",
                },
                { label: "Hubs detected", val: hubs.length || "—" },
                { label: "Language", val: result?.language || "—" },
              ].map((s) => (
                <div
                  key={s.label}
                  style={{
                    background: "#161b22",
                    border: "0.5px solid #30363d",
                    borderRadius: "6px",
                    padding: "12px 14px",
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
                    {s.label}
                  </div>
                  <div style={{ color: "#e6edf3", fontSize: "13px" }}>
                    {s.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div
              style={{
                background: "#161b22",
                border: "0.5px solid #30363d",
                borderRadius: "8px",
                padding: "16px",
              }}
            >
              <div
                style={{
                  color: "#8b949e",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "10px",
                }}
              >
                Summary
              </div>
              <p
                style={{
                  color: "#c9d1d9",
                  fontSize: "13px",
                  lineHeight: "1.7",
                }}
              >
                {arch.summary}
              </p>
              <div
                style={{
                  marginTop: "10px",
                  display: "flex",
                  gap: "6px",
                  flexWrap: "wrap",
                }}
              >
                {(arch.entryPoints || []).map((e) => (
                  <span
                    key={e}
                    style={{
                      background: "#1a3329",
                      border: "0.5px solid #2ea043",
                      color: "#3fb950",
                      fontSize: "11px",
                      padding: "2px 8px",
                      borderRadius: "20px",
                    }}
                  >
                    entry: {e}
                  </span>
                ))}
              </div>
            </div>

            {/* Data flow */}
            <div
              style={{
                background: "#161b22",
                border: "0.5px solid #30363d",
                borderRadius: "8px",
                padding: "16px",
              }}
            >
              <div
                style={{
                  color: "#8b949e",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "10px",
                }}
              >
                Data flow
              </div>
              <p
                style={{
                  color: "#c9d1d9",
                  fontSize: "13px",
                  lineHeight: "1.7",
                }}
              >
                {arch.dataFlow}
              </p>
            </div>

            {/* Layers */}
            <div>
              <div
                style={{
                  color: "#8b949e",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "10px",
                }}
              >
                Layers
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                {(arch.layers || []).map((layer) => (
                  <div
                    key={layer.name}
                    style={{
                      background: "#161b22",
                      border: "0.5px solid #30363d",
                      borderRadius: "8px",
                      padding: "14px",
                    }}
                  >
                    <div
                      style={{
                        color: "#e6edf3",
                        fontSize: "13px",
                        fontWeight: "500",
                        marginBottom: "6px",
                      }}
                    >
                      {layer.name}
                    </div>
                    <div
                      style={{
                        color: "#8b949e",
                        fontSize: "12px",
                        lineHeight: "1.6",
                        marginBottom: "8px",
                      }}
                    >
                      {layer.responsibility}
                    </div>
                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}
                    >
                      {(layer.folders || []).map((f) => (
                        <span
                          key={f}
                          style={{
                            background: "#21262d",
                            color: "#8b949e",
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                          }}
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Main modules */}
            <div>
              <div
                style={{
                  color: "#8b949e",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "10px",
                }}
              >
                Main modules
              </div>
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                {(arch.mainModules || []).map((mod) => (
                  <div
                    key={mod.name}
                    style={{
                      background: "#161b22",
                      border: "0.5px solid #30363d",
                      borderRadius: "6px",
                      padding: "12px 14px",
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          color: "#58a6ff",
                          fontSize: "12px",
                          marginBottom: "4px",
                        }}
                      >
                        {mod.name}
                      </div>
                      <div
                        style={{
                          color: "#8b949e",
                          fontSize: "12px",
                          lineHeight: "1.6",
                        }}
                      >
                        {mod.responsibility}
                      </div>
                    </div>
                    {(mod.dependsOn || []).length > 0 && (
                      <div
                        style={{
                          flexShrink: 0,
                          color: "#484f58",
                          fontSize: "11px",
                        }}
                      >
                        {mod.dependsOn.length} dep
                        {mod.dependsOn.length > 1 ? "s" : ""}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {/* ── Files tab ── */}
        {tab === "files" && (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <div>
              <div
                style={{
                  color: "#8b949e",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "10px",
                }}
              >
                Hub files
              </div>
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                {hubs.map((hub) => (
                  <div
                    key={hub.file}
                    style={{
                      background: "#161b22",
                      border: "0.5px solid #30363d",
                      borderRadius: "6px",
                      padding: "12px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginBottom: "6px",
                      }}
                    >
                      <span style={{ color: "#58a6ff", fontSize: "12px" }}>
                        {hub.file}
                      </span>
                      <span
                        style={{
                          fontSize: "10px",
                          padding: "2px 7px",
                          borderRadius: "20px",
                          ...(ROLE_STYLES[hub.role] || ROLE_STYLES.utility),
                        }}
                      >
                        {hub.role}
                      </span>
                    </div>
                    <p
                      style={{
                        color: "#8b949e",
                        fontSize: "12px",
                        lineHeight: "1.6",
                        marginBottom: "6px",
                      }}
                    >
                      {hub.purpose}
                    </p>
                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}
                    >
                      {(hub.keyExports || []).map((e) => (
                        <span
                          key={e}
                          style={{
                            background: "#21262d",
                            color: "#8b949e",
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                          }}
                        >
                          {e}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div
                style={{
                  color: "#8b949e",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  marginBottom: "10px",
                }}
              >
                Folder clusters
              </div>
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                {clusters.map((cluster) => (
                  <div
                    key={cluster.folder}
                    style={{
                      background: "#161b22",
                      border: "0.5px solid #30363d",
                      borderRadius: "6px",
                      padding: "12px 14px",
                    }}
                  >
                    <div
                      style={{
                        color: "#e6edf3",
                        fontSize: "12px",
                        marginBottom: "4px",
                      }}
                    >
                      {cluster.folder}/
                    </div>
                    <div style={{ color: "#8b949e", fontSize: "12px" }}>
                      {cluster.responsibility}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {tab === "graph" && (
          <div style={{ position: "relative" }}>
            <div
              style={{
                color: "#8b949e",
                fontSize: "10px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "12px",
              }}
            >
              Dependency graph
            </div>
            <GraphTab architecture={arch} hubAnalysis={hubs} />
          </div>
        )}
        {/* ── Chat tab ── */}
        {tab === "chat" && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              minHeight: "60vh",
            }}
          >
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                marginBottom: "16px",
              }}
            >
              {history.length === 0 && (
                <div style={{ textAlign: "center", paddingTop: "60px" }}>
                  <div
                    style={{
                      color: "#484f58",
                      fontSize: "13px",
                      marginBottom: "16px",
                    }}
                  >
                    Ask anything about this codebase
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                      justifyContent: "center",
                    }}
                  >
                    {[
                      "How does this project work?",
                      "What is the entry point?",
                      "How is state managed?",
                    ].map((q) => (
                      <button
                        key={q}
                        onClick={() => setQuestion(q)}
                        style={{
                          background: "#161b22",
                          border: "0.5px solid #30363d",
                          color: "#8b949e",
                          fontSize: "12px",
                          padding: "6px 12px",
                          borderRadius: "20px",
                          cursor: "pointer",
                        }}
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
                  style={{
                    display: "flex",
                    justifyContent:
                      msg.role === "user" ? "flex-end" : "flex-start",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "75%",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      fontSize: "13px",
                      lineHeight: "1.6",
                      background: msg.role === "user" ? "#1c2d3e" : "#161b22",
                      border: `0.5px solid ${msg.role === "user" ? "#388bfd" : "#30363d"}`,
                      color: msg.role === "user" ? "#cae8ff" : "#c9d1d9",
                    }}
                  >
                    {msg.content}
                    {msg.relevantFiles && (
                      <div
                        style={{
                          marginTop: "8px",
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "4px",
                        }}
                      >
                        {msg.relevantFiles.map((f) => (
                          <span
                            key={f}
                            style={{
                              background: "#21262d",
                              color: "#8b949e",
                              fontSize: "10px",
                              padding: "2px 6px",
                              borderRadius: "4px",
                            }}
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
                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                  <div
                    style={{
                      background: "#161b22",
                      border: "0.5px solid #30363d",
                      borderRadius: "8px",
                      padding: "10px 14px",
                      color: "#484f58",
                      fontSize: "13px",
                    }}
                  >
                    thinking...
                  </div>
                </div>
              )}
            </div>

            {/* Chat input */}
            <div
              style={{
                display: "flex",
                gap: "8px",
                paddingTop: "16px",
                borderTop: "0.5px solid #30363d",
              }}
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && !chatLoading && handleChat()
                }
                placeholder="Ask about this codebase..."
                style={{
                  flex: 1,
                  background: "#161b22",
                  border: "0.5px solid #30363d",
                  color: "#e6edf3",
                  fontSize: "13px",
                  padding: "9px 14px",
                  borderRadius: "6px",
                  fontFamily: "var(--font-mono, monospace)",
                  outline: "none",
                }}
              />
              <button
                onClick={handleChat}
                disabled={chatLoading || !question.trim()}
                style={{
                  background: "#1c2d3e",
                  border: "0.5px solid #388bfd",
                  color: "#58a6ff",
                  fontSize: "13px",
                  padding: "9px 18px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  opacity: chatLoading ? 0.5 : 1,
                }}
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
