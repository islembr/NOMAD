import express, { Router } from "express";
import type { Sentinel } from "../iot/engine.js";

const MAX_FILE = 10 * 1024 * 1024;
const MAX_TEXT = 100_000;
const actions = new Set(["analyze", "correct", "chat", "restructure", "export"]);

/** Internal FastAPI adapter. Browser traffic reaches this router through Next.js. */
export function docagentRouter(sentinel: Sentinel, getExpeditionReport?: () => unknown) {
  const router = Router();
  const origin = new URL(process.env.DOCAGENT_ORIGIN ?? "http://127.0.0.1:8000").origin;
  async function forward(path: string, body?: BodyInit, headers?: Record<string, string>) {
    return fetch(origin + path, { method: body === undefined ? "GET" : "POST", body, headers,
      signal: AbortSignal.timeout(70_000) });
  }
  function fail(res: express.Response) { return res.status(503).json({ error: "Document service unavailable" }); }
  router.get("/docagent/health", async (_req, res) => {
    try {
      const response = await forward("/health");
      if (!response.ok) return fail(res);
      return res.json(await response.json());
    } catch { return fail(res); }
  });
  router.get("/docagent/report-context", (_req, res) => {
    const twin = sentinel.snapshot();
    res.set("Cache-Control", "no-store");
    return res.json({ mode: "simulated", generatedAt: new Date().toISOString(),
      expedition: getExpeditionReport?.() ?? null,
      sentinel: { severity: twin.severity, operating: twin.operating, radio: twin.radio,
        stale: twin.stale, packet: twin.packet, incidents: twin.incidents } });
  });
  router.post("/docagent/upload", express.raw({ type: () => true, limit: MAX_FILE }), async (req, res) => {
    const filename = req.header("x-document-name") ?? "";
    if (!/^[\w .()-]+\.(pdf|docx|txt)$/i.test(filename) || !Buffer.isBuffer(req.body) || !req.body.length)
      return res.status(400).json({ error: "Choose a nonempty PDF, DOCX or TXT file (maximum 10 MB)" });
    try {
      const response = await forward("/documents/upload-raw", new Uint8Array(req.body),
        { "Content-Type": "application/octet-stream", "x-document-name": filename });
      return res.status(response.status).json(await response.json());
    } catch { return fail(res); }
  });
  router.post("/docagent/:action", express.json({ limit: "120kb" }), async (req, res) => {
    const action = req.params.action as string;
    if (!actions.has(action)) return res.status(404).json({ error: "Unknown document action" });
    const text = req.body?.text;
    if (typeof text !== "string" || !text.trim() || text.length > MAX_TEXT)
      return res.status(400).json({ error: "Document text must contain 1 to 100000 characters" });
    if (action === "correct" && (typeof req.body.instruction !== "string" || !req.body.instruction.trim() || req.body.instruction.length > 2000))
      return res.status(400).json({ error: "A correction instruction is required" });
    if (action === "chat" && (typeof req.body.question !== "string" || !req.body.question.trim() || req.body.question.length > 2000 || !Array.isArray(req.body.history) || req.body.history.length > 10))
      return res.status(400).json({ error: "A question and bounded history are required" });
    if (action === "export" && !["txt", "docx", "pdf"].includes(req.body.format))
      return res.status(400).json({ error: "Unsupported export format" });
    try {
      const response = await forward("/documents/" + action, JSON.stringify(req.body), { "Content-Type": "application/json" });
      if (action === "export" && response.ok) {
        res.set("Content-Type", response.headers.get("content-type") ?? "application/octet-stream");
        res.set("Content-Disposition", `attachment; filename="nomad-report.${req.body.format}"`);
        return res.status(response.status).send(Buffer.from(await response.arrayBuffer()));
      }
      return res.status(response.status).json(await response.json());
    } catch { return fail(res); }
  });
  return router;
}
