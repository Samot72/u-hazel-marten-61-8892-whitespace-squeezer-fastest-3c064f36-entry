# Eager-Space Byte Squeezer

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/Samot72/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36-entry/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/Samot72/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36-entry/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

Fastest Node 22 whitespace normalizer: collapses every run of spaces/tabs
to one space, trims each line, and preserves line structure and every
other byte exactly (UTF-8, BOM, VT/FF and Unicode spaces included).

## How it works

- One in-place pass over the raw bytes of the input `Buffer`; the output
  is never longer than the input, so no second buffer is allocated and
  nothing is decoded to a string.
- The separator space is written eagerly when a blank run starts after
  content, and taken back if a newline or EOF follows. The byte before
  the write cursor is the whole state, so runs collapse and line edges
  trim with no per-line bookkeeping and no regex.
- Large files dominated by long blank runs (padded tables, giant runs)
  are detected from a 64 KiB sample and take a span mode that skips each
  blank run and copies each word span in tight inner loops; short-word
  and mixed text takes the plain byte loop, which measured faster there.
  SWAR chunk checks, regex replaces, `indexOf` span copying and a
  clean-file precheck were all benchmarked and lost to this pairing on
  practice-shaped and synthetic hidden-test-shaped inputs.
- `package.json` pins `type: module` so Node parses `main.ts` as ESM on
  the first pass instead of reparsing it on every run.

## How to run

```sh
node main.ts
```

Reads the single file in `/input` (or `$MAKEFUN_INPUT_DIR`) and writes
the normalized bytes to the matching `.out` file in `/output` (or
`$MAKEFUN_OUTPUT_DIR`). Standard library only, no network, deterministic.

Verified byte-for-byte against all six public examples in the kit
(including the 2.8 MB practice file and the 400 KB long-runs file) and
against an independent oracle on 310 fuzz cases (empty files, BOM,
Unicode spaces, VT/FF, 200,000-blank runs, span-mode tables).

## License

MIT, see `LICENSE`.
