import express, { Router } from "express";
import { Sentinel, scenarios } from "./engine.js";
import type { Scenario } from "@nomad/contracts";

export function sentinelRouter(device: Sentinel) {
  const router = Router();
  router.use(
    ["/simulation/sentinel", "/telemetry/sentinel", "/alerts/sentinel"],
    (_req, res, next) => {
      res.set("Cache-Control", "no-store");
      next();
    },
  );
  router.get("/simulation/sentinel", (_req, res) =>
    res.json(device.snapshot()),
  );
  router.get("/telemetry/sentinel", (_req, res) =>
    res.json({
      mode: "simulated",
      data: device.packet,
      stale: device.snapshot().stale,
    }),
  );
  router.get("/alerts/sentinel", (_req, res) =>
    res.json({ mode: "simulated", data: device.snapshot().incidents }),
  );
  router.post("/simulation/sentinel/threshold", (_req, res) => {
    if (!device.forceHeat()) {
      res
        .status(409)
        .json({
          error: "Wearable radio unavailable. Restore telemetry first.",
        });
      return;
    }
    res.json(device.snapshot());
  });
  router.post(
    "/simulation/sentinel",
    express.json({ limit: "2kb" }),
    (req, res) => {
      const action: unknown = req.body?.scenario;
      if (action === "reset") device.reset();
      else if (
        typeof action === "string" &&
        scenarios.includes(action as Scenario)
      )
        device.change(action as Scenario);
      else {
        res.status(400).json({ error: "Unknown Sentinel scenario" });
        return;
      }
      res.json(device.snapshot());
    },
  );
  router.get("/telemetry/sentinel/stream", (_req, res) => {
    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
    let previous = device.packet;
    const send = (event: string, data: unknown) => {
      // Bound queued bytes for stalled clients. EventSource reconnects with a snapshot.
      if (res.writableEnded) return;
      if (res.writableLength > 256 * 1024) {
        res.destroy();
        return;
      }
      res.write("event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n");
    };
    const unsubscribe = device.listen(() => {
      const snapshot = device.snapshot();
      if (device.packet !== previous) {
        previous = device.packet;
        send("telemetry", snapshot);
      } else {
        const { history, packet, ...status } = snapshot;
        void history;
        void packet;
        send("status", status);
      }
    });
    res.once("close", unsubscribe);
    send("snapshot", device.snapshot());
  });
  return router;
}
