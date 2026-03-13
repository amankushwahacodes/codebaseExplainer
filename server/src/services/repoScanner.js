import { glob } from "glob";
import fs from "fs";
import path from "path";

// ── Constants ─────────────────────────────────────────────────────────────────

const TEMP_DIR = "temp-repos";
const MAX_FILE_SIZE = 50000; // 50kb
const MAX_FILES = 40;
const HUB_COUNT = 10;

const HIGH_IMPORTANCE = [
  "index",
  "main",
  "app",
  "server",
  "config",
  "router",
  "routes",
  "controller",
  "middleware",
  "schema",
  "model",
  "db",
  "database",
];

const SKIP_PATTERNS = [
  "**/*.test.*",
  "**/*.spec.*",
  "**/*.min.*",
  "**/*.generated.*",
  "**/__tests__/**",
  "**/*.d.ts",
  "**/node_modules/**",
  "**/.git/**",
  "**/dist/**",
  "**/build/**",
];

// ── Import / Dependency Extraction ────────────────────────────────────────────

const extractDependencies = (content) => {
  const regex = /from\s+['"](.*?)['"]|require\(['"](.*?)['"]\)/g;
  const deps = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    deps.push(match[1] || match[2]);
  }
  return deps;
};

const getImportCount = (content) => {
  const importRegex = /import\s.+?from\s+['"].+?['"]/g;
  const requireRegex = /require\(['"].+?['"]\)/g;
  return (
    (content.match(importRegex) || []).length +
    (content.match(requireRegex) || []).length
  );
};

// ── Signature Extraction (replaces sending full file to AI) ───────────────────

const extractSignatures = (content) => {
  const lines = content.split("\n");
  const signatures = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // exports
    if (trimmed.startsWith("export")) signatures.push(trimmed.slice(0, 100));

    // function declarations
    if (
      trimmed.startsWith("function") ||
      trimmed.match(/^const\s+\w+\s*=\s*(async\s*)?\(/)
    ) {
      signatures.push(trimmed.slice(0, 100));
    }

    // class declarations
    if (trimmed.startsWith("class ")) signatures.push(trimmed.slice(0, 100));

    // route definitions (express style)
    if (trimmed.match(/^(router|app)\.(get|post|put|delete|patch)\(/)) {
      signatures.push(trimmed.slice(0, 100));
    }
  }

  return signatures.slice(0, 30); // max 30 signatures per file
};

// ── File Scoring ──────────────────────────────────────────────────────────────

const scoreFile = (file, content) => {
  let score = 0;
  const normalized = file.replace(/\\/g, "/");
  const fileName = path
    .basename(normalized, path.extname(normalized))
    .toLowerCase();

  if (HIGH_IMPORTANCE.some((name) => fileName.includes(name))) score += 30;
  if (!normalized.includes("/")) score += 10;

  score += getImportCount(content);

  const depth = normalized.split("/").length;
  if (depth > 3) score -= 10;

  return score;
};

// ── Dependency Graph ──────────────────────────────────────────────────────────

const buildDependencyGraph = (files) => {
  // map of file → list of files it imports (local only, not node_modules)
  const graph = {};

  for (const file of files) {
    const normalized = file.file.replace(/\\/g, "/");
    const dir = path.dirname(normalized);

    // only keep relative imports (start with . or ..)
    const localDeps = file.dependencies
      .filter((dep) => dep.startsWith("."))
      .map((dep) => {
        // resolve relative path
        const resolved = path.join(dir, dep).replace(/\\/g, "/");
        return resolved;
      });

    graph[normalized] = localDeps;
  }

  return graph;
};

// ── Hub Detection ─────────────────────────────────────────────────────────────

const detectHubs = (files, graph) => {
  // count how many times each file is imported by others (in-degree)
  const inDegree = {};

  for (const file of files) {
    inDegree[file.file.replace(/\\/g, "/")] = 0;
  }

  for (const deps of Object.values(graph)) {
    for (const dep of deps) {
      // find matching file (handle missing extensions)
      const match = Object.keys(inDegree).find(
        (f) =>
          f === dep || f.startsWith(dep + ".") || f.startsWith(dep + "/index"),
      );
      if (match) inDegree[match] = (inDegree[match] || 0) + 1;
    }
  }

  // combine in-degree with existing score for final hub ranking
  return files
    .map((f) => ({
      ...f,
      inDegree: inDegree[f.file.replace(/\\/g, "/")] || 0,
      hubScore: f.score + (inDegree[f.file.replace(/\\/g, "/")] || 0) * 5,
    }))
    .sort((a, b) => b.hubScore - a.hubScore)
    .slice(0, HUB_COUNT);
};

// ── LOC Count ─────────────────────────────────────────────────────────────────

const countLOC = (content) => {
  return content
    .split("\n")
    .filter((line) => line.trim() && !line.trim().startsWith("//")).length;
};

// ── Main Scanner ──────────────────────────────────────────────────────────────

export const scanRepo = async (repoPath) => {
  const pattern = "**/*.{js,ts,jsx,tsx,py,java,go}";

  const files = await glob(pattern, {
    cwd: repoPath,
    ignore: SKIP_PATTERNS,
  });

  const results = [];

  for (const file of files) {
    const fullPath = path.join(repoPath, file);

    const stats = await fs.promises.stat(fullPath);
    if (stats.size > MAX_FILE_SIZE) continue;

    const content = await fs.promises.readFile(fullPath, "utf-8");
    const normalized = file.replace(/\\/g, "/");
    const score = scoreFile(normalized, content);
    const dependencies = extractDependencies(content);
    const signatures = extractSignatures(content);
    const loc = countLOC(content);

    results.push({
      file: normalized,
      content,
      score,
      dependencies,
      signatures,
      loc,
    });
  }

  // rank and cap
  const ranked = results.sort((a, b) => b.score - a.score).slice(0, MAX_FILES);

  // build dependency graph
  const graph = buildDependencyGraph(ranked);

  // detect hubs
  const hubs = detectHubs(ranked, graph);

  // group by folder
  const grouped = ranked.reduce((acc, file) => {
    const folder = path.dirname(file.file);
    if (!acc[folder]) acc[folder] = [];
    acc[folder].push(file);
    return acc;
  }, {});

  return {
    files: ranked,
    hubs,
    grouped,
    graph,
    totalScanned: files.length,
    totalSelected: ranked.length,
  };
};
