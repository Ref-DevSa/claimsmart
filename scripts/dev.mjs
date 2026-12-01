#!/usr/bin/env node
// `npm run dev`: starts the API (http://localhost:3001) and the website
// (http://localhost:5180) together, with each line labelled. Ctrl+C stops both.
// Plain Node, so no extra library is needed (plan Rule 17).

import { spawn } from "node:child_process";

const apps = [
  { name: "api", workspace: "@claimsmart/api", colour: "\x1b[36m" },
  { name: "web", workspace: "@claimsmart/web", colour: "\x1b[35m" },
];
const reset = "\x1b[0m";
const children = [];

for (const app of apps) {
  // One command string with shell: true (needed on Windows to run npm). No input
  // stream: `tsx watch` waits on an open stdin and the API never starts.
  const child = spawn(`npm run dev -w ${app.workspace}`, {
    shell: true,
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const label = `${app.colour}[${app.name}]${reset} `;
  const print = (stream) => (chunk) =>
    chunk
      .toString()
      .split(/\r?\n/)
      .filter(Boolean)
      .forEach((line) => stream.write(label + line + "\n"));
  child.stdout.on("data", print(process.stdout));
  child.stderr.on("data", print(process.stderr));
  child.on("exit", (code) => {
    process.stdout.write(`${label}stopped (code ${code})\n`);
    stopAll();
  });
  children.push(child);
}

console.log(
  "\nClaimSmart is starting: website http://localhost:5180  ·  API http://localhost:3001/api/health\n",
);

let stopping = false;
function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (!child.killed) child.kill();
  setTimeout(() => process.exit(0), 500);
}
process.on("SIGINT", stopAll);
process.on("SIGTERM", stopAll);
