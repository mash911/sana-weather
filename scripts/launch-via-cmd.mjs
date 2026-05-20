import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "..");

const command = [
  "/c",
  "start",
  "\"sana-next\"",
  "/min",
  "cmd",
  "/c",
  "\"C:\\Users\\digimedia-11\\AppData\\Local\\OpenAI\\Codex\\bin\\node.exe\" node_modules\\next\\dist\\bin\\next start -p 3000"
];

const child = spawn("cmd.exe", command, {
  cwd: workspaceRoot,
  detached: true,
  stdio: "ignore",
  windowsHide: true
});

child.unref();

console.log(`started:${child.pid}`);
