import { readFileSync } from "node:fs";

// The fictional sample documents in fixtures/documents/ (npm run fixtures).
const dir = new URL("../../../../fixtures/documents/", import.meta.url);

export function readFixture(file: string): Buffer {
  return readFileSync(new URL(file, dir));
}
