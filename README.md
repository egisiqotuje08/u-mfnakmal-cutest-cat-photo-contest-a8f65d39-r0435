# Cutest Cat Photo Contest — Nose Bubble

[![make.fun](https://make.fun/badge/u-mfnakmal-cutest-cat-photo-contest-a8f65d39.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39)
[![Rank](https://make.fun/badge/mamulokan/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39)
[![Reward](https://make.fun/badge/mamulokan/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39)

Entry for the [make.fun Cutest Cat Photo Contest](https://make.fun/bounty/u-mfnakmal-cutest-cat-photo-contest-a8f65d39).

## The photo

A tiny kitten balances a soap bubble on the tip of its nose — eyes crossed
toward the bubble, whiskers forward, mid-wonder. The whole image is one
instant of curiosity: soft fur, a perfect sphere of light, and a face that
cannot look away.

## How it works

`main.ts` reads `cat.jpg` beside it and validates it against the contest
gate before writing anything:

- non-empty and at most 1,048,576 bytes;
- JPEG or PNG magic bytes;
- dimensions at most 1024×1024, parsed directly from the PNG IHDR chunk or
  the JPEG SOF segment header.

It then writes the image byte-identical to `/output/entry.png`, re-reads the
written file, re-validates it, and confirms the byte count and SHA-256 hash
match the source exactly. Any failure exits with code 1.

## Run

```sh
node main.ts
```

On success it prints the byte count, format, dimensions, and SHA-256 of both
`cat.jpg` and `/output/entry.png`.
