import "./config/env.js";
import express from "express";
import cors from "cors";

import connectDb from "./utils/db.js";
import repoRoutes from "./routes/repoRoutes.js";
import "./queue/worker.js";

const app = express();

app.use(cors());
app.use(express.json());

connectDb();

app.get("/", (req, res) => {
  res.send("Code explainer API running");
});

app.use("/api/repos", repoRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
