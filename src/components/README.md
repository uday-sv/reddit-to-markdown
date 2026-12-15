# `src/components/` — React UI Components

This folder contains all visual components rendered by the app. Components stay focused on UI and receive data/callbacks from `src/App.tsx`.

## Files in This Folder

| File | What It Does |
| :--- | :--- |
| `Header.tsx` | Top navigation bar with the app brand, **Workspace** / **History** tabs, **Download .md** / **Export** button, and the top-right dark/light theme toggle. |
| `InputBar.tsx` | Top input card with **Reddit URL** and **Paste JSON** tabs. In URL mode, clicking the inline **`+`** button (or pasting multi-line URLs) expands extra link inputs so multiple threads can be combined into one Markdown file. |
| `OptionsPanel.tsx` | Formatting controls sidebar (and mobile drawer): presets (**Standard**, **LLM Context**, **Archive**), keyword/author search, comment layout, sort order, min score, max depth, comment limit, and cleanup toggles. |
| `OutputWorkspace.tsx` | Main result card. Shows the post header (or compact numbered header when multiple posts are combined), inline metrics strip (`Tokens`, `Words`, `Comments`, `Time`), one-line AI bar (**Summarize** + cute AI logos + prompt editor), view tabs (**Markdown**, **Preview**, **Outline**), and Copy/Export buttons. |
| `AiLogos.tsx` | Minimal inline SVG brand marks for ChatGPT, Gemini, and Claude used in the AI action bar. |
| `SafeMarkdownPreview.tsx` | Pure React Markdown renderer with **zero `dangerouslySetInnerHTML`** (XSS-safe). Renders headings, GFM tables, fenced code blocks, lists, blockquotes, links, inline formatting, and multi-post `#` dividers. |
| `HistoryView.tsx` | Displays previously converted threads saved in `localStorage` so users can reopen or delete them. |

## UI Guidelines When Upgrading

- Style everything with Tailwind CSS classes (no inline `style={{...}}` objects).
- Support both dark mode (default) and light mode using `dark:` utilities.
- Use native `<a target="_blank" rel="noopener noreferrer">` links instead of `window.open`, and avoid `window.alert`.
- Keep every screen responsive down to `390px` mobile width with zero horizontal page scroll.
