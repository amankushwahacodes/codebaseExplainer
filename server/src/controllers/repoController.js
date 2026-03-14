import axios from "axios";
import Repo from "../models/repoModel.js";
import { repoQueue } from "../queue/queue.js";
import { chatWithRepo } from "../services/chatService.js";

// ── Cache Check ───────────────────────────────────────────────────────────────

const getCached = async (repoUrl) => {
  const cached = await Repo.findOne({
    repoUrl,
    status: "completed",
    hubAnalysis: { $exists: true, $ne: [] },
    architecture: { $exists: true, $ne: {} },
  });
  return cached || null;
};

// ── Analyze Repo ──────────────────────────────────────────────────────────────

export const analyzeRepo = async (req, res) => {
  try {
    const { repoUrl } = req.body;

    if (!repoUrl) {
      return res.status(400).json({ message: "Repository URL is required" });
    }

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

    // ── Cache check ──────────────────────────────────────────────────────────
    console.log("Checking cache...");
    const cached = await getCached(repoUrl);

    if (cached) {
      console.log("Cache hit!");
      return res.json({ cached: true, status: "completed", result: cached.toObject() });
    }

    // ── GitHub metadata ──────────────────────────────────────────────────────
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

    // ── Add job to queue ─────────────────────────────────────────────────────
    const job = await repoQueue.add("analyze", {
      repoUrl,
      repoId: newRepo._id.toString(),
    });

    console.log("Job queued:", job.id);

    // ── Return instantly ─────────────────────────────────────────────────────
    res.json({
      message: "Analysis started",
      jobId: job.id,
      repoId: newRepo._id,
      status: "pending",
    });
  } catch (err) {
    console.error("Controller error:", err);
    res
      .status(500)
      .json({ message: "Failed to queue analysis", error: err.message });
  }
};

// ── Get Result ────────────────────────────────────────────────────────────────

export const getResult = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await repoQueue.getJob(jobId);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const state = await job.getState();

    // still processing
    if (state === "active" || state === "waiting") {
      return res.json({ status: "processing", jobId });
    }

    // failed
    if (state === "failed") {
      return res.json({ status: "failed", error: job.failedReason });
    }

    // completed — fetch from DB
    if (state === "completed") {
      const result = await Repo.findById(job.data.repoId);
      return res.json({ status: "completed", result });
    }

    res.json({ status: state, jobId });
  } catch (err) {
    console.error("Result error:", err);
    res
      .status(500)
      .json({ message: "Failed to get result", error: err.message });
  }
};

export const getStatus = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await repoQueue.getJob(jobId);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const state = await job.getState();
    const progress = job.progress || { percent: 0, stage: "Waiting to start" };

    // waiting or active
    if (state === "waiting" || state === "active") {
      return res.json({
        status: "processing",
        progress: progress.percent,
        stage: progress.stage,
      });
    }

    // failed
    if (state === "failed") {
      return res.json({
        status: "failed",
        progress: 0,
        stage: "Analysis failed",
        error: job.failedReason,
      });
    }

    // completed — return full result from DB
    if (state === "completed") {
      const result = await Repo.findById(job.data.repoId);
      return res.json({
        status: "completed",
        progress: 100,
        stage: "Completed",
        result,
      });
    }

    res.json({ status: state, progress: 0, stage: "Unknown" });
  } catch (err) {
    console.error("Status error:", err);
    res
      .status(500)
      .json({ message: "Failed to get status", error: err.message });
  }
};

export const chatRepo = async (req, res) => {
  try {
    const { repoId, question, history = [] } = req.body; // 👈 add history

    if (!repoId || !question) {
      return res
        .status(400)
        .json({ message: "repoId and question are required" });
    }

    const repo = await Repo.findById(repoId);

    if (!repo) {
      return res.status(404).json({ message: "Repo not found" });
    }

    if (repo.status !== "completed") {
      return res
        .status(400)
        .json({ message: "Repo analysis not completed yet" });
    }

    const response = await chatWithRepo(repo, question, history); // 👈 pass history

    res.json(response);
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ message: "Chat failed", error: err.message });
  }
};