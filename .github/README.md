# `.github/` — GitHub Actions CI/CD

This folder contains the automated deployment workflow for GitHub Pages.

## Files in This Folder

| File | What It Does |
| :--- | :--- |
| `workflows/deploy.yml` | Runs automatically on every push to `main` (or manual trigger). It installs dependencies (`npm ci` if `package-lock.json` exists, otherwise `npm install`), runs `npm test`, runs `npm run lint && npm run build`, and deploys the `dist/` folder directly to GitHub Pages (`https://uday-sv.github.io/reddit-to-markdown/`). |

## Setup Checklist

In GitHub repository settings:
1. Go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` — your live site updates automatically.
