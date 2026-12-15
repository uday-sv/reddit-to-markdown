# `src/utils/` — Browser Network & Storage Helpers

This folder handles browser side effects (HTTP fetching and `localStorage`) so `src/core/` stays completely pure and testable in Node.js.

## Files in This Folder

| File | What It Does |
| :--- | :--- |
| `redditFetcher.ts` | Fetches Reddit threads 100% client-side without a backend: <br>1. Expands mobile app `/r/<sub>/s/<shareId>` links using `rxddit.com` + `unshorten.me` (and caches resolved links in `localStorage` under `rtm_share_cache_v1`). <br>2. Fetches post + full comment tree via **Arctic Shift's** CORS-enabled public API (`arctic-shift.photon-reddit.com`). <br>3. Falls back to direct Reddit `.json` endpoints if needed, or returns a clear error with a one-click **Paste JSON** fallback link. |
| `storage.ts` | Safe `localStorage` wrappers for persisting user theme (`rtm_theme_v1`, defaults to `'dark'`), formatting preferences (`rtm_options_v1`), and conversion history (`rtm_history_v1`, up to 12 recent threads). |

## Upgrading Notes

- Never send custom HTTP headers on cross-origin `fetch()` calls here — custom headers trigger CORS preflight requests that public endpoints reject.
- Keep `localStorage` reads wrapped in `try/catch` so private/incognito browsers never crash.
