import { sensorStatus } from "../../web/src/features/iot/sensor-status.ts";
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import { Sentinel, scenarios } from "../src/features/iot/engine.ts";
import { Risks } from "../src/features/iot/risk.ts";
import { sentinelRouter } from "../src/features/iot/router.ts";
import { resources } from "../src/routes/resources.ts";
const fresh = () => {
  let now = 0;
  return new Sentinel(1000, () => (now += 1000));
};
const step = (d, n) => {
  for (let i = 0; i < n; i++) d.tick();
  return d.snapshot();
};
test("normal packets are sequential, bounded and reproducible", () => {
  const a = fresh(),
    b = fresh();
  const s = step(a, 150);
  assert.deepEqual(s, step(b, 150));
  assert.equal(s.severity, "NORMAL");
  assert.equal(s.packet.seq, 151);
  assert.equal(s.history.length, 120);
});
test("all channels stay within physical model bounds through transitions", () => {
  const d = fresh();
  for (const scenario of scenarios) {
    d.change(scenario);
    for (let i = 0; i < 100; i++) {
      d.tick();
      const p = d.packet;
      for (const [key, min, max] of [
        ["temperature", 15, 48],
        ["humidity", 8, 90],
        ["heart", 45, 185],
        ["movement", 0, 100],
        ["battery", 0, 100],
      ]) {
        if (key === "heart" && p.heart === null) continue;
        assert.ok(p[key] >= min && p[key] <= max, key);
      }
    }
  }
});
for (const [scenario, rule] of [
  ["heat", "Heat"],
  ["exhaustion", "Pulse"],
  ["immobility", "Immobility"],
  ["battery", "Battery"],
  ["sensor", "Pulse sensor"],
  ["loss", "Radio"],
]) {
  test(scenario + " opens one incident and recovers", () => {
    const d = fresh();
    d.change(scenario);
    const s = step(d, 50);
    const alerts = s.incidents.filter((a) => a.rule === rule);
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].resolved, null);
    assert.equal(
      alerts[0].severity,
      scenario === "sensor" ? "WARNING" : "CRITICAL",
    );
    if (alerts[0].domain === "explorer") assert.equal(s.operating, "SOS");
    if (scenario === "battery") assert.equal(s.powerSave, true);
    if (scenario === "sensor") assert.equal(s.packet.heart, null);
    if (scenario === "loss") {
      assert.equal(s.packet.seq, 1);
      assert.equal(s.history.length, 1);
      assert.equal(s.stale, true);
    }
    d.change("recovery");
    const recovered = step(d, 80);
    if (scenario === "battery") {
      assert.equal(recovered.powerSave, true);
      assert.ok(recovered.packet.battery <= s.packet.battery);
      assert.equal(
        recovered.incidents.find((a) => a.rule === "Battery").resolved,
        null,
      );
    } else {
      assert.equal(recovered.severity, "NORMAL");
      assert.ok(recovered.incidents.every((a) => a.resolved > a.opened));
    }
    assert.equal(recovered.stale, false);
  });
}
test("isolated threshold crossings are ignored; escalation and clearance persist", () => {
  const d = fresh(),
    r = new Risks();
  let time = 0;
  function measure(temperature, n = 1) {
    for (let i = 0; i < n; i++)
      r.update({ ...d.packet, temperature }, 0, ++time);
  }
  measure(38);
  measure(27);
  assert.equal(r.severity, "NORMAL");
  measure(38, 2);
  assert.equal(r.severity, "WARNING");
  measure(44, 2);
  assert.equal(r.severity, "CRITICAL");
  measure(27, 3);
  assert.equal(r.severity, "CRITICAL");
  measure(27);
  assert.equal(r.severity, "NORMAL");
  assert.equal(r.incidents.length, 1);
});
test("reset clears alerts and history and restarts the seeded sequence", () => {
  const d = fresh();
  d.change("heat");
  step(d, 50);
  d.reset();
  const s = d.snapshot();
  assert.equal(s.history.length, 1);
  assert.equal(s.packet.seq, 1);
  assert.equal(s.severity, "NORMAL");
  assert.deepEqual(s.incidents, []);
  assert.equal(s.scenario, "normal");
  const b = fresh();
  assert.equal(step(d, 20).packet.temperature, step(b, 20).packet.temperature);
});
test("device owns one timer and stop removes subscribers", async () => {
  const d = new Sentinel(50);
  let count = 0;
  d.listen(() => count++);
  d.start();
  d.start();
  await new Promise((r) => setTimeout(r, 165));
  d.stop();
  assert.ok(count >= 1 && count <= 3);
  const prev = count;
  await new Promise((r) => setTimeout(r, 75));
  assert.equal(count, prev);
  d.tick();
  assert.equal(count, prev);
});
async function api(t) {
  const d = fresh();
  const app = express();
  app.use("/api", sentinelRouter(d), resources);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.closeAllConnections();
    server.close();
    d.stop();
  });
  const url = "http://127.0.0.1:" + server.address().port + "/api";
  return { d, url };
}
test("REST resources preserve legacy envelopes and reject invalid commands", async (t) => {
  const { url } = await api(t);
  for (const key of [
    "mission",
    "telemetry",
    "simulation",
    "alerts",
    "checklist",
    "docagent",
  ]) {
    const res = await fetch(url + "/" + key);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok("mode" in body && "data" in body);
    if (key === "simulation") assert.equal(body.data.status, "idle");
  }
  const post = (scenario) =>
    fetch(url + "/simulation/sentinel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario }),
    });
  assert.equal((await post("invalid")).status, 400);
  for (const scenario of scenarios)
    assert.equal((await (await post(scenario)).json()).scenario, scenario);
  assert.equal((await (await post("reset")).json()).packet.seq, 1);
});
test(
  "two SSE clients receive identical packets, silence on outage and resync on reconnect",
  { timeout: 5000 },
  async (t) => {
    const { d, url } = await api(t);
    async function connect() {
      const ctrl = new AbortController();
      t.after(() => ctrl.abort());
      const res = await fetch(url + "/telemetry/sentinel/stream", {
        signal: ctrl.signal,
      });
      assert.match(res.headers.get("content-type"), /text\/event-stream/);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      return async () => {
        while (!pending.includes("\n\n"))
          pending += (await reader.read()).value;
        const i = pending.indexOf("\n\n");
        const frame = pending.slice(0, i);
        pending = pending.slice(i + 2);
        const [event, data] = frame.split("\n");
        return [event.slice(7), JSON.parse(data.slice(6))];
      };
    }
    const a = await connect(),
      b = await connect();
    assert.deepEqual(await a(), await b());
    const forced = await fetch(url + "/simulation/sentinel/threshold", {
      method: "POST",
    });
    assert.equal(forced.status, 200);
    const expected = await forced.json();
    const one = await a(),
      two = await b();
    assert.deepEqual(one, ["telemetry", expected]);
    assert.deepEqual(one, two);
    assert.equal(expected.operating, "SOS");
    d.tick();
    const packet = await a();
    assert.equal(packet[0], "telemetry");
    assert.deepEqual(packet, await b());
    d.change("loss");
    await a();
    d.tick();
    const status = await a();
    assert.equal(status[0], "status");
    assert.ok(!("packet" in status[1]));
    const c = await connect();
    const snapshot = await c();
    assert.equal(snapshot[0], "snapshot");
    assert.equal(snapshot[1].packet.seq, packet[1].packet.seq);
    d.change("recovery");
    await c();
    d.tick();
    assert.equal((await c())[0], "telemetry");
  },
);

