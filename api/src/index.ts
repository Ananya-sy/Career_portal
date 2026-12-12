import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./env.js";
import { publicRouter } from "./routes/public.js";
import { adminRouter } from "./routes/admin.js";
import { meRouter } from "./routes/me.js";
import { referralsRouter } from "./routes/referrals.js";
import { errorHandler } from "./lib/http.js";
import { startupCheck } from "./lib/diagnostics.js";

const app = express();
app.set("trust proxy", 1); // Render sits behind a proxy
app.use(helmet());
// Allow the configured frontends plus any localhost port (handy when Next.js moves to 3001).
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || LOCAL.test(origin) || env.corsOrigins.length === 0 || env.corsOrigins.includes(origin)) return cb(null, true);
      console.warn(`[cors] Blocked request from ${origin}. Add it to CORS_ORIGINS in api/.env (or Render).`);
      cb(null, false);
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", publicRouter);
app.use("/api", meRouter);
app.use("/api", referralsRouter);
app.use("/api/admin", adminRouter);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Careers API listening on :${env.port}`);
  void startupCheck();
});
