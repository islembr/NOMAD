import cors from "cors";
import express from "express";
import type { Health } from "@nomad/contracts";
import { resources } from "./routes/resources.js";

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
app.get("/api/terminal", (_req, res) =>
  res
    .type("text/plain")
    .send(
      "NOMAD | Expedition console\nTerminal challenge placeholder.\nHealth: /api/health\n",
    ),
);
app.use("/api", resources);
app.use((_req, res) => res.status(404).json({ error: "Resource not found" }));
const port = Number(process.env.API_PORT ?? 4000);
app.listen(port, () => console.log(`NOMAD API listening on port ${port}`));
