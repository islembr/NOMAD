import type { Packet, Scenario, Twin } from "@nomad/contracts";
import { limits, Risks } from "./risk.js";
export const scenarios: readonly Scenario[] = [
  "normal",
  "heat",
  "exhaustion",
  "immobility",
  "battery",
  "sensor",
  "loss",
  "recovery",
];
export class Sentinel {
  private timer?: ReturnType<typeof setInterval>;
  private listeners = new Set<() => void>();
  private seed = 26;
  private risks: Risks;
  private missed = 0;
  private pulse = 85;
  private scenario: Scenario = "normal";
  private history: Packet[] = [];
  private stamp = 0;
  constructor(
    readonly intervalMs = 1000,
    private clock = Date.now,
    private thresholds = limits,
  ) {
    if (!Number.isInteger(intervalMs) || intervalMs < 50 || intervalMs > 60000)
      throw Error("SENTINEL_INTERVAL_MS must be 50–60000");
    this.risks = new Risks(thresholds);
    this.reset();
  }
  reset() {
    this.seed = 26;
    this.risks = new Risks(this.thresholds);
    this.missed = 0;
    this.pulse = 85;
    this.scenario = "normal";
    this.stamp = this.clock();
    this.history = [
      {
        seq: 1,
        time: this.stamp,
        temperature: 27,
        humidity: 42,
        heart: 85,
        movement: 38,
        battery: 90,
        sensor: "healthy",
      },
    ];
    this.notify();
  }
  forceHeat() {
    if (this.scenario === "loss" || this.missed > 0) return false;
    this.stamp = this.clock();
    this.record({
      ...this.packet,
      seq: this.packet.seq + 1,
      time: this.stamp,
      forcedHeat: true,
      temperature: Math.max(
        this.packet.temperature,
        this.thresholds.heat[1] + 1,
      ),
    });
    this.risks.update(this.packet, 0, this.stamp, true);
    this.notify();
    return true;
  }
  private record(packet: Packet) {
    this.history.push(packet);
    if (this.history.length > 120) this.history.shift();
  }
  change(s: Scenario) {
    this.scenario = s;
    this.notify();
  }
  start() {
    this.timer ??= setInterval(() => this.tick(), this.intervalMs);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
    this.listeners.clear();
  }
  listen(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private notify() {
    for (const fn of this.listeners) fn();
  }
  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  get packet() {
    return this.history[this.history.length - 1];
  }
  tick() {
    const s = this.scenario,
      p = this.packet;
    this.stamp = this.clock();
    if (s === "loss") {
      this.missed++;
    } else {
      this.missed = 0;
      const follow = (
        value: number,
        target: number,
        speed: number,
        noise: number,
        min: number,
        max: number,
      ) =>
        Math.round(
          10 *
            Math.max(
              min,
              Math.min(
                max,
                value +
                  (target - value) * speed +
                  (this.random() - 0.5) * noise,
              ),
            ),
        ) / 10;
      const temperature = follow(
        p.temperature,
        s === "heat" ? 45 : 27,
        0.17,
        0.4,
        15,
        48,
      );
      const movement = follow(
        p.movement,
        s === "immobility" ? 0 : s === "exhaustion" ? 96 : 38,
        0.28,
        1,
        0,
        100,
      );
      this.pulse = follow(
        this.pulse,
        57 +
          movement * 0.8 +
          Math.max(0, temperature - 27) * 2 +
          (s === "exhaustion" ? 26 : 0),
        0.24,
        1,
        45,
        185,
      );
      const battery =
        s === "battery"
          ? Math.min(p.battery, follow(p.battery, 7, 0.19, 0, 0, 100))
          : Math.max(
              0,
              Math.round((p.battery - (p.battery <= 25 ? 0.01 : 0.03)) * 100) /
                100,
            );
      this.record({
        seq: p.seq + 1,
        time: this.stamp,
        temperature,
        humidity: follow(
          p.humidity,
          42 - (temperature - 27) * 1.4,
          0.18,
          0.5,
          8,
          90,
        ),
        movement,
        battery,
        heart: s === "sensor" ? null : Math.round(this.pulse),
        sensor: s === "sensor" ? "fault" : "healthy",
      });
    }
    this.risks.update(this.packet, this.missed, this.stamp);
    this.notify();
  }
  snapshot(): Twin {
    const severity = this.risks.severity;
    const active = this.risks.incidents.filter((i) => i.resolved === null);
    return {
      mode: "simulated",
      scenario: this.scenario,
      severity,
      operating: active.some(
        (i) => i.domain === "explorer" && i.severity === "CRITICAL",
      )
        ? "SOS"
        : active.some((i) => i.rule !== "Radio")
          ? "Warning indicator"
          : "Survey",
      powerSave: active.some((i) => i.rule === "Battery"),
      stale: this.missed >= this.thresholds.lost[0],
      radio: this.scenario !== "loss",
      missed: this.missed,
      limits: this.thresholds,
      intervalMs: this.intervalMs,
      packet: this.packet,
      history: this.history.slice(),
      incidents: this.risks.incidents.map((i) => ({ ...i })),
      updated: this.stamp,
    };
  }
}
