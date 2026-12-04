import type { Incident, ReportContext } from "./client";

export const templates = ["Daily expedition report", "Scientific field journal", "Equipment maintenance report", "Sentinel incident report", "Headquarters briefing"] as const;
export type Template = typeof templates[number];
const line = (label: string, value: unknown) => `${label}: ${value === undefined || value === null || value === "" ? "Not recorded" : String(value)}`;
const object = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const list = (value: unknown): Record<string, unknown>[] => Array.isArray(value) ? value.map(object) : [];

/** A factual draft only; no AI or inferred facts are inserted. */
export function draft(template: Template, context: ReportContext, incident?: Incident): string {
  const expedition = object(context.expedition);
  const mission = object(expedition.mission);
  const readiness = object(expedition.readiness);
  const tasks = list(expedition.tasks);
  const equipment = list(expedition.equipment);
  const events = list(expedition.events ?? mission.events);
  const packet = context.sentinel.packet;
  const common = [
    `# ${template}`, "", "Simulated demonstration data. Review before sharing.",
    line("Snapshot generated", context.generatedAt),
    line("Mission", mission.name), line("Mission ID", mission.id),
    line("Sector", mission.sector), line("Explorer", mission.explorer),
    line("Overall mission day", mission.currentDay), line("Overall mission duration (days)", mission.durationDays),
    line("Excursion duration (days)", mission.excursionDays), "",
  ];
  if (template === "Sentinel incident report") {
    return [...common, "## Recorded incident", incident ? [
      line("Incident ID", incident.id), line("Rule", incident.rule), line("Severity", incident.severity),
      line("Opened", new Date(incident.opened).toISOString()),
      line("Resolved", incident.resolved === null ? "Active" : new Date(incident.resolved).toISOString()),
      line("Evidence", incident.evidence === undefined ? null : JSON.stringify(incident.evidence)),
      line("Reaction", incident.reaction === undefined ? null : JSON.stringify(incident.reaction)),
    ].join("\n") : "No incident selected.", "", "## Current Sentinel reading (simulated)",
      line("Packet", packet.seq), line("Recorded", packet.time ? new Date(Number(packet.time)).toISOString() : null),
      line("Temperature °C", packet.temperature), line("Humidity %", packet.humidity),
      line("Heart rate", packet.heart), line("Battery %", packet.battery),
      line("Radio connected", context.sentinel.radio), line("Reading stale", context.sentinel.stale),
      "No medical conclusion is inferred from these readings."].join("\n");
  }
  if (template === "Equipment maintenance report") return [...common, "## Equipment", ...equipment.map(item =>
    `${item.label ?? item.id}: present=${item.present}, operational=${item.operational}, verified=${item.verified}, charge=${item.charge ?? "not recorded"}`),
    ...(equipment.length ? [] : ["Equipment data unavailable."]), "", "## Verification history",
    ...list(expedition.equipmentVerificationHistory).map(event => `${event.at}: ${event.equipmentId} verified=${event.verified}`),
    "", "## Maintenance tasks", ...tasks.filter(task => task.category === "maintenance").map(task => `${task.label}: ${task.status}; completed=${task.completedAt ?? "not recorded"}`)].join("\n");
  if (template === "Scientific field journal") return [...common, "## Scientific activities",
    ...tasks.filter(task => task.category === "scientific").map(task => `${task.label}: ${task.status}; completed=${task.completedAt ?? "not recorded"}`),
    ...(tasks.some(task => task.category === "scientific") ? [] : ["Scientific task data unavailable."]),
    "", "## Field observations", "Add verified observations here."].join("\n");
  return [...common, "## Mission status", line("Status", mission.status),
    line("Equipment progress %", object(expedition.progress).equipmentPercent ?? expedition.progress),
    line("Task progress %", object(expedition.progress).taskPercent ?? expedition.taskProgress),
    "", "## Departure decision", line("Decision", readiness.decision),
    ...((Array.isArray(readiness.reasons) ? readiness.reasons : ["Readiness data unavailable."]) as string[]).map(reason => `- ${reason}`),
    "", "## Sentinel summary", line("Severity", context.sentinel.severity), line("Operating state", context.sentinel.operating),
    line("Recorded incidents", context.sentinel.incidents.length), "", "## Expedition events",
    ...events.map(event => `${event.at}: ${event.message}`), ...(events.length ? [] : ["No expedition events recorded."])].join("\n");
}
