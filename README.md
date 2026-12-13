# Reddit to Markdown

A fast, zero-backend static web application that converts Reddit threads and raw `.json` exports into clean, structured, LLM-ready Markdown — built for seamless deployment on **GitHub Pages**.

## Key Capabilities

- **100% Client-Side Static Architecture**: All URL normalization, JSON parsing, HTML entity decoding, comment tree filtering, and Markdown generation run locally in the browser with no server required.
- **LLM Context Optimization**: One-click presets (`Standard`, `LLM Context`, `Archive`), real-time BPE token estimation, token-savings comparison, AutoModerator/bot filtering, `[deleted]`/`[removed]` stripping, score thresholds, and compact whitespace output.
- **Resilient Input Modes**: Fetch public Reddit URLs (`reddit.com`, `old.reddit.com`, `np.reddit.com`, `redd.it`), paste or upload raw Reddit `.json` files when behind restrictive networks, or test immediately with bundled sample threads.
- **XSS-Safe Preview & Outline**: Inspect raw Markdown, a zero-dependency React rendered preview (tables, code blocks, nested quotes), or an interactive comment inclusion outline.
- **Local History & Export**: Copy to clipboard, download slugified `.md` or structured `.json` files, and reopen recent conversions persisted in `localStorage`.

## GitHub Pages Deployment

This repository is pre-configured for automated GitHub Pages deployment:

1. `vite.config.ts` sets `base: './'` so static bundles work on project sites (`https://<user>.github.io/reddit-to-markdown/`) and custom domains alike.
2. `public/.nojekyll` disables Jekyll processing and `public/404.html` preserves deep links/query params.
3. `.github/workflows/deploy.yml` automatically runs tests, lints, builds `dist/`, and publishes to GitHub Pages on every push to `main`.

To enable deployment in GitHub:
1. Open **Repository Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main` (or trigger **Deploy to GitHub Pages** manually under the **Actions** tab).

## Local Development

```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:3000
npm test         # Runs unit tests via Node's built-in test runner + tsx
npm run lint     # Runs ESLint across TypeScript/React sources
npm run build    # Type-checks and builds production static bundle to dist/
```