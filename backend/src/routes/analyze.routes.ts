import { Router } from "express";
import { analyzePhoto } from "../controllers/analyze.controller";
import { uploadSingleImage } from "../middleware/upload.middleware";

const router = Router();

router.post("/analyze", uploadSingleImage, analyzePhoto);

export default router;
