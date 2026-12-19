import path from "node:path";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware";
import analyzeRoutes from "./routes/analyze.routes";

const app = express();

app.disable("x-powered-by");
app.use(helmet());

const allowedOrigins =
  env.corsOrigin === "*"
    ? "*"
    : env.corsOrigin
        .split(",")
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "datepe-photo-analyzer-backend",
    visionProvider: env.vision.provider,
  });
});

app.use(
  "/api/downloads",
  express.static(path.resolve(__dirname, "../../dist"), {
    fallthrough: false,
    setHeaders: (res, filePath) => {
      res.setHeader("Content-Type", "application/vnd.android.package-archive");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${path.basename(filePath)}"`
      );
    },
  })
);

app.use("/api", analyzeRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
