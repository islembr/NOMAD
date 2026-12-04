import { Router } from "express";
import type { Sentinel } from "../iot/engine.js";
import { fixtures } from "../../routes/resources.js";
import { render, terminalError, thresholdResult } from "./adapter.js";
import { ExpeditionService } from "../expedition/service.js";
import { safe, screen } from "./format.js";

export function terminalRouter(device: Sentinel, expedition?: ExpeditionService) {
  const router = Router();
  const reply = (res: import("express").Response, status: number, body: string) => res.status(status).set({"Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", Vary: "User-Agent, Accept"}).send(body);
  router.post("/simulation/sentinel/threshold", (req, res, next) => {
    const ua = req.get("user-agent") ?? "";
    const accept = req.get("accept") ?? "";
    if (!/(curl|wget|HTTPie|PowerShell|python-requests)/i.test(ua) && (accept.includes("application/json") || !accept.includes("text/plain"))) return next();
    if (!device.forceHeat()) return reply(res, 409, terminalError("Wearable radio unavailable. Restore telemetry first."));
    return reply(res, 200, thresholdResult(device.snapshot()));
  });
  for (const path of ["/", "/cockpit", "/sante", "/alertes", "/mission", "/checklist", "/carte"]) {
    router.get(path === "/" ? "/terminal" : "/terminal" + path, (req, res) => {
      const host = req.get("x-forwarded-host") ?? req.get("host") ?? "localhost:3000";
      const protocol = req.get("x-forwarded-proto") ?? req.protocol;
      reply(res, 200, render(path, { twin: device.snapshot(), mission: fixtures.mission, missionMode: "simulated", expedition: expedition?.snapshot(device.snapshot()) }, `${protocol}://${host}`));
    });
  }
  router.post("/terminal/threshold", (_req, res) => {
    if (!device.forceHeat()) return reply(res, 409, terminalError("Wearable radio unavailable. Restore telemetry first."));
    return reply(res, 200, thresholdResult(device.snapshot()));
  });
  router.post("/terminal/mission/:action", (req, res) => {
    if (!expedition) return reply(res, 503, terminalError("Mission service unavailable"));
    const action = req.params.action as string;
    if (!expedition.action(action, device.snapshot())) return reply(res, 409, terminalError("Invalid mission transition or NO-GO departure"));
    return reply(res, 200, render("/mission", { twin: device.snapshot(), mission: fixtures.mission, missionMode: "simulated", expedition: expedition.snapshot(device.snapshot()) }, ""));
  });
  router.post("/terminal/tasks/:id/complete", (req, res) => {
    if (!expedition || !expedition.completeTask(req.params.id as string)) return reply(res, 409, terminalError("Unknown or already completed task"));
    return reply(res, 200, screen([`Completed task: ${safe(req.params.id)}`, "Shared mission state updated."]));
  });
  return router;
}
