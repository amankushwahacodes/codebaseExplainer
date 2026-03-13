import simpleGit from "simple-git";
import path from "path";
import fs from "fs";

const TEMP_DIR = "temp-repos";
const CLONE_TIMEOUT_MS = 30000; // 30 seconds

export const cloneRepo = async (repoUrl, folderName) => {
  const localPath = path.join(TEMP_DIR, folderName);

  // ensure temp dir exists
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }

  // prevent overwrite if folder already exists
  if (fs.existsSync(localPath)) {
    throw new Error(`Clone target already exists: ${localPath}`);
  }

  // validate it's a github url before cloning
  if (!repoUrl.startsWith("https://github.com/")) {
    throw new Error("Only public GitHub URLs are supported");
  }

  const git = simpleGit();

  try {
    await Promise.race([
      git.clone(repoUrl, localPath, ["--depth", "1"]),
      timeout(CLONE_TIMEOUT_MS),
    ]);

    return localPath;

  } catch (error) {
    // clean up partial clone if it failed midway
    if (fs.existsSync(localPath)) {
      fs.rmSync(localPath, { recursive: true, force: true });
    }

    throw new Error(`Clone failed: ${error.message}`);
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const timeout = (ms) =>
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Clone timed out after ${ms}ms`)), ms)
  );
