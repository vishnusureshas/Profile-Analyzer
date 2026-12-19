import multer from "multer";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { isAllowedImageMimeType } from "../utils/image";

const storage = multer.memoryStorage();

export const uploadSingleImage = multer({
  storage,
  limits: {
    fileSize: env.maxUploadBytes,
    files: 1,
    fields: 5,
  },
  fileFilter: (_req, file, callback) => {
    if (!isAllowedImageMimeType(file.mimetype)) {
      callback(
        new AppError(
          415,
          "Unsupported image type. Please upload a JPEG, PNG, or WebP image.",
          "UNSUPPORTED_IMAGE_TYPE"
        )
      );
      return;
    }
    callback(null, true);
  },
}).single("image");
