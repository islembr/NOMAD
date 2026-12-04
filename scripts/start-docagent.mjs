import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const cwd = join(root, "services", "docagent");
const local = join(cwd, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const python = existsSync(local) ? local : (process.env.DOCAGENT_PYTHON ?? "python3");
const child = spawn(python, ["-m", "uvicorn", "main:app", "--host", process.env.DOCAGENT_BIND ?? "127.0.0.1", "--port", process.env.DOCAGENT_PORT ?? "8000"], { cwd, env: process.env, stdio: "inherit", windowsHide: true });
child.on("error", error => { console.error(`DocAgent startup failed: ${error.message}`); process.exitCode = 1; });
child.on("exit", code => { process.exitCode = code ?? 1; });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { if (child.pid) child.kill(signal); });
