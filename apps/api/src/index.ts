import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import healthRouter from "./routes/health";
import authRouter from "./routes/auth";
import settingsRouter from "./routes/settings";
import seasonsRouter from "./routes/seasons";
import applicationsRouter from "./routes/applications";
import { errorHandler } from "./middleware/error-handler";

const app = express();
const PORT = parseInt(process.env.PORT ?? "4000", 10);

// ─── Security & parsing ───────────────────────────────────────────────────────

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

// ─── Rate limiting (AI endpoints) ─────────────────────────────────────────────

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many requests", code: "RATE_LIMITED" },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use("/health", healthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/settings", settingsRouter);
app.use("/api/v1/seasons", seasonsRouter);
app.use("/api/v1/applications/parse", aiLimiter);
app.use("/api/v1/applications", applicationsRouter);

// ─── Error handling ───────────────────────────────────────────────────────────

app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
  console.log(
    `Mock AI: ${process.env.ENABLE_MOCK_AI !== "false" ? "ENABLED" : "DISABLED"}`
  );
});

export default app;
