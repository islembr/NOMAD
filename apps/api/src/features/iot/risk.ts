import type { Incident, Packet, Severity } from "@nomad/contracts";
export const limits = {
  heat: [36, 41],
  pulse: [123, 149],
  still: [5, 10],
  battery: [25, 12],
  lost: [3, 7],
  persist: 2,
  clear: 4,
};
type Level = 0 | 1 | 2;
const above = (v: number, [warn, crit]: number[]): Level =>
  v >= crit ? 2 : v >= warn ? 1 : 0;
export class Risks {
  incidents: Incident[] = [];
  private counters = new Map<string, { level: Level; count: number }>();
  private id = 0;
  private still = 0;
  constructor(private thresholds = limits) {}
  update(p: Packet, missed: number, now: number, forcedHeat = false) {
    const t = this.thresholds;
    const assess = (
      rule: string,
      domain: Incident["domain"],
      level: Level,
      message: string,
      trigger: string,
    ) => {
      if (forcedHeat && rule !== "Heat") return;
      const last = this.counters.get(rule);
      const count = last?.level === level ? last.count + 1 : 1;
      this.counters.set(rule, { level, count });
      const active = this.incidents.find(
        (a) => a.rule === rule && a.resolved === null,
      );
      if (level === 0) {
        if (active && count >= t.clear) active.resolved = now;
        return;
      }
      const immediate = forcedHeat && rule === "Heat" && level === 2;
      if (!immediate && count < t.persist) return;
      const evidence =
        trigger +
        (immediate
          ? " · Forced demonstration, immediate evaluation"
          : " · " + count + " consecutive evaluations");
      const reaction =
        rule === "Radio"
          ? "Gateway link warning"
          : rule === "Battery"
            ? "Power saving and warning indicator"
            : domain === "explorer" && level === 2
              ? "SOS"
              : "Warning indicator";
      const severity = level === 2 ? "CRITICAL" : "WARNING";
      if (active) {
        if (level === 2 && (active.severity !== severity || immediate)) {
          Object.assign(active, { severity, evidence, reaction });
        }
        return;
      }
      this.incidents.unshift({
        id: ++this.id,
        rule,
        domain,
        severity,
        message,
        evidence,
        reaction,
        opened: now,
        resolved: null,
      });
      // Evict only closed incidents so long-running faults always remain visible.
      if (this.incidents.length > 60) {
        const index = this.incidents
          .map((a) => a.resolved !== null)
          .lastIndexOf(true);
        if (index >= 0) this.incidents.splice(index, 1);
      }
    };
    assess(
      "Radio",
      "device",
      above(missed, t.lost),
      "Expected wearable packets missed.",
      `${missed} missed packets ≥ ${t.lost[missed >= t.lost[1] ? 1 : 0]}`,
    );
    if (missed) return;
    if (!forcedHeat) this.still = p.movement < 5 ? this.still + 1 : 0;
    assess(
      "Heat",
      "explorer",
      above(p.temperature, t.heat),
      "Ambient temperature exceeds the demo heat threshold.",
      `${p.temperature} °C ≥ ${t.heat[p.temperature >= t.heat[1] ? 1 : 0]} °C`,
    );
    if (p.heart !== null)
      assess(
        "Pulse",
        "explorer",
        above(p.heart, t.pulse),
        "Elevated pulse persisted across measurements.",
        `${p.heart} bpm ≥ ${t.pulse[p.heart >= t.pulse[1] ? 1 : 0]} bpm`,
      );
    assess(
      "Immobility",
      "explorer",
      above(this.still, t.still),
      "Movement remained below 5% for consecutive packets.",
      `${p.movement}% movement < 5% for ${this.still} packets (limit ${t.still[this.still >= t.still[1] ? 1 : 0]})`,
    );
    assess(
      "Battery",
      "device",
      p.battery <= t.battery[1] ? 2 : p.battery <= t.battery[0] ? 1 : 0,
      "Battery reserve below the demonstration threshold.",
      `${p.battery}% ≤ ${t.battery[p.battery <= t.battery[1] ? 1 : 0]}%`,
    );
    assess(
      "Pulse sensor",
      "device",
      p.sensor === "fault" ? 1 : 0,
      "Optical pulse sensor is returning invalid samples.",
      "Pulse unavailable · optical fault detected",
    );
  }
  get severity(): Severity {
    const active = this.incidents.filter((i) => i.resolved === null);
    return active.some((i) => i.severity === "CRITICAL")
      ? "CRITICAL"
      : active.length
        ? "WARNING"
        : "NORMAL";
  }
}
