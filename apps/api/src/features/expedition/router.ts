import express, { Router } from "express";
import type { Sentinel } from "../iot/engine.js";
import { ExpeditionService } from "./service.js";

export function expeditionRouter(service: ExpeditionService, sentinel: Sentinel) {
  const router = Router();
  router.use("/expedition", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
  const snapshot = () => service.snapshot(sentinel.snapshot());
  router.get("/expedition", (_req, res) => res.json(snapshot()));
  router.get("/expedition/report-snapshot", (_req, res) => res.json(service.reportSnapshot(sentinel.snapshot())));
  router.get("/mission", (_req, res) => res.json({ mode: "simulated", data: snapshot().mission }));
  router.get("/checklist", (_req, res) => res.json({ mode: "simulated", data: snapshot().equipment }));
  router.get("/expedition/stream", (_req, res) => {
    res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" }); res.flushHeaders();
    const send = () => { if (!res.writableEnded) res.write("event: expedition\ndata: " + JSON.stringify(snapshot()) + "\n\n"); };
    const unlisten = service.listen(send); const unlistenSentinel = sentinel.listen(send);
    res.once("close", () => { unlisten(); unlistenSentinel(); }); send();
  });
  router.patch("/expedition/equipment/:id", express.json({ limit: "2kb" }), (req, res) => {
    const body: unknown = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) return res.status(400).json({ error: "Expected equipment fields" });
    const patch = body as Record<string, unknown>, keys = Object.keys(patch);
    if (!keys.length || keys.some(k => !["present", "operational", "verified", "charge"].includes(k)) ||
      keys.some(k => k === "charge" ? patch[k] !== null && (typeof patch[k] !== "number" || !Number.isFinite(patch[k]) || patch[k] < 0 || patch[k] > 100) : typeof patch[k] !== "boolean")) return res.status(400).json({ error: "Invalid equipment update" });
    if (!service.updateEquipment(req.params.id as string, patch)) return res.status(404).json({ error: "Equipment not found" });
    return res.json(snapshot());
  });
  router.post("/expedition/tasks/:id/complete", (_req, res) => {
    if (!service.completeTask(_req.params.id as string)) return res.status(409).json({ error: "Task unknown or already complete" });
    return res.json(snapshot());
  });
  router.post("/expedition/mission/:action", (req, res) => {
    const action = req.params.action as string;
    if (!["prepare", "depart", "return", "complete"].includes(action)) return res.status(404).json({ error: "Unknown mission action" });
    if (!service.action(action, sentinel.snapshot())) return res.status(409).json({ error: "Invalid transition or departure not ready", readiness: snapshot().readiness });
    return res.json(snapshot());
  });
  router.patch("/expedition/conditions", express.json({ limit: "2kb" }), (req, res) => {
    const body: unknown = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) return res.status(400).json({ error: "Expected simulated conditions" });
    const patch = body as Record<string, unknown>, numeric = ["water", "food", "equipmentEnergy", "windKph", "visibilityKm"];
    if (!Object.keys(patch).length || Object.keys(patch).some(k => !numeric.includes(k)) || Object.values(patch).some(v => typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100)) return res.status(400).json({ error: "Invalid simulated resource value (0–100)" });
    service.updateConditions(patch); return res.json(snapshot());
  });
  router.patch("/expedition/day", express.json({ limit: "1kb" }), (req, res) => {
    if (!req.body || Object.keys(req.body).length !== 1 || !service.setDay(req.body.day)) return res.status(400).json({ error: "Day must advance within the 121-day demonstration" });
    return res.json(snapshot());
  });
  return router;
}
