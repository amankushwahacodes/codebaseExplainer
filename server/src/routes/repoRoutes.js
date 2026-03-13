import express from "express";
import { analyzeRepo, getResult, getStatus, chatRepo } from "../controllers/repoController.js";

const router = express.Router();


router.post("/analyze", analyzeRepo);
router.get("/result/:jobId", getResult);
router.get("/status/:jobId", getStatus);
router.post("/chat", chatRepo);  

export default router;
