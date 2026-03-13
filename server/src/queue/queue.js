// src/queue/queue.js
import { Queue } from "bullmq";

const connection = {
  host: "localhost",
  port: 6379,
};

export const repoQueue = new Queue("repoQueue", { connection });
