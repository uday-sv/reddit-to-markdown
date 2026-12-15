<div align="center">

<a href="https://uday-sv.github.io/reddit-to-markdown/">
  <img src="./.github/banner.svg" alt="Reddit to Markdown — Turn any Reddit thread into clean, AI-ready Markdown" width="100%" />
</a>

<br /><br />

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-UDAY--SV.GITHUB.IO%2FREDDIT--TO--MARKDOWN-D9480F?style=for-the-badge&labelColor=555555)](https://uday-sv.github.io/reddit-to-markdown/)

<br />

![Zero Backend](https://img.shields.io/badge/100%25_Client--Side-111827?style=flat-square&logo=cloudflare&logoColor=F97316)
![Dark Mode](https://img.shields.io/badge/Dark_Mode_Default-111827?style=flat-square)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-111827?style=flat-square&logo=githubpages&logoColor=white)

</div>

---

## Why I Built This

Sometimes AI chats like **ChatGPT**, **Claude**, and **Gemini** can't open Reddit links directly — Reddit blocks them or strips the comments. Copying a long thread by hand is messy and full of clutter.

So I built **Reddit to Markdown**: paste any Reddit link (even a mobile app `/s/` share link), get clean Markdown in a second, and send it straight to your favorite AI in one click.

---

## Highlights

| | |
| :--- | :--- |
| **Any Reddit Link** | Works with `reddit.com`, mobile app `/s/` share links, `old.reddit.com`, `redd.it`, and raw `.json` paste. |
| **Combine Multiple Posts** | Tap **`+`** beside the link box to merge multiple Reddit posts into one neatly numbered Markdown file (`# Post 1:`, `# Post 2:`, etc.). |
| **One-Click AI Summary** | Click **Summarize** to open ChatGPT pre-filled with the Markdown and prompt ready to send — or launch **ChatGPT**, **Gemini**, or **Claude** directly. |
| **Token-Friendly Cleanup** | Strips bots, deleted comments, and extra noise with live token estimates and **Standard**, **LLM Context**, and **Archive** presets. |
| **100% Private & Free** | Runs completely inside your browser with no server, no login, dark mode by default, and local history. |

---

## Project Guide

Every folder has a short `README.md` in simple English so any person or AI can easily understand and upgrade the repo:

- [`src/`](./src/README.md) — App entry point, styles, and main state
- [`src/core/`](./src/core/README.md) — URL parser, Reddit parser, Markdown generator, AI prompt builder, and tests
- [`src/components/`](./src/components/README.md) — UI components and XSS-safe Markdown preview
- [`src/utils/`](./src/utils/README.md) — Client-side Reddit fetcher and `localStorage` helpers
- [`src/data/`](./src/data/README.md) — Sample Reddit payloads for unit tests
- [`.github/workflows/`](./.github/workflows/README.md) — Automated GitHub Pages deployment
- [`cloudflare-worker/`](./cloudflare-worker/README.md) — Optional self-hosted CORS proxy

---

## Run Locally

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # Run unit tests
npm run build    # Build static bundle to dist/
```

---

<div align="center">

**[Try it live → uday-sv.github.io/reddit-to-markdown](https://uday-sv.github.io/reddit-to-markdown/)**

</div>