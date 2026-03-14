// src/queue/worker.js
import { Worker } from "bullmq";
import fs from "fs";
import Repo from "../models/repoModel.js";
import { cloneRepo } from "../services/repoCloner.js";
import { scanRepo } from "../services/repoScanner.js";
import {
  analyzeHubs,
  analyzeClusters,
  analyzeArchitecture,
} from "../services/aiAnalyzer.js";

const connection = {
  host: "localhost",  
  port: 6379,
};

export const repoWorker = new Worker(
  "repoQueue",
  async (job) => {
    const { repoUrl, repoId } = job.data;
    let repoPath = null;

    try {
      // ── Stage 1: Cloning ─────────────────────────────────────────────────
      await job.updateProgress({ percent: 10, stage: "Cloning repository" });
      await Repo.findByIdAndUpdate(repoId, { status: "analyzing" });

      console.log(`[Job ${job.id}] Cloning...`);
      const parts = repoUrl.replace(/\/$/, "").split("/");
      const repoName = parts[4];
      const folderName = `${repoName}-${Date.now()}`;
      repoPath = await cloneRepo(repoUrl, folderName);

      // ── Stage 2: Static Analysis ─────────────────────────────────────────
      await job.updateProgress({
        percent: 30,
        stage: "Running static analysis",
      });

      console.log(`[Job ${job.id}] Scanning...`);
      const { hubs, grouped, graph, totalScanned, totalSelected } =
        await scanRepo(repoPath);
      console.log(
        `[Job ${job.id}] Scanned: ${totalScanned} | Selected: ${totalSelected}`,
      );

      // ── Stage 3: Hub Analysis ────────────────────────────────────────────
      await job.updateProgress({ percent: 60, stage: "Analyzing hub files" });

      console.log(`[Job ${job.id}] AI Call 1/3 — hubs...`);
      const hubAnalysis = await analyzeHubs(hubs);

      // ── Stage 4: Cluster Analysis ────────────────────────────────────────
      await job.updateProgress({
        percent: 80,
        stage: "Analyzing folder clusters",
      });

      console.log(`[Job ${job.id}] AI Call 2/3 — clusters...`);
      const clusterAnalysis = await analyzeClusters(grouped);

      // ── Stage 5: Architecture ────────────────────────────────────────────
      await job.updateProgress({
        percent: 90,
        stage: "Generating architecture",
      });

      console.log(`[Job ${job.id}] AI Call 3/3 — architecture...`);
      const architecture = await analyzeArchitecture(
        hubAnalysis,
        clusterAnalysis,
        graph,
      );

      // ── Stage 6: Saving ──────────────────────────────────────────────────
      await job.updateProgress({ percent: 95, stage: "Saving results" });

      await Repo.findByIdAndUpdate(repoId, {
        status: "completed",
        hubAnalysis,
        clusterAnalysis,
        architecture,
        stats: { totalScanned, totalSelected },
        hubContents: hubs.slice(0, 10).map((h) => ({
          // 👈 add this
          file: h.file,
          content: h.content.slice(0, 3000),
        })),
      });

      await job.updateProgress({ percent: 100, stage: "Completed" });
      console.log(`[Job ${job.id}] Done!`);

      return { repoId, status: "completed" };
    } catch (err) {
      console.error(`[Job ${job.id}] Failed:`, err.message);
      await Repo.findByIdAndUpdate(repoId, { status: "failed" });
      throw err;
    } finally {
      if (repoPath) {
        fs.rm(repoPath, { recursive: true, force: true }, (err) => {
          if (err) console.error("Cleanup failed:", err.message);
          else console.log(`[Job ${job.id}] Cleaned up`);
        });
      }
    }
  },
  { connection },
);

repoWorker.on("completed", (job) => console.log(`✅ Job ${job.id} completed`));
repoWorker.on("failed", (job, err) =>
  console.error(`❌ Job ${job.id} failed:`, err.message),
);
