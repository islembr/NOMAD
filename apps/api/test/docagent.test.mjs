import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
import express from "express";
import { Sentinel } from "../src/features/iot/engine.ts";
import { docagentRouter } from "../src/features/docagent/router.ts";

test("DocAgent proxy validates requests and keeps Sentinel report context authoritative", async () => {
  const internal = express(); internal.use(express.json());
  internal.get("/health", (_req, res) => res.json({ status: "ok", provider: "unavailable" }));
  internal.post("/documents/analyze", (_req, res) => res.status(503).json({ detail: "AI provider unavailable" }));
  internal.post("/documents/export", (_req, res) => res.type("text/plain").send("field note"));
  const upstream = internal.listen(0, "127.0.0.1"); await once(upstream, "listening");
  process.env.DOCAGENT_ORIGIN = `http://127.0.0.1:${upstream.address().port}`;
  const sentinel = new Sentinel(1000);
  const app = express(); app.use("/api", docagentRouter(sentinel));
  const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}/api/docagent`;
  try {
    assert.equal((await (await fetch(base + "/health")).json()).provider, "unavailable");
    assert.equal((await (await fetch(base + "/report-context")).json()).expedition, null);
    sentinel.forceHeat();
    const report = await (await fetch(base + "/report-context")).json();
    assert.equal(report.sentinel.packet.seq, sentinel.snapshot().packet.seq);
    assert.deepEqual(report.sentinel.incidents.map(item => item.id), sentinel.snapshot().incidents.map(item => item.id));
    const invalid = await fetch(base + "/upload", { method: "POST", headers: { "x-document-name": "secret.exe", "Content-Type": "application/octet-stream" }, body: "bad" });
    assert.equal(invalid.status, 400);
    const analyze = await fetch(base + "/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "field note" }) });
    assert.equal(analyze.status, 503);
    const file = await fetch(base + "/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "field note", format: "txt" }) });
    assert.equal(file.status, 200);
    assert.equal(await file.text(), "field note");
  } finally {
    server.closeAllConnections(); upstream.closeAllConnections();
    await Promise.all([new Promise(resolve => server.close(resolve)), new Promise(resolve => upstream.close(resolve))]);
    delete process.env.DOCAGENT_ORIGIN;
  }
});
