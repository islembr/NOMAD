import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const doc = join(root, "services", "docagent");
const python = join(doc, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
if (!existsSync(python)) throw new Error("Install the ignored DocAgent virtual environment first");
const apiPort = 4100, docPort = 8100;
const fastapi = spawn(python, ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", String(docPort)],
  { cwd: doc, stdio: "ignore", env: { ...process.env, GEMINI_API_KEY: "" }, windowsHide: true });
const api = spawn(process.execPath, ["dist/server.js"],
  { cwd: join(root, "apps", "api"), stdio: "ignore", env: { ...process.env, API_PORT: String(apiPort), DOCAGENT_ORIGIN: `http://127.0.0.1:${docPort}` }, windowsHide: true });
const base = `http://127.0.0.1:${apiPort}/api`;
async function wait(url) {
  for (let i = 0; i < 60; i++) {
    try { const response = await fetch(url, { signal: AbortSignal.timeout(1000) }); if (response.ok) return; } catch { /* startup */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(`${url} did not start`);
}
try {
  await Promise.all([wait(base + "/health"), wait(`http://127.0.0.1:${docPort}/health`)]);
  const health = await (await fetch(base + "/docagent/health")).json();
  assert.equal(health.provider, "unavailable");
  const upload = await fetch(base + "/docagent/upload", { method: "POST", body: "Namib sample: 42",
    headers: { "Content-Type": "application/octet-stream", "x-document-name": "field-note.txt" } });
  assert.equal(upload.status, 200);
  assert.equal((await upload.json()).text, "Namib sample: 42");
  const threshold = await fetch(base + "/simulation/sentinel/threshold", { method: "POST" });
  assert.equal(threshold.status, 200);
  const twin = await threshold.json();
  const context = await (await fetch(base + "/docagent/report-context")).json();
  assert.equal(context.sentinel.incidents[0].id, twin.incidents[0].id);
  assert.equal(context.expedition, null);
  const ai = await fetch(base + "/docagent/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "Namib sample: 42" }) });
  assert.equal(ai.status, 503);
  for (const format of ["txt", "docx", "pdf"]) {
    const response = await fetch(base + "/docagent/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "Namib sample: 42", format }) });
    assert.equal(response.status, 200);
    assert.ok((await response.arrayBuffer()).byteLength > 0);
  }
  console.log(`Production API/FastAPI smoke passed: extraction, incident #${context.sentinel.incidents[0].id}, provider fallback, TXT/DOCX/PDF export.`);
} finally {
  api.kill(); fastapi.kill();
}
