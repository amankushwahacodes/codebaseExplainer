import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash-lite",
});

// ── Helpers ───────────────────────────────────────────────────────────────────

const cleanJSON = (text) => {
  return text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();
};

const safeParseJSON = (text, fallback) => {
  try {
    return JSON.parse(cleanJSON(text));
  } catch {
    return fallback;
  }
};

// ── AI Call 1: Hub Analysis ───────────────────────────────────────────────────
// takes top 10 hubs, batches into ONE prompt
// sends signatures only — not full file content

export const analyzeHubs = async (hubs) => {
  const hubsContent = hubs.map(f => `
File: ${f.file}
LOC: ${f.loc}
Imports: ${f.dependencies.join(", ") || "none"}
Signatures:
${f.signatures.join("\n")}
`).join("\n---\n");

  const prompt = `
You are analyzing the most important files in a codebase.
Below are the top hub files with their signatures and imports.
Do NOT ask for more info. Analyze only what is provided.

${hubsContent}

Return raw JSON only. No markdown, no code fences.

{
  "hubs": [
    {
      "file": "filename",
      "purpose": "one sentence what this file does",
      "keyExports": ["list of main exports"],
      "role": "entry_point | controller | service | model | router | utility | config"
    }
  ]
}
`;

  const result = await model.generateContent(prompt);
  const parsed = safeParseJSON(result.response.text(), { hubs: [] });

  return parsed.hubs || [];
};

// ── AI Call 2: Cluster Analysis ───────────────────────────────────────────────
// takes all folders, batches into ONE prompt
// sends file names + signatures only

export const analyzeClusters = async (grouped) => {
  const clusterContent = Object.entries(grouped).map(([folder, files]) => `
Folder: ${folder}
Files:
${files.map(f => `  - ${f.file} (${f.loc} LOC, exports: ${f.signatures.filter(s => s.startsWith("export")).slice(0, 5).join(", ") || "none"})`).join("\n")}
`).join("\n---\n");

  const prompt = `
You are analyzing folder structure of a codebase.
Each folder is listed with its files and their exports.

${clusterContent}

Return raw JSON only. No markdown, no code fences.

{
  "clusters": [
    {
      "folder": "folder path",
      "responsibility": "one sentence what this folder handles",
      "type": "controllers | routes | models | services | utils | config | other"
    }
  ]
}
`;

  const result = await model.generateContent(prompt);
  const parsed = safeParseJSON(result.response.text(), { clusters: [] });

  return parsed.clusters || [];
};

// ── AI Call 3: Architecture ───────────────────────────────────────────────────
// takes hub summaries + cluster summaries
// produces final architecture overview

export const analyzeArchitecture = async (hubAnalysis, clusterAnalysis, graph) => {
  // build a readable dependency overview from the graph
  const depOverview = Object.entries(graph)
    .filter(([, deps]) => deps.length > 0)
    .slice(0, 15)
    .map(([file, deps]) => `${file} → [${deps.join(", ")}]`)
    .join("\n");

  const prompt = `
You are generating a full architecture overview of a codebase.

Hub files (most important):
${JSON.stringify(hubAnalysis, null, 2)}

Folder responsibilities:
${JSON.stringify(clusterAnalysis, null, 2)}

Key dependency relationships:
${depOverview}

Return raw JSON only. No markdown, no code fences.

{
  "projectType": "what kind of project this is (e.g. REST API, CLI tool, fullstack app)",
  "summary": "2-3 sentence plain english explanation of the whole project",
  "entryPoints": ["files where execution starts"],
  "layers": [
    {
      "name": "layer name (e.g. Routes, Controllers, Services, Models)",
      "folders": ["folders in this layer"],
      "responsibility": "what this layer does"
    }
  ],
  "dataFlow": "one paragraph: how a request moves through the system end to end",
  "mainModules": [
    {
      "name": "module name",
      "responsibility": "what it does",
      "dependsOn": ["other modules"]
    }
  ]
}
`;

  const result = await model.generateContent(prompt);

  return safeParseJSON(result.response.text(), { architecture: result.response.text() });
};
