# `src/data/` — Unit Test Fixtures

This folder contains deterministic sample Reddit JSON payloads used for automated unit tests.

## Files in This Folder

| File | What It Does |
| :--- | :--- |
| `sampleThreads.ts` | Holds realistic mock Reddit thread payloads (including nested replies, bots, `[deleted]` branches, Markdown tables, and fenced code blocks) imported by `src/core/redditCore.test.ts`. |

## Important Note

- `sampleThreads.ts` is **not** imported anywhere in the live UI, so Vite automatically tree-shakes it out of the production bundle (`dist/`).
- Keep it intact so `npm test` remains 100% deterministic and offline-safe.
