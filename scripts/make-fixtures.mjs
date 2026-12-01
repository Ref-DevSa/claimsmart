#!/usr/bin/env node
// Builds the fictional sample PDFs in fixtures/documents/ from fixtures.json.
// Run: npm run fixtures
// Plain PDF written by hand (no extra library): one page, Helvetica text.
// Each file carries a comment line "%ClaimSmart-Fixture: <id>" that the mock AI
// uses to know which document it is reading. Real AI ignores PDF comments.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "documents");
const { documents } = JSON.parse(readFileSync(join(dir, "fixtures.json"), "utf8"));

const rand = (cents) =>
  `R ${Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${String(cents % 100).padStart(2, "0")}`;
const date = (iso) => {
  const [y, m, d] = iso.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${d} ${months[Number(m) - 1]} ${y}`;
};
const pdfText = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

function linesFor(doc) {
  if (!doc.truth) {
    return [
      "FICTIONAL DEMO DOCUMENT",
      "",
      "~~ blurry, unreadable scan ~~",
      "",
      "### ## ### #### ##",
    ];
  }
  const t = doc.truth;
  const subtotal = doc.lines.reduce((sum, [, cents]) => sum + cents, 0);
  return [
    "FICTIONAL DEMO DOCUMENT - NOT A REAL BUSINESS",
    "",
    t.supplier,
    "VAT no: 4000000000 (fictional)   Tel: 010 000 0000",
    "",
    `${doc.title}   No. ${doc.id.toUpperCase()}-001`,
    `Date: ${date(t.documentDate)}`,
    `Customer: ${doc.customer}`,
    "",
    `Description: ${t.description}`,
    "",
    ...doc.lines.map(([text, cents]) => `${text}  ${rand(cents)}`),
    "",
    `Subtotal (excl. VAT)  ${rand(subtotal)}`,
    `VAT 15%  ${rand(t.totalAmount - subtotal)}`,
    `TOTAL (incl. VAT)  ${rand(t.totalAmount)}`,
  ];
}

function buildPdf(doc) {
  const text = linesFor(doc)
    .map((line, i) => `${i === 0 ? "" : "T* "}(${pdfText(line)}) Tj`)
    .join("\n");
  const stream = `BT\n/F1 11 Tf\n14 TL\n50 790 Td\n${text}\nET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = `%PDF-1.4\n%ClaimSmart-Fixture: ${doc.id}\n`;
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}

for (const doc of documents) {
  writeFileSync(join(dir, doc.file), buildPdf(doc));
  console.log(`fixtures/documents/${doc.file}`);
}
