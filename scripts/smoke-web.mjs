import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { join } from "node:path";

const root = process.cwd();
const api = spawn(process.execPath, ["dist/server.js"], { cwd: join(root, "apps", "api"),
  env: { ...process.env, API_PORT: "4100", DOCAGENT_ORIGIN: "http://127.0.0.1:8100" }, stdio: "ignore", windowsHide: true });
const web = spawn(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "dev", "-p", "3100"], { cwd: join(root, "apps", "web"),
  env: { ...process.env, API_ORIGIN: "http://127.0.0.1:4100" }, stdio: "ignore", windowsHide: true });
async function wait(url) {
  for (let i = 0; i < 80; i++) {
    try { const response = await fetch(url, { signal: AbortSignal.timeout(1500) }); if (response.ok) return; } catch { /* startup */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error(`${url} did not start`);
}
try {
  await Promise.all([wait("http://127.0.0.1:4100/api/health"), wait("http://127.0.0.1:3100/documents")]);
  const rootUrl = "http://127.0.0.1:3100/";
  const browser = await fetch(rootUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
  const browserHtml = await browser.text();
  assert.match(browser.headers.get("content-type"), /text\/html/);
  assert.match(browserHtml, /NOMAD/);
  const terminal = await fetch(rootUrl, { headers: { "User-Agent": "curl/8.0" } });
  assert.match(terminal.headers.get("content-type"), /text\/plain/);
  assert.match(await terminal.text(), /NOMAD/);
  const documents = await (await fetch("http://127.0.0.1:3100/documents")).text();
  assert.match(documents, /Document workspace/);
  const context = await fetch("http://127.0.0.1:3100/api/docagent/report-context");
  assert.equal(context.status, 200);
  console.log("Development HTTP smoke passed: browser HTML, curl text, Documents page and DocAgent context on one origin.");
} finally { web.kill(); api.kill(); }
