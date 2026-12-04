/** Timestamps are ISO 8601 UTC. Demo data is identified on every resource response. */
export interface Explorer {
  id: string;
  name: string;
  role: string;
}
export interface Mission {
  id: string;
  name: string;
  sector: string;
  explorers: Explorer[];
}
export interface Telemetry {
  id: string;
  recordedAt: string;
  temperatureC: number;
  windKph: number;
  elevationM: number;
}
export interface Alert {
  id: string;
  severity: "info" | "warning" | "critical";
  message: string;
}
export interface ChecklistItem {
  id: string;
  label: string;
  complete: boolean;
}
export interface Document {
  id: string;
  title: string;
  summary: string;
}
export interface Demo<T> {
  mode: "simulated" | "placeholder";
  data: T;
}
export interface Health {
  status: "ok";
  service: "nomad-api";
}
export interface Resources {
  mission: import("./expedition").Expedition;
  telemetry: Telemetry;
  simulation: { status: "idle" };
  alerts: Alert[];
  checklist: import("./expedition").Equipment[];
  docagent: Document[];
}
export type { Scenario, Severity, Packet, Incident, Twin } from "./sentinel";
export type { Equipment, EquipmentVerificationEvent, FieldTask, MissionEvent, Expedition, FieldConditions, Readiness, ExpeditionSnapshot, ExpeditionReportSnapshot } from "./expedition";
