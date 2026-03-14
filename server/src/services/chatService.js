import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

// ── Stop Words ────────────────────────────────────────────────────────────────

const STOP_WORDS = new Set([
  "how",
  "what",
  "where",
  "when",
  "why",
  "is",
  "are",
  "the",
  "a",
  "an",
  "in",
  "to",
  "do",
  "does",
  "i",
  "it",
  "of",
  "and",
  "or",
  "this",
  "that",
  "with",
  "for",
  "on",
  "at",
  "be",
  "was",
  "list",
  "items",
  "item",
]);

// ── Synonyms ──────────────────────────────────────────────────────────────────

const SYNONYMS = {
  added: ["form", "submit", "create", "input", "add"],
  add: ["form", "submit", "create", "input"],
  delete: ["remove", "clear"],
  show: ["display", "render", "list"],
  update: ["edit", "change", "toggle"],
};

// ── Keyword Extraction ────────────────────────────────────────────────────────

const stemWord = (word) => {
  if (word.endsWith("ed") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("ing") && word.length > 5) return word.slice(0, -3);
  return word;
};

const extractKeywords = (question) => {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
    .map(stemWord);
};

const expandKeywords = (keywords) => {
  const expanded = [...keywords];
  for (const word of keywords) {
    if (SYNONYMS[word]) expanded.push(...SYNONYMS[word]);
  }
  return [...new Set(expanded)];
};

// ── Hub Scoring ───────────────────────────────────────────────────────────────

const scoreHub = (hub, keywords) => {
  let score = 0;
  const purpose = (hub.purpose || "").toLowerCase();
  const fileName = (hub.file || "").toLowerCase();
  const exports = (hub.keyExports || []).join(" ").toLowerCase();
  const role = (hub.role || "").toLowerCase();

  for (const keyword of keywords) {
    if (purpose.includes(keyword)) score += 3;
    if (fileName.includes(keyword)) score += 2;
    if (exports.includes(keyword)) score += 2;
    if (role.includes(keyword)) score += 1;
  }

  return score;
};

// ── Relevant Hub Finder ───────────────────────────────────────────────────────

const findRelevantHubs = (hubAnalysis, question) => {
  const keywords = expandKeywords(extractKeywords(question));

  const scored = hubAnalysis
    .map((hub) => ({ ...hub, _score: scoreHub(hub, keywords) }))
    .sort((a, b) => b._score - a._score)
    .slice(0, 3);

  return scored.length >= 2 ? scored : hubAnalysis.slice(0, 2);
};

// ── Content Finder ────────────────────────────────────────────────────────────

const findHubContent = (hubContents, relevantHubs) => {
  if (!hubContents || !hubContents.length) return null;
  const topHub = relevantHubs[0];
  if (!topHub) return null;
  const match = hubContents.find(h => h.file === topHub.file);
  return match ? match.content : null;
};

// ── Context Builder ───────────────────────────────────────────────────────────

const buildContext = (repo, relevantHubs, topHubContent = null) => {
  const arch = repo.architecture || {};

  const hubContext = relevantHubs
    .map((hub) =>
      `
File: ${hub.file}
Role: ${hub.role}
Purpose: ${hub.purpose}
Exports: ${(hub.keyExports || []).join(", ")}
`
        .trim()
        .slice(0, 500),
    )
    .join("\n\n---\n\n");

  const contentSection = topHubContent
    ? `

Top Relevant File Content (${relevantHubs[0]?.file}):
\`\`\`
${topHubContent}
\`\`\`
`
    : "";

  return `
Project: ${repo.name}
Type: ${arch.projectType || "unknown"}
Summary: ${arch.summary || ""}
Data Flow: ${(arch.dataFlow || "").slice(0, 400)}

Relevant Modules:
${hubContext}
${contentSection}
`.trim();
};

// ── History Formatter ─────────────────────────────────────────────────────────

const formatHistory = (history = []) => {
  if (!history.length) return "";

  // keep last 3 messages max to control token cost
  const recent = history.slice(-3);

  return `
Conversation so far:
${recent.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n")}
`.trim();
};

// ── Main Chat Function ────────────────────────────────────────────────────────
export const chatWithRepo = async (repo, question, history = []) => {
  const relevantHubs = findRelevantHubs(repo.hubAnalysis || [], question);
  const topHubContent = findHubContent(repo.hubContents || [], relevantHubs); // 👈
  const context = buildContext(repo, relevantHubs, topHubContent); // 👈
  const conversationHistory = formatHistory(history);

  const prompt = `
You are answering questions about a software repository.
Use the provided architecture, module summaries, and file content to answer.
If the answer depends on specific modules, mention them by file name.
Keep your answer clear and concise — max 200 words.
If you can't find the answer in the context, say so honestly.

Repository Context:
${context}

${conversationHistory ? conversationHistory + "\n" : ""}
Current Question:
${question}

Answer:
`.trim();

  const result = await model.generateContent(prompt);
  const answer = result.response.text().trim();

  return {
    question,
    answer,
    relevantFiles: relevantHubs.map((h) => h.file),
  };
};
