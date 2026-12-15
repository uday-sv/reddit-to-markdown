<div align="center">

# Reddit to Markdown

**Turn any Reddit thread (or multiple threads) into clean, AI-ready Markdown — 100% in your browser.**

[![Live App](https://img.shields.io/badge/Live_App-GitHub_Pages-D9480F?style=for-the-badge&logo=githubpages&logoColor=white)](https://uday-sv.github.io/reddit-to-markdown/)
[![Client-Side](https://img.shields.io/badge/Backend-None_(100%25_Static)-0F172A?style=for-the-badge)](https://uday-sv.github.io/reddit-to-markdown/)
[![Stack](https://img.shields.io/badge/React_19_+_Vite_+_TypeScript-2563EB?style=for-the-badge)](./package.json)

**[Open Live App → https://uday-sv.github.io/reddit-to-markdown/](https://uday-sv.github.io/reddit-to-markdown/)**

</div>

---

## What It Does

**Reddit to Markdown** converts public Reddit posts and comment trees into clean, readable Markdown without any backend server, login, or API key.

Paste a regular Reddit URL, a mobile app `/s/` share link, multiple links to combine into one file, or raw Reddit `.json` — and export token-optimized Markdown ready for notes, Obsidian, ChatGPT, Gemini, or Claude.

---

## Features

| Feature | What You Get |
| :--- | :--- |
| **Single & Multi-Link Combine** | Convert one thread or tap **`+`** beside the URL box to combine multiple threads into one numbered Markdown file (`# Post 1:`, `# Post 2:`, separated by `########`). |
| **Mobile `/s/` Share Link Support** | Paste links straight from the Reddit mobile app — automatically expanded client-side. |
| **One-Click AI Handoff** | **Summarize** opens ChatGPT pre-filled with the Markdown + prompt ready to send, alongside quick **ChatGPT**, **Gemini**, and **Claude** icon buttons and an editable prompt. |
| **Token Counter & Presets** | Switch between **Standard**, **LLM Context**, and **Archive** presets to strip bots, deleted replies, and clutter — with live token & savings estimates. |
| **Markdown, Preview & Outline** | Inspect raw Markdown, an XSS-safe rendered preview, or a comment tree outline showing what was included or filtered out. |
| **Dark Mode & Local History** | Defaults to dark mode with a top-right theme toggle, plus recent conversions saved privately in your browser (`localStorage`). |
| **Paste JSON Fallback** | Works offline or for restricted/brand-new threads by pasting or uploading a `.json` export. |

---

## How It Works (Architecture)

Everything runs locally inside the user's browser:

```text
Reddit URL(s) / Mobile /s/ Link / Raw JSON
                    │
                    ▼
   src/utils/redditFetcher.ts      (Expands /s/ links + fetches CORS-free JSON)
                    │
                    ▼
   src/core/redditParser.ts        (Normalizes post, comments, bots, & media)
                    │
                    ▼
   src/core/markdownGenerator.ts   (Filters, formats, numbers posts, counts tokens)
                    │
                    ▼
   src/components/OutputWorkspace  (Markdown / Preview / Outline / Export / AI buttons)
```

---

## Folder Map

Every folder in this repo has its own simple-English `README.md` so any developer or AI assistant can quickly understand and upgrade it:

| Folder | Purpose | Guide |
| :--- | :--- | :--- |
| `src/` | App entry point, global styles, and top-level state (`App.tsx`) | [Read `src/README.md`](./src/README.md) |
| `src/core/` | Pure, framework-free logic (URLs, JSON parser, Markdown compiler, AI links, unit tests) | [Read `src/core/README.md`](./src/core/README.md) |
| `src/components/` | All React UI components (Header, InputBar, OptionsPanel, OutputWorkspace, Preview, History) | [Read `src/components/README.md`](./src/components/README.md) |
| `src/utils/` | Browser helpers (CORS-free Reddit fetcher & `localStorage` persistence) | [Read `src/utils/README.md`](./src/utils/README.md) |
| `src/data/` | Sample Reddit JSON payloads used strictly as deterministic test fixtures | [Read `src/data/README.md`](./src/data/README.md) |
| `.github/` | Automated GitHub Actions workflow that tests, builds, and publishes to GitHub Pages | [Read `.github/README.md`](./.github/README.md) |
| `cloudflare-worker/` | Optional self-hosted Cloudflare Worker proxy script (not required by default) | [Read `cloudflare-worker/README.md`](./cloudflare-worker/README.md) |
| `public/` | Static files copied straight into `dist/` (`.nojekyll`, `404.html` for GitHub Pages routing, favicon) | — |

---

## Quick Start

```bash
npm install        # Install dependencies
npm run dev        # Start local dev server at http://localhost:3000
npm test           # Run all unit tests (Node test runner + tsx)
npm run lint       # Run ESLint across the codebase
npm run build      # Type-check and build static production bundle into dist/
```

---

## GitHub Pages Deployment

Live site: **[https://uday-sv.github.io/reddit-to-markdown/](https://uday-sv.github.io/reddit-to-markdown/)**

This repo is pre-configured for automatic GitHub Pages publishing:

1. `vite.config.ts` uses `base: './'` so all assets load cleanly on project subpaths (`/reddit-to-markdown/`) and custom domains.
2. `public/.nojekyll` disables Jekyll and `public/404.html` safely redirects unknown routes back to the app root.
3. `.github/workflows/deploy.yml` automatically runs `npm test`, `npm run lint`, and `npm run build`, then deploys `dist/` on every push to `main`.

To enable in any fork: go to **Settings → Pages → Build and deployment → Source** and pick **GitHub Actions**.

---

## Notes for Upgrading (Humans & AI)

- **Keep it 100% static**: Do not add a backend server — everything must run in the browser on GitHub Pages.
- **Keep pure logic in `src/core/`**: Put any new parsing, URL, formatting, or prompt logic in `src/core/` and add unit tests in `src/core/redditCore.test.ts`.
- **Keep UI clean and accessible**: Use Tailwind CSS classes (no inline styles), preserve dark mode as the default, and avoid `window.open` / `window.alert`.
- **Always run before pushing**: `npm test && npm run lint && npm run build`.