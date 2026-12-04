import assert from "node:assert/strict";
import test from "node:test";
import { Sentinel } from "../src/features/iot/engine.ts";
import { render, terminalError, thresholdResult } from "../src/features/terminal/adapter.ts";
import { plain, width } from "../src/features/terminal/format.ts";
import { fixtures } from "../src/routes/resources.ts";

const device = new Sentinel(1000);
const state = () => ({ twin: device.snapshot(), mission: fixtures.mission, missionMode: "simulated" });
function bounded(output) {
  for (const line of output.trimEnd().split("\n")) assert.ok(width(line) <= 80, `${width(line)} columns: ${plain(line)}`);
}
test("five screens retain width and shared Sentinel state", () => {
  for (const path of ["/", "/cockpit", "/sante", "/alertes", "/mission"])
    bounded(render(path, state(), "https://a-very-long-production-hostname.example.com/path"));
  assert.match(plain(render("/sante", state(), "http://localhost")), /Scenario: normal/);
  device.change("heat");
  assert.match(plain(render("/sante", state(), "http://localhost")), /Scenario: heat/);
  assert.equal(device.forceHeat(), true);
  const incident = device.snapshot().incidents.at(-1);
  assert.ok(incident);
  assert.match(plain(render("/alertes", state(), "http://localhost")), new RegExp(`#${incident.id} CRITICAL`));
  bounded(render("/alertes", state(), "http://localhost"));
  bounded(thresholdResult(device.snapshot()));
});
test("offline and hostile terminal text stay bounded", () => {
  device.change("loss");
  for (let i = 0; i < 8; i++) device.tick();
  const health = plain(render("/sante", state(), "http://localhost"));
  assert.match(health, /STALE \/ LAST CONFIRMED/);
  bounded(health);
  const error = terminalError("\x1b[31m" + "X".repeat(300));
  assert.doesNotMatch(plain(error), /\x1b/);
  bounded(error);
});
