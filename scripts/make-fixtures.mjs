#!/usr/bin/env node
// Builds the fictional sample PDFs in fixtures/documents/ from fixtures.json.
// Run: npm run fixtures
// Plain PDF written by hand (no extra library): one page, Helvetica text.
// Each file carries a comment line "%ClaimSmart-Fixture: <id>" that the mock AI
// uses to know which document it is reading. Real AI ignores PDF comments.

import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "documents");
const { documents, photos } = JSON.parse(readFileSync(join(dir, "fixtures.json"), "utf8"));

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

// ---------- Placeholder "photos of damage" as PNG (no people, no number plates) ----------
// A PNG is: signature, IHDR (size), IDAT (zlib-compressed pixel rows), IEND.
// Each chunk ends with a CRC-32 checksum, worked out below.

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};

function buildPng(width, height, pixel) {
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3); // first byte: filter type 0 (none)
    for (let x = 0; x < width; x++) row.set(pixel(x, y), 1 + x * 3);
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit, RGB, default compression/filter/interlace
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const SCENES = {
  // A windscreen with a long crack.
  windscreen: (x, y) => {
    const crackY = 150 + Math.round(40 * Math.sin(x / 37)) + (x % 23 < 2 ? 6 : 0);
    if (Math.abs(y - crackY) < 2 && x > 60 && x < 420) return [40, 40, 45];
    return mix([150, 190, 215], [70, 110, 140], y / 320);
  },
  // A dark TV screen with a burn mark.
  tv: (x, y) => {
    const inScreen = x > 60 && x < 420 && y > 40 && y < 260;
    if (!inScreen) return [225, 222, 215];
    const d = Math.hypot(x - 300, y - 120);
    return d < 45 ? mix([110, 70, 40], [20, 20, 25], d / 45) : [20, 20, 25];
  },
  // Blue sky above a roof with missing sheets.
  roof: (x, y) => {
    const roofLine = 140 + Math.abs(x - 240) * 0.3;
    if (y < roofLine) return mix([120, 170, 220], [200, 225, 245], y / 200);
    const missing = x > 260 && x < 360 && y < 230;
    return missing ? [60, 45, 35] : x % 24 < 2 ? [150, 155, 160] : [185, 190, 195];
  },
  // A beige wall with damp patches.
  wall: (x, y) => {
    const d1 = Math.hypot(x - 140, y - 220);
    const d2 = Math.hypot(x - 330, y - 250);
    const damp = Math.max(0, 1 - Math.min(d1 / 90, d2 / 70));
    return mix([232, 220, 196], [140, 115, 80], damp);
  },
};

for (const photo of photos ?? []) {
  writeFileSync(join(dir, photo.file), buildPng(480, 320, SCENES[photo.scene]));
  console.log(`fixtures/documents/${photo.file}`);
}
