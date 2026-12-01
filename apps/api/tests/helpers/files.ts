// Tiny fictional files with the right "magic bytes" at the start, so the upload
// check (which reads the content, not the name) recognises them.

export const files = {
  pdf: () =>
    Buffer.from(
      "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n% Demo Glass Fitment (Pty) Ltd: fictional quote\n%%EOF\n",
    ),
  png: () =>
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from([0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
      Buffer.alloc(32),
    ]),
  jpg: () =>
    Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]),
      Buffer.alloc(64),
    ]),
  // Not allowed: a ZIP archive and a Windows program.
  zip: () =>
    Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0]), Buffer.alloc(64)]),
  exe: () => Buffer.concat([Buffer.from("MZ"), Buffer.alloc(128)]),
  /** A PDF just over (or exactly at) a size, for the 10 MB limit tests. */
  pdfOfSize: (bytes: number) => {
    const head = Buffer.from("%PDF-1.4\n");
    return Buffer.concat([head, Buffer.alloc(bytes - head.length, 0x20)]);
  },
};
