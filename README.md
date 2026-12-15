<div align="center">

# Reddit to Markdown

**Turn any Reddit thread into clean, AI-ready Markdown — right in your browser.**

<br />

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-UDAY--SV.GITHUB.IO%2FREDDIT--TO--MARKDOWN-D9480F?style=for-the-badge&labelColor=555555)](https://uday-sv.github.io/reddit-to-markdown/)

<br />

![Zero Backend](https://img.shields.io/badge/100%25_Client--Side-1E293B?style=flat-square)
![Dark Mode](https://img.shields.io/badge/Dark_Mode_Default-1E293B?style=flat-square)
![GitHub Pages](https://img.shields.io/badge/Hosted_on_GitHub_Pages-1E293B?style=flat-square)

</div>

---

## Why I Built This

When you paste a Reddit link into **ChatGPT**, **Claude**, or **Gemini**, they often can't open the page or read the comments. Copy-pasting a long Reddit thread by hand is messy, full of noise, and wastes context.

I built **Reddit to Markdown** to solve that in one step: paste a Reddit link (even a mobile app `/s/` share link), get clean, lightweight Markdown instantly, and send it straight to your favorite AI to summarize or discuss.

---

## Highlights

- **Works with any Reddit link** — standard links, mobile app `/s/` share links, `old.reddit.com`, `redd.it`, or raw `.json` paste.
- **Combine multiple posts** — tap **`+`** beside the link bar to merge multiple threads into one neatly numbered Markdown file (`# Post 1:`, `# Post 2:`, etc.).
- **One-click AI summary** — hit **Summarize** to open ChatGPT with the Markdown and prompt ready to send, or use the quick **ChatGPT**, **Gemini**, and **Claude** buttons.
- **Clean & token-friendly** — strips bots, deleted replies, and extra clutter with live token estimates and presets (**Standard**, **LLM Context**, **Archive**).
- **Private & instant** — runs 100% in your browser with no backend, no login, and local conversion history.

---

## Project Structure

Each folder contains a short `README.md` in simple English for anyone (or any AI) looking to explore or upgrade the repo:

- [`src/`](./src/README.md) — App entry point, layout, and state
- [`src/core/`](./src/core/README.md) — URL parser, Reddit JSON parser, Markdown generator, and unit tests
- [`src/components/`](./src/components/README.md) — UI components and XSS-safe Markdown preview
- [`src/utils/`](./src/utils/README.md) — Client-side Reddit fetcher and browser storage
- [`src/data/`](./src/data/README.md) — Sample payloads for unit tests
- [`.github/`](./.github/README.md) — Automated GitHub Pages deployment workflow
- [`cloudflare-worker/`](./cloudflare-worker/README.md) — Optional self-hosted proxy script

---

## Run Locally

```bash
npm install
npm run dev      # Start locally at http://localhost:3000
npm test         # Run unit tests
npm run build    # Build static site to dist/
```

---

<div align="center">

Made for cleaner reading and smarter AI chats · **[uday-sv.github.io/reddit-to-markdown](https://uday-sv.github.io/reddit-to-markdown/)**

</div>