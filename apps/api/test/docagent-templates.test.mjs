import assert from "node:assert/strict";
import test from "node:test";
import { draft } from "../../web/src/features/docagent/templates.ts";

test("incident draft preserves authoritative incident and packet values", () => {
  const incident = { id: 17, rule: "Heat", severity: "CRITICAL", opened: 1800000000000, resolved: null, evidence: "42 °C", reaction: "SOS" };
  const context = { mode: "simulated", generatedAt: "2026-12-04T00:00:00Z", expedition: null,
    sentinel: { severity: "CRITICAL", operating: "SOS", radio: true, stale: false,
      packet: { seq: 161, time: 1800000000000, temperature: 42, humidity: 19, heart: 100, battery: 70 }, incidents: [incident] } };
  const text = draft("Sentinel incident report", context, incident);
  assert.match(text, /Incident ID: 17/);
  assert.match(text, /Packet: 161/);
  assert.match(text, /Temperature °C: 42/);
  assert.match(text, /Mission: Not recorded/);
  assert.match(text, /No medical conclusion/);
});

test("scientific draft uses classified Phase 3B task completion", () => {
  const context = { mode: "simulated", generatedAt: "2026-12-04T00:00:00Z",
    expedition: { mission: { name: "Seul dans le Namib", currentDay: 2, durationDays: 121, excursionDays: 4 },
      tasks: [{ id: "sample", label: "Scientific field sampling", category: "scientific", status: "completed", completedAt: "2026-12-04T01:00:00Z" }] },
    sentinel: { severity: "NORMAL", operating: "Survey", radio: true, stale: false, packet: {}, incidents: [] } };
  const text = draft("Scientific field journal", context);
  assert.match(text, /Seul dans le Namib/);
  assert.match(text, /Overall mission duration \(days\): 121/);
  assert.match(text, /Scientific field sampling: completed/);
});