test("forced heat bypasses only heat persistence and deduplicates immediate incidents", () => {
  const d = fresh();
  d.change("sensor");
  d.tick();
  assert.equal(d.forceHeat(), true);
  const s = d.snapshot();
  assert.ok(
    s.packet.temperature > s.limits.heat[1] && s.packet.temperature <= 48,
  );
  assert.equal(s.packet.forcedHeat, true);
  assert.equal(s.operating, "SOS");
  assert.equal(s.incidents.length, 1);
  const [incident] = s.incidents;
  assert.equal(incident.rule, "Heat");
  assert.equal(incident.opened, s.packet.time);
  assert.match(incident.evidence, /Forced demonstration/);
  d.forceHeat();
  assert.equal(d.snapshot().incidents.length, 1);
  assert.equal(d.snapshot().incidents[0].id, incident.id);
  d.tick();
  assert.ok(d.snapshot().incidents.some((a) => a.rule === "Pulse sensor"));
});
test("disconnected threshold commands return conflict without generating telemetry", async (t) => {
  const { d, url } = await api(t);
  const post = () =>
    fetch(url + "/simulation/sentinel/threshold", { method: "POST" });
  d.change("loss");
  const before = d.snapshot();
  assert.equal((await post()).status, 409);
  assert.deepEqual(d.snapshot(), before);
  step(d, 9);
  const outage = d.snapshot();
  assert.equal(outage.operating, "Survey");
  assert.equal(outage.missed, 9);
  assert.equal(outage.incidents[0].rule, "Radio");
  d.change("recovery");
  assert.equal((await post()).status, 409);
  d.tick();
  assert.equal((await post()).status, 200);
});
test("battery never replenishes during recovery, including repeated scenario changes", () => {
  const d = fresh();
  d.change("battery");
  step(d, 5);
  const low = d.packet.battery;
  for (const scenario of [
    "recovery",
    "normal",
    "loss",
    "recovery",
    "battery",
    "recovery",
  ]) {
    d.change(scenario);
    for (let i = 0; i < 20; i++) {
      const last = d.packet.battery;
      d.tick();
      assert.ok(d.packet.battery <= last);
    }
  }
  assert.ok(d.packet.battery < low);
  d.reset();
  assert.equal(d.packet.battery, 90);
});
test("sensor status distinguishes heat, pulse faults and unconfirmed data", () => {
  const d = fresh();
  d.change("sensor");
  step(d, 2);
  d.forceHeat();
  const s = d.snapshot();
  assert.equal(sensorStatus("temperature", s, "Live"), "CRITICAL");
  assert.equal(sensorStatus("heart", s, "Live"), "Sensor fault");
  for (const key of ["humidity", "movement", "battery"])
    assert.equal(sensorStatus(key, s, "Live"), "Normal");
  d.change("loss");
  assert.equal(
    sensorStatus("temperature", d.snapshot(), "Live"),
    "Last confirmed",
  );
  assert.equal(sensorStatus("humidity", s, "Reconnecting"), "Last confirmed");
});
