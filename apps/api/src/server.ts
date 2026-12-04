import { Sentinel } from "./features/iot/engine.js";
import { sentinelRouter } from "./features/iot/router.js";
import cors from "cors";
import express from "express";
import type { Health } from "@nomad/contracts";
import { resources } from "./routes/resources.js";
import { terminalRouter } from "./features/terminal/router.js";
import { ExpeditionService } from "./features/expedition/service.js";
import { expeditionRouter } from "./features/expedition/router.js";
import { docagentRouter } from "./features/docagent/router.js";

const app = express();
const origins = (
  process.env.CORS_ORIGINS ?? "http://localhost:3000,http://127.0.0.1:3000"
)
  .split(",")
  .map((origin) => origin.trim());
app.use(cors({ origin: origins }));
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", service: "nomad-api" } satisfies Health),
);
const sentinel = new Sentinel(Number(process.env.SENTINEL_INTERVAL_MS ?? 1000));
const expedition = new ExpeditionService();
app.use("/api", terminalRouter(sentinel, expedition));
app.use("/api", sentinelRouter(sentinel));
app.use("/api", expeditionRouter(expedition, sentinel));
app.use("/api", docagentRouter(sentinel, () => expedition.reportSnapshot(sentinel.snapshot())));
app.use("/api", resources);
app.use((_req, res) => res.status(404).json({ error: "Resource not found" }));
const port = Number(process.env.API_PORT ?? 4000);
const server = app.listen(port, () =>
  console.log(`NOMAD API listening on port ${port}`),
);

sentinel.start();
function shutdown() {
  sentinel.stop();
  server.close();
  server.closeAllConnections();
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
