# `src/` — Application Source Code

This folder contains the entire frontend application written in React 19, TypeScript, and Tailwind CSS v4.

## Files in This Folder

| File | What It Does |
| :--- | :--- |
| `main.tsx` | Mounts the React app into `#root` inside `index.html`. |
| `App.tsx` | Main application shell. Holds active state (`threads`, formatting `options`, `theme`, `history`, loading/error states) and connects `InputBar`, `OptionsPanel`, `OutputWorkspace`, and `HistoryView`. |
| `index.css` | Global stylesheet. Loads Tailwind CSS v4 (`@import "tailwindcss";`), enables class-based dark mode (`@custom-variant dark`), and sets the font family variables. |

## Subfolders

- **[`core/`](./core/README.md)** — Pure TypeScript logic with zero React imports (URL parsing, JSON normalization, Markdown generation, AI prompt building, unit tests).
- **[`components/`](./components/README.md)** — Reusable React UI components.
- **[`utils/`](./utils/README.md)** — Browser-only utilities (network fetching and `localStorage`).
- **[`data/`](./data/README.md)** — Deterministic sample payloads used by unit tests.

## How State Flows

1. The user submits one URL, multiple URLs, or raw JSON in `InputBar`.
2. `App.tsx` fetches via `utils/redditFetcher.ts` (or parses JSON directly) and runs `core/redditParser.ts` to produce `ParsedRedditThread[]`.
3. Whenever `threads` or `options` change, `App.tsx` recalculates the output live using `useMemo(() => generateCombinedMarkdown(threads, options))`.
4. `OutputWorkspace` renders the result, metrics, AI launch buttons, and export actions.
