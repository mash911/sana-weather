import { openSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "..");

const out = openSync(path.join(workspaceRoot, "next-detached.log"), "a");
const err = openSync(path.join(workspaceRoot, "next-detached.err.log"), "a");

const child = spawn(
  "C:\\Users\\digimedia-11\\AppData\\Local\\OpenAI\\Codex\\bin\\node.exe",
  ["node_modules/next/dist/bin/next", "dev", "-p", "3000"],
  {
    cwd: workspaceRoot,
    detached: true,
    stdio: ["ignore", out, err],
    windowsHide: true
  }
);

child.unref();

console.log(`started:${child.pid}`);
