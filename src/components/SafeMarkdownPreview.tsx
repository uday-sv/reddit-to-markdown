import React from 'react';

interface SafeMarkdownPreviewProps {
  markdown: string;
}

function isSafeHref(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

/**
 * Renders inline Markdown tokens (**bold**, *italic*, `code`, [label](url)) safely via React nodes.
 */
function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(([^)]+)\)|\*[^*\s][^*]*?\*|(?:^|(?<=[\s([{"']))_[^_\s][^_]*?_(?=$|[\s)\]}"'.,;:!?]))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-900 dark:text-orange-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-slate-950 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('[')) {
      const closeBracket = token.indexOf('](');
      const label = token.slice(1, closeBracket);
      const href = token.slice(closeBracket + 2, -1);
      if (isSafeHref(href)) {
        tokens.push(
          <a
            key={key++}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#D9480F] dark:text-orange-400 underline underline-offset-4 hover:text-[#B43B0B] dark:hover:text-orange-300"
          >
            {label}
          </a>
        );
      } else {
        tokens.push(label);
      }
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      tokens.push(token);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * Pure, XSS-safe Markdown preview renderer (zero dangerouslySetInnerHTML).
 * Supports YAML frontmatter, headings, GFM tables, fenced code blocks, lists, blockquotes, and rules.
 */
export function SafeMarkdownPreview({ markdown }: SafeMarkdownPreviewProps) {
  const lines = markdown.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  // Frontmatter block
  if (lines[0]?.trim() === '---') {
    const endIdx = lines.indexOf('---', 1);
    if (endIdx > 0) {
      const fmLines = lines.slice(1, endIdx);
      blocks.push(
        <pre
          key={blockKey++}
          className="mb-6 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3.5 font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-300"
        >
          {fmLines.join('\n')}
        </pre>
      );
      i = endIdx + 1;
    }
  }

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      blocks.push(
        <div
          key={blockKey++}
          className="my-4 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100"
        >
          {lang && (
            <div className="border-b border-slate-800 px-3.5 py-1.5 font-mono text-[11px] text-slate-400">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Multi-post hash separator line (########)
    if (/^#{7,}$/.test(trimmed)) {
      blocks.push(
        <hr
          key={blockKey++}
          className="my-6 border-t-2 border-dashed border-slate-300 dark:border-slate-700"
        />
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={blockKey++} className="my-6 border-slate-200 dark:border-slate-800" />);
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInline(headingMatch[2]);
      if (level === 1) {
        blocks.push(
          <h1
            key={blockKey++}
            className="mb-3 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white leading-snug"
          >
            {content}
          </h1>
        );
      } else if (level === 2) {
        blocks.push(
          <h2
            key={blockKey++}
            className="mt-6 mb-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {content}
          </h2>
        );
      } else {
        blocks.push(
          <h3
            key={blockKey++}
            className="mt-5 mb-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            {content}
          </h3>
        );
      }
      i += 1;
      continue;
    }

    // GFM Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
    ) {
      const headers = parseTableRow(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          key={blockKey++}
          className="my-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800"
        >
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300">
              <tr>
                {headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className="border-b border-slate-200 dark:border-slate-800 px-3.5 py-2 font-semibold whitespace-nowrap"
                  >
                    {renderInline(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3.5 py-2 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap"
                    >
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Nested blockquotes (render with hairline left divider and depth indentation)
    if (trimmed.startsWith('>')) {
      const quoteLines: { depth: number; text: string }[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const raw = lines[i].trim();
        const depthMatch = raw.match(/^(?:>\s*)+/);
        const depth = depthMatch ? (depthMatch[0].match(/>/g)?.length ?? 1) : 1;
        const text = raw.replace(/^(?:>\s*)+/, '');
        quoteLines.push({ depth, text });
        i += 1;
      }
      const depth = Math.min(quoteLines[0]?.depth ?? 1, 5);
      const quoteIndentClasses = ['ml-0', 'ml-4', 'ml-8', 'ml-12', 'ml-16'];
      const indentClass = quoteIndentClasses[depth - 1] ?? 'ml-0';
      blocks.push(
        <blockquote
          key={blockKey++}
          className={`my-3 ${indentClass} rounded-r-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 space-y-1.5`}
        >
          {quoteLines
            .filter((q) => q.text.trim().length > 0)
            .map((q, qIdx) => (
              <p key={qIdx}>{renderInline(q.text)}</p>
            ))}
        </blockquote>
      );
      continue;
    }

    // Unordered / indented list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: { indent: number; text: string }[] = [];
      const listIndentClasses = ['ml-0', 'ml-5', 'ml-10', 'ml-14', 'ml-20', 'ml-24'];
      while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s{2,}\S/.test(lines[i]))) {
        const cur = lines[i];
        const listMatch = cur.match(/^(\s*)[-*]\s+(.*)$/);
        if (listMatch) {
          items.push({ indent: Math.min(Math.floor(listMatch[1].length / 2), 5), text: listMatch[2] });
        } else if (items.length > 0) {
          items[items.length - 1].text += ` ${cur.trim()}`;
        }
        i += 1;
      }
      blocks.push(
        <ul key={blockKey++} className="my-3 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {items.map((item, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2.5 ${listIndentClasses[item.indent] ?? 'ml-0'}`}
            >
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
              <span>{renderInline(item.text)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol
          key={blockKey++}
          className="my-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('|') &&
      !/^---+$/.test(lines[i].trim()) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={blockKey++} className="my-3 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
        {renderInline(paraLines.join(' '))}
      </p>
    );
  }

  return <article className="max-w-[74ch]">{blocks}</article>;
}
