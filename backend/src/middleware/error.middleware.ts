import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";

type ErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

function send(res: Response, status: number, body: ErrorBody): void {
  res.status(status).json(body);
}

export function notFoundHandler(req: Request, res: Response): void {
  send(res, 404, {
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} was not found.`,
    },
  });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const httpError = error as { status?: unknown; type?: unknown } | null;

  if (
    error instanceof SyntaxError &&
    httpError?.status === 400 &&
    httpError.type === "entity.parse.failed"
  ) {
    send(res, 400, {
      error: {
        code: "INVALID_JSON",
        message: "The request body is not valid JSON.",
      },
    });
    return;
  }

  if (httpError?.status === 413 && httpError.type === "entity.too.large") {
    send(res, 413, {
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "The request body is too large.",
      },
    });
    return;
  }

  if (error instanceof AppError) {
    send(res, error.statusCode, {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    });
    return;
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      send(res, 413, {
        error: {
          code: "FILE_TOO_LARGE",
          message: "The image is too large. Please upload a smaller photo.",
        },
      });
      return;
    }

    send(res, 400, {
      error: {
        code: "UPLOAD_ERROR",
        message: error.message,
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    send(res, 400, {
      error: {
        code: "VALIDATION_ERROR",
        message: "The request could not be validated.",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
    return;
  }

  console.error("Unhandled error:", error);
  send(res, 500, {
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong while analysing the photo.",
    },
  });
}
