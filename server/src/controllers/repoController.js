import axios from "axios";
import fs from "fs";
import Repo from "../models/repoModel.js";
import { cloneRepo } from "../services/repoCloner.js";
import { scanRepo } from "../services/repoScanner.js";
import {
  analyzeHubs,
  analyzeClusters,
  analyzeArchitecture,
} from "../services/aiAnalyzer.js";

// ── Cache Check ───────────────────────────────────────────────────────────────

const getCached = async (repoUrl) => {
  const cached = await Repo.findOne({ repoUrl, status: "completed" });
  return cached || null;
};

// ── Main Controller ───────────────────────────────────────────────────────────

export const analyzeRepo = async (req, res) => {
  let repoPath = null;

  try {
    const { repoUrl } = req.body;

    if (!repoUrl) {
      return res.status(400).json({ message: "Repository URL is required" });
    }

    // ── Validate URL ─────────────────────────────────────────────────────────
    if (!repoUrl.startsWith("https://github.com/")) {
      return res
        .status(400)
        .json({ message: "Only public GitHub URLs are supported" });
    }

    const parts = repoUrl.replace(/\/$/, "").split("/");
    const owner = parts[3];
    const repo = parts[4];

    if (!owner || !repo) {
      return res.status(400).json({ message: "Invalid GitHub URL format" });
    }

    // ── Cache Check ──────────────────────────────────────────────────────────
    console.log("Checking cache...");
    const cached = await getCached(repoUrl);

    if (cached) {
      console.log("Cache hit — returning stored result");
      return res.json({ cached: true, ...cached.toObject() });
    }

    // ── GitHub Metadata ──────────────────────────────────────────────────────
    console.log("Fetching repo metadata...");

    const githubRes = await axios.get(
      `https://api.github.com/repos/${owner}/${repo}`,
      { headers: { Accept: "application/vnd.github+json" } },
    );

    const data = githubRes.data;

    // save with pending status
    const newRepo = await Repo.create({
      repoUrl,
      owner,
      name: repo,
      description: data.description,
      language: data.language,
      stars: data.stargazers_count,
      status: "pending",
      hubAnalysis: [],
      clusterAnalysis: [],
      architecture: {},
    });

    // ── Clone ────────────────────────────────────────────────────────────────
    console.log("Cloning repository...");
    const folderName = `${repo}-${Date.now()}`;
    repoPath = await cloneRepo(repoUrl, folderName);
    console.log("Cloned at:", repoPath);

    // ── Static Analysis (free, no AI) ────────────────────────────────────────
    console.log("Running static analysis...");
    const { files, hubs, grouped, graph, totalScanned, totalSelected } =
      await scanRepo(repoPath);
    console.log(
      `Scanned: ${totalScanned} | Selected: ${totalSelected} | Hubs: ${hubs.length}`,
    );

    // ── AI Call 1: Hubs ──────────────────────────────────────────────────────
    console.log("AI Call 1/3 — analyzing hubs...");
    const hubAnalysis = await analyzeHubs(hubs);

    // ── AI Call 2: Clusters ──────────────────────────────────────────────────
    console.log("AI Call 2/3 — analyzing clusters...");
    const clusterAnalysis = await analyzeClusters(grouped);

    // ── AI Call 3: Architecture ──────────────────────────────────────────────
    console.log("AI Call 3/3 — generating architecture...");
    const architecture = await analyzeArchitecture(
      hubAnalysis,
      clusterAnalysis,
      graph,
    );

    // ── Save completed result ────────────────────────────────────────────────
    await Repo.findByIdAndUpdate(newRepo._id, {
      status: "completed",
      hubAnalysis,
      clusterAnalysis,
      architecture,
      stats: { totalScanned, totalSelected },
    });

    console.log("Analysis complete!");

    // ── Respond ──────────────────────────────────────────────────────────────
    res.json({
      cached: false,
      repo: newRepo,
      stats: { totalScanned, totalSelected },
      hubAnalysis,
      clusterAnalysis,
      architecture,
    });
  } catch (err) {
    console.error("Controller error:", err);
    res
      .status(500)
      .json({ message: "Repo analysis failed", error: err.message });
  } finally {
    // ── Cleanup ──────────────────────────────────────────────────────────────
    if (repoPath) {
      fs.rm(repoPath, { recursive: true, force: true }, (err) => {
        if (err) console.error("Cleanup failed:", err.message);
        else console.log("Cleaned up:", repoPath);
      });
    }
  }
};
