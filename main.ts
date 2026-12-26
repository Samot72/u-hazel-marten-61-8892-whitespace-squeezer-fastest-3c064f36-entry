// Whitespace Squeezer: one in-place pass over the raw bytes.
//
// Only space (32) and tab (9) are blanks and only LF (10) ends a line;
// every other byte -- UTF-8 continuation bytes, BOM, VT, FF, Unicode
// spaces -- is ordinary content and is copied unchanged. The output is
// never longer than the input, so compaction happens in the same Buffer
// with a write cursor that never passes the read cursor.
//
// The separator space is written eagerly when a blank run starts after
// content on a line, and taken back if a newline (or EOF) follows it.
// That makes the byte before the write cursor the whole state: a blank
// after a space or a newline (or at offset 0) writes nothing, so runs
// collapse and line edges trim with no per-line bookkeeping.
//
// Files dominated by long blank runs (padded tables, giant runs) take a
// span mode that skips each blank run in a tight inner loop and copies
// each word span in another; everything else takes the plain byte loop,
// which wins when words and runs are short. A 64 KiB sample picks the
// mode for large files; small files go straight to the byte loop.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// package.json pins type=module so Node parses this file as ESM on the
// first pass instead of detecting the syntax and reparsing it per run.
const env = process.env;
const inDir = env.MAKEFUN_INPUT_DIR || "/input";
const outDir = env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const b = readFileSync(inDir + "/" + name);
const n = b.length;
let w = 0;

let spanMode = false;
if (n > 262144) {
  const sample = 65536;
  let blanks = 0;
  let runs = 0;
  let lines = 0;
  let prevBlank = 0;
  for (let r = 0; r < sample; r++) {
    const c = b[r];
    if (c === 32 || c === 9) {
      blanks++;
      if (prevBlank === 0) runs++;
      prevBlank = 1;
    } else {
      prevBlank = 0;
      if (c === 10) lines++;
    }
  }
  spanMode = blanks > sample * 0.35 && blanks > runs * 4 && sample > (lines + 1) * 30;
}

if (spanMode) {
  let r = 0;
  while (r < n) {
    const c = b[r];
    if (c > 32) {
      do b[w++] = b[r++];
      while (r < n && b[r] > 32);
    } else if (c === 32 || c === 9) {
      if (w > 0) {
        const p = b[w - 1];
        if (p !== 32 && p !== 10) b[w++] = 32;
      }
      do r++;
      while (r < n && (b[r] === 32 || b[r] === 9));
    } else if (c === 10) {
      if (w > 0 && b[w - 1] === 32) w--;
      b[w++] = 10;
      r++;
    } else {
      b[w++] = c;
      r++;
    }
  }
} else {
  for (let r = 0; r < n; r++) {
    const c = b[r];
    if (c > 32) {
      b[w++] = c;
    } else if (c === 32 || c === 9) {
      if (w > 0) {
        const p = b[w - 1];
        if (p !== 32 && p !== 10) b[w++] = 32;
      }
    } else if (c === 10) {
      if (w > 0 && b[w - 1] === 32) w--;
      b[w++] = 10;
    } else {
      b[w++] = c;
    }
  }
}
if (w > 0 && b[w - 1] === 32) w--;

writeFileSync(outDir + "/" + name.slice(0, -3) + ".out", w === n ? b : b.subarray(0, w));
