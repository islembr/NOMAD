import type { Equipment, EquipmentVerificationEvent, Expedition, ExpeditionReportSnapshot, ExpeditionSnapshot, FieldConditions, FieldTask, MissionEvent, Readiness, Twin } from "@nomad/contracts";

const seedEquipment: Equipment[] = [
  ["water", "Potable water containers", "Water and food", true, null],
  ["food", "Four-day food supply", "Water and food", true, null],
  ["navigation", "GPS and offline map", "Navigation", true, 90],
  ["satellite", "Satellite phone", "Communication", true, 85],
  ["first-aid", "First-aid kit", "Emergency", true, null],
  ["shelter", "Emergency shelter", "Survival", true, null],
  ["instrument", "Scientific sampling kit", "Scientific instruments", true, null],
  ["charger", "Solar charger", "Energy", true, 80],
  ["sentinel", "Sentinel wearable", "Wearable", true, null],
  ["camera", "Field camera", "Scientific instruments", false, 70],
].map(([id, label, category, required, charge]) => ({ id: String(id), label: String(label), category: String(category), required: Boolean(required), charge: charge as number | null, present: false, operational: false, verified: false, verifiedAt: null }));
const taskSeeds = [
  ["health", "Health assessment", "medical", 1],
  ["solar", "Solar panel maintenance", "maintenance", 2],
  ["wind", "Wind turbine inspection", "maintenance", 2],
  ["sample", "Scientific field sampling", "scientific", 2],
  ["robot", "Robot inspection", "maintenance", 3],
  ["camp", "Camp inspection", "operations", 3],
  ["survival", "Survival system verification", "operations", 4],
] as const;
export class ExpeditionService {
  private mission: Expedition = {
    id: "NAMIB-121", name: "Seul dans le Namib", sector: "Namib Desert, Namibia",
    explorer: "Stéphane Lévin", purpose: "Scientific, medical and technological work during prolonged autonomy in an extreme environment.",
    durationDays: 121, currentDay: 1, excursionDays: 4, status: "planning", baseCamp: "occupied",
    route: ["Base camp", "Field observation zone", "Scientific sampling zone", "Return to base camp"], events: [],
  };
  private equipment = structuredClone(seedEquipment);
  private verificationHistory: EquipmentVerificationEvent[] = [];
  private tasks: FieldTask[] = taskSeeds.map(([id, label, category, dueDay]) => ({ id, label, category, dueDay, completedAt: null, status: "scheduled" }));
  private conditions: FieldConditions = { mode: "simulated", water: 85, food: 80, equipmentEnergy: 92, windKph: 27, visibilityKm: 8, outlook: "Dry and windy (fictional forecast)", position: "Namib field zone (fictional route)" };
  private listeners = new Set<() => void>();
  listen(fn: () => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private changed(message: string) { this.mission.events.push({ at: new Date().toISOString(), message } satisfies MissionEvent); this.listeners.forEach(fn => fn()); }
  snapshot(twin: Twin): ExpeditionSnapshot {
    const equipment = this.equipment.map(item => ({ ...item }));
    const tasks = this.tasks.map(task => ({ ...task, status: task.completedAt ? "completed" as const : task.dueDay < this.mission.currentDay ? "overdue" as const : "scheduled" as const }));
    const reasons: string[] = [];
    for (const item of equipment.filter(item => item.required && (!item.present || !item.operational || !item.verified || (item.charge !== null && item.charge < 25)))) reasons.push(`${item.label}: required equipment not ready`);
    if (this.conditions.water < 50) reasons.push("Water reserve below 50% demonstration minimum");
    if (this.conditions.food < 40) reasons.push("Food reserve below 40% demonstration minimum");
    if (this.conditions.equipmentEnergy < 25) reasons.push("Expedition equipment energy below 25%");
    if (this.conditions.windKph > 45 || this.conditions.visibilityKm < 2) reasons.push("Simulated field weather outside departure limits");
    if (!twin.radio || twin.stale || twin.missed > 0 || Date.now() - twin.packet.time > twin.intervalMs * 3) reasons.push("Sentinel telemetry disconnected or stale");
    if (twin.packet.sensor !== "healthy") reasons.push("Sentinel pulse sensor fault");
    if (twin.packet.battery < 25) reasons.push("Sentinel wearable battery below 25%");
    if (twin.severity === "CRITICAL" || twin.incidents.some(i => i.resolved === null && i.severity === "CRITICAL")) reasons.push("Critical Sentinel risk active");
    const readiness: Readiness = { decision: reasons.length ? "NO-GO" : "GO", reasons, demonstrationOnly: true };
    return { mode: "simulated", mission: structuredClone(this.mission), equipment, tasks, conditions: { ...this.conditions }, readiness,
      progress: Math.round(100 * equipment.filter(i => i.present && i.operational && i.verified).length / equipment.length),
      taskProgress: Math.round(100 * tasks.filter(i => i.completedAt).length / tasks.length),
      hq: { link: twin.radio && !twin.stale ? "connected" : "last confirmed", latestPacket: twin.packet.time, activeRisks: twin.incidents.filter(i => i.resolved === null).length, vigilance: twin.packet.movement < 10 ? "Low activity · demonstration prompt" : "Activity observed · not a medical assessment" } };
  }
  reportSnapshot(twin: Twin): ExpeditionReportSnapshot {
    const current = this.snapshot(twin);
    return {
      schemaVersion: 1, generatedAt: new Date().toISOString(), mode: "simulated",
      mission: current.mission, equipment: current.equipment,
      equipmentVerificationHistory: structuredClone(this.verificationHistory),
      tasks: current.tasks, conditions: current.conditions, readiness: current.readiness,
      progress: { equipmentPercent: current.progress, taskPercent: current.taskProgress },
      sentinel: {
        source: "sentinel", scenario: twin.scenario, severity: twin.severity,
        operating: twin.operating, radio: twin.radio, stale: twin.stale,
        missed: twin.missed, updated: twin.updated, packet: { ...twin.packet },
        incidents: twin.incidents.map(incident => ({ ...incident })),
      },
      events: structuredClone(current.mission.events),
    };
  }
  updateEquipment(id: string, patch: { present?: boolean; operational?: boolean; verified?: boolean; charge?: number | null }) {
    const item = this.equipment.find(i => i.id === id); if (!item) return false;
    const wasVerified = item.verified;
    if (patch.present !== undefined) item.present = patch.present;
    if (patch.operational !== undefined) item.operational = patch.operational;
    if (patch.charge !== undefined) item.charge = patch.charge;
    if (patch.verified !== undefined) { item.verified = patch.verified; item.verifiedAt = patch.verified ? new Date().toISOString() : null; }
    if (!item.present || !item.operational) { item.verified = false; item.verifiedAt = null; }
    if (item.verified !== wasVerified) this.verificationHistory.push({
      equipmentId: item.id, at: new Date().toISOString(), verified: item.verified,
      source: "manual", reason: patch.verified !== undefined ? "user update" : "presence or condition changed",
    });
    this.changed(`Equipment updated: ${item.label} (manual verification)`); return true;
  }
  completeTask(id: string) { const task = this.tasks.find(t => t.id === id); if (!task || task.completedAt) return false; task.completedAt = new Date().toISOString(); this.changed(`Task completed: ${task.label}`); return true; }
  updateConditions(patch: Partial<Omit<FieldConditions, "mode">>) { this.conditions = { ...this.conditions, ...patch }; this.changed("Simulated field resources updated"); }
  setDay(day: number) { if (!Number.isInteger(day) || day < this.mission.currentDay || day > this.mission.durationDays) return false; this.mission.currentDay = day; this.changed(`Simulation advanced to mission day ${day}`); return true; }
  action(action: string, twin: Twin) {
    const status = this.mission.status;
    if (action === "prepare" && status === "planning") { if (this.snapshot(twin).readiness.decision !== "GO") return false; this.mission.status = "ready"; }
    else if (action === "depart" && status === "ready") { if (this.snapshot(twin).readiness.decision !== "GO") return false; this.mission.status = "active"; this.mission.baseCamp = "remote excursion"; }
    else if (action === "return" && status === "active") { this.mission.status = "returned"; this.mission.baseCamp = "returned"; }
    else if (action === "complete" && status === "returned") this.mission.status = "completed";
    else return false;
    this.changed(`Excursion ${action}`); return true;
  }
}
