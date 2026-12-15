# `src/core/` — Pure Conversion Engine & Unit Tests

This folder holds all business logic. **Nothing in `src/core/` imports React or accesses the DOM**, which makes it fast, predictable, and easy to unit-test with Node.js.

## Files in This Folder

| File | What It Does |
| :--- | :--- |
| `types.ts` | Shared TypeScript interfaces for parsed Reddit posts, comments, conversion options, metrics, and history entries. |
| `redditUrl.ts` | Validates and normalizes Reddit URLs (`reddit.com`, `old.reddit.com`, `np.reddit.com`, `redd.it`, `rxddit.com`, mobile `/r/<sub>/s/<id>` share links). Also extracts multiple URLs from pasted text (`extractMultipleUrlsFromInput`) and builds clean `.md` filenames (`buildSlugFilename`). |
| `redditParser.ts` | Converts raw Reddit `.json` payloads (and Arctic Shift API responses via `normalizeArcticShiftPayload`) into a clean `ParsedRedditThread` tree. Decodes HTML entities, detects bots/deleted comments, and extracts media links. |
| `markdownGenerator.ts` | Compiles one thread (`generateMarkdown`) or multiple threads (`generateCombinedMarkdown`) into clean Markdown. Handles presets (`Standard`, `LLM Context`, `Archive`), comment sorting/filtering, token estimation (`estimateTokens`), and multi-post numbering (`# Post 1:`, `# Post 2:`, separated by a line of `#`). |
| `aiPrompt.ts` | Builds the combined `Markdown + summary prompt` text and constructs safe launch URLs for ChatGPT (`?q=`), Claude (`/new?q=`), and Gemini, trimming cleanly only if a thread exceeds URL length limits. |
| `redditCore.test.ts` | Fast unit test suite using Node's built-in `node:test` runner covering URLs, parsing, filtering, token estimation, combined multi-post Markdown, and AI links. |

## Upgrading Rules

- Add any new pure logic (filters, presets, formatters, URL rules) here — not inside UI components.
- Whenever you change anything in `src/core/`, add or update a test in `redditCore.test.ts` and run:

```bash
npm test
```
