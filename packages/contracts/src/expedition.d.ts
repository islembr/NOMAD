export interface Equipment {
  id: string; label: string; category: string; required: boolean;
  present: boolean; operational: boolean; charge: number | null;
  verified: boolean; verifiedAt: string | null;
}
export interface EquipmentVerificationEvent {
  equipmentId: string; at: string; verified: boolean; source: "manual";
  reason: "user update" | "presence or condition changed";
}
export interface FieldTask {
  id: string; label: string; category: "scientific" | "maintenance" | "medical" | "operations";
  dueDay: number; completedAt: string | null;
  status: "scheduled" | "completed" | "overdue";
}
export interface MissionEvent { at: string; message: string }
export interface Expedition {
  id: string; name: string; sector: string; explorer: string; purpose: string;
  durationDays: number; currentDay: number; excursionDays: number;
  status: "planning" | "ready" | "active" | "returned" | "completed";
  baseCamp: "occupied" | "remote excursion" | "returned";
  route: string[]; events: MissionEvent[];
}
export interface FieldConditions {
  mode: "simulated"; water: number; food: number; equipmentEnergy: number;
  windKph: number; visibilityKm: number; outlook: string;
  position: string;
}
export interface Readiness { decision: "GO" | "NO-GO"; reasons: string[]; demonstrationOnly: true }
export interface ExpeditionSnapshot {
  mode: "simulated"; mission: Expedition; equipment: Equipment[];
  tasks: FieldTask[]; conditions: FieldConditions; readiness: Readiness;
  progress: number; taskProgress: number;
  hq: { link: string; latestPacket: number; activeRisks: number; vigilance: string };
}
export interface ExpeditionReportSnapshot {
  schemaVersion: 1; generatedAt: string; mode: "simulated";
  mission: Expedition;
  equipment: Equipment[];
  equipmentVerificationHistory: EquipmentVerificationEvent[];
  tasks: FieldTask[];
  conditions: FieldConditions;
  readiness: Readiness;
  progress: { equipmentPercent: number; taskPercent: number };
  sentinel: {
    source: "sentinel"; scenario: import("./sentinel").Scenario;
    severity: import("./sentinel").Severity; operating: import("./sentinel").Twin["operating"];
    radio: boolean; stale: boolean; missed: number; updated: number;
    packet: import("./sentinel").Packet;
    incidents: import("./sentinel").Incident[];
  };
  events: MissionEvent[];
}
