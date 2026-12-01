#!/usr/bin/env node
// Secret scan (plan Section 4.3, test T-SETUP-3).
// Usage: node scripts/scan-secrets.mjs            -> scans every file Git would commit
//        node scripts/scan-secrets.mjs <files...>  -> scans only those files
// Exits with 1 and lists each finding if anything looks like a secret.
// To allow a line on purpose, end it with the comment: scan-secrets-ignore

import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const RULES = [
  { name: "Azure storage account key", pattern: /AccountKey=[A-Za-z0-9+/=]{20,}/ },
  { name: "Shared access signature", pattern: /[?&]sig=[A-Za-z0-9%+/=]{20,}/ },
  {
    name: "Connection string with a password",
    pattern: /mongodb(\+srv)?:\/\/[^:\s/]+:[^@\s]{8,}@/,
  },
  { name: "Private key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "Application Insights key", pattern: /InstrumentationKey=[0-9a-f-]{36}/i },
  {
    name: "Key, secret, password or token value",
    pattern:
      /(api[_-]?key|secret|password|passwd|token|client[_-]?secret)["']?\s*[:=]\s*["'][^"'\s]{20,}["']/i,
  },
];

const SKIP = [/^package-lock\.json$/, /\.(png|jpe?g|gif|pdf|ico|woff2?|ttf)$/i, /^design\//];

function filesToScan() {
  const args = process.argv.slice(2);
  if (args.length > 0) return args;
  const output = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
    encoding: "utf8",
  });
  return output.split("\n").filter(Boolean);
}

const findings = [];
for (const file of filesToScan()) {
  const normalised = file.replace(/\\/g, "/");
  if (SKIP.some((re) => re.test(normalised))) continue;
  let text;
  try {
    if (!statSync(file).isFile()) continue;
    text = readFileSync(file, "utf8");
  } catch {
    continue; // deleted or unreadable files cannot leak anything
  }
  text.split(/\r?\n/).forEach((line, index) => {
    if (line.includes("scan-secrets-ignore")) return;
    for (const rule of RULES) {
      if (rule.pattern.test(line)) findings.push(`${normalised}:${index + 1}  ${rule.name}`);
    }
  });
}

if (findings.length > 0) {
  console.error("Possible secret found. Remove it before committing:");
  for (const finding of findings) console.error(`  ${finding}`);
  process.exit(1);
}
console.log("Secret scan passed: no secrets found.");
