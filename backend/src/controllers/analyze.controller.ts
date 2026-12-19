import type { Request, Response } from "express";
import { buildPhotoAnalysis } from "../services/scoring.service";
import { analyzeImage } from "../services/vision.service";
import { AppError } from "../utils/AppError";
import { validateImageBuffer } from "../utils/image";

export async function analyzePhoto(
  req: Request,
  res: Response
): Promise<void> {
  const file = req.file;

  if (!file) {
    throw new AppError(
      400,
      "No image was uploaded. Send one image file in the 'image' field.",
      "MISSING_IMAGE"
    );
  }

  validateImageBuffer(file.buffer, file.mimetype);

  const observation = await analyzeImage({
    buffer: file.buffer,
    mimeType: file.mimetype,
  });

  const analysis = buildPhotoAnalysis(observation);

  res.status(200).json(analysis);
}
