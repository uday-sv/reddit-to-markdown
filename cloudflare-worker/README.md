# `cloudflare-worker/` — Optional Self-Hosted CORS Proxy

The main app works out of the box on GitHub Pages without this folder (using Arctic Shift and `unshorten.me`). This folder is kept as an optional, ready-to-deploy template if you ever want your own private proxy for Reddit `.json` endpoints.

## Files in This Folder

| File | What It Does |
| :--- | :--- |
| `worker.js` | A lightweight, SSRF-safe Cloudflare Worker script that only allows `reddit.com` and `redd.it` URLs, follows mobile `/s/` redirects, and returns Reddit `.json` responses with `Access-Control-Allow-Origin: *` headers. |

## Usage (Optional)

Deploy `worker.js` to Cloudflare Workers and call it with:

```text
https://<your-worker>.workers.dev/?url=<encoded-reddit-url>
```
