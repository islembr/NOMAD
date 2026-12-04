import { Router } from "express";
import type { Demo, Resources, Telemetry } from "@nomad/contracts";

export const resources = Router();
function sample(): Telemetry {
  return {
    id: "station-01",
    recordedAt: new Date().toISOString(),
    temperatureC: 28.4,
    windKph: 12,
    elevationM: 842,
  };
}
export const fixtures: Omit<Resources, "telemetry"> = {
  mission: {
    id: "EXP-026",
    name: "Tassili survey",
    sector: "Tassili n’Ajjer",
    explorers: [],
  },
  simulation: { status: "idle" },
  alerts: [],
  checklist: [],
  docagent: [],
};
for (const [key, data] of Object.entries(fixtures)) {
  resources.get("/" + key, (_req, res) => {
    res.json({
      mode: key === "mission" ? "simulated" : "placeholder",
      data,
    } satisfies Demo<typeof data>);
  });
}
function telemetry(): Demo<Telemetry> {
  return { mode: "simulated", data: sample() };
}
resources.get("/telemetry", (_req, res) => res.json(telemetry()));
resources.get("/telemetry/stream", (_req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  const send = () =>
    res.write(
      "event: telemetry\ndata: " + JSON.stringify(telemetry()) + "\n\n",
    );
  send();
  const timer = setInterval(send, 5000);
  res.once("close", () => clearInterval(timer));
});
