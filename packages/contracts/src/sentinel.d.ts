export type Scenario =
  | "normal"
  | "heat"
  | "exhaustion"
  | "immobility"
  | "battery"
  | "sensor"
  | "loss"
  | "recovery";
export type Severity = "NORMAL" | "WARNING" | "CRITICAL";
export interface Packet {
  forcedHeat?: boolean;
  seq: number;
  time: number;
  temperature: number;
  humidity: number;
  heart: number | null;
  movement: number;
  battery: number;
  sensor: "healthy" | "fault";
}
export interface Incident {
  id: number;
  rule: string;
  domain: "explorer" | "device";
  severity: Exclude<Severity, "NORMAL">;
  evidence: string;
  reaction: string;
  message: string;
  opened: number;
  resolved: number | null;
}
export interface Twin {
  mode: "simulated";
  scenario: Scenario;
  severity: Severity;
  operating: "Survey" | "Warning indicator" | "SOS";
  powerSave: boolean;
  stale: boolean;
  radio: boolean;
  missed: number;
  limits: {
    heat: number[];
    pulse: number[];
    still: number[];
    battery: number[];
    lost: number[];
    persist: number;
    clear: number;
  };
  intervalMs: number;
  packet: Packet;
  history: Packet[];
  incidents: Incident[];
  updated: number;
}
