import { Router } from "express";
import type { Sentinel } from "../iot/engine.js";
import { fixtures } from "../../routes/resources.js";
import { render, terminalError, thresholdResult } from "./adapter.js";

export function terminalRouter(device: Sentinel) {
  const router = Router();
  const reply = (res: import("express").Response, status: number, body: string) => res.status(status).set({"Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", Vary: "User-Agent, Accept"}).send(body);
  router.post("/simulation/sentinel/threshold", (req, res, next) => {
    const ua = req.get("user-agent") ?? "";
    const accept = req.get("accept") ?? "";
    if (!/(curl|wget|HTTPie|PowerShell|python-requests)/i.test(ua) && (accept.includes("application/json") || !accept.includes("text/plain"))) return next();
    if (!device.forceHeat()) return reply(res, 409, terminalError("Wearable radio unavailable. Restore telemetry first."));
    return reply(res, 200, thresholdResult(device.snapshot()));
  });
  for (const path of ["/", "/cockpit", "/sante", "/alertes", "/mission"]) {
    router.get(path === "/" ? "/terminal" : "/terminal" + path, (req, res) => {
      const host = req.get("x-forwarded-host") ?? req.get("host") ?? "localhost:3000";
      const protocol = req.get("x-forwarded-proto") ?? req.protocol;
      reply(res, 200, render(path, { twin: device.snapshot(), mission: fixtures.mission, missionMode: "simulated" }, `${protocol}://${host}`));
    });
  }
  router.post("/terminal/threshold", (_req, res) => {
    if (!device.forceHeat()) return reply(res, 409, terminalError("Wearable radio unavailable. Restore telemetry first."));
    return reply(res, 200, thresholdResult(device.snapshot()));
  });
  return router;
}
