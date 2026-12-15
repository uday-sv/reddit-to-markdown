import { buildSlugFilename } from './redditUrl';
import type {
  CommentSort,
  ConversionOptions,
  ConversionResult,
  ParsedRedditThread,
  PresetId,
  RedditComment,
} from './types';

export const PRESET_OPTIONS: Record<Exclude<PresetId, 'custom'>, ConversionOptions> = {
  standard: {
    preset: 'standard',
    commentLayout: 'blockquote',
    includeFrontmatter: false,
    includePostMeta: true,
    includeComments: true,
    includePermalinks: false,
    includeTimestamps: true,
    maxDepth: 5,
    maxComments: 100,
    minScore: null,
    sortBy: 'original',
    stripDeleted: true,
    filterBots: true,
    highlightOp: true,
    compactMode: false,
    searchQuery: '',
  },
  llm: {
    preset: 'llm',
    commentLayout: 'list',
    includeFrontmatter: false,
    includePostMeta: true,
    includeComments: true,
    includePermalinks: false,
    includeTimestamps: false,
    maxDepth: 4,
    maxComments: 60,
    minScore: 2,
    sortBy: 'top',
    stripDeleted: true,
    filterBots: true,
    highlightOp: true,
    compactMode: true,
    searchQuery: '',
  },
  archive: {
    preset: 'archive',
    commentLayout: 'blockquote',
    includeFrontmatter: true,
    includePostMeta: true,
    includeComments: true,
    includePermalinks: true,
    includeTimestamps: true,
    maxDepth: 0,
    maxComments: 0,
    minScore: null,
    sortBy: 'original',
    stripDeleted: false,
    filterBots: false,
    highlightOp: true,
    compactMode: false,
    searchQuery: '',
  },
};

export const DEFAULT_OPTIONS: ConversionOptions = { ...PRESET_OPTIONS.standard };

/**
 * Deterministic token estimator calibrated to modern BPE tokenizers (cl100k_base / o200k_base).
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const charEstimate = trimmed.length / 4;
  const punctuationMatches = trimmed.match(/[.,;:!?()[\]{}<>"'`~@#$%^&*+=|\\/—–-]/g);
  const punctuationWeight = (punctuationMatches ? punctuationMatches.length : 0) * 0.35;
  return Math.max(1, Math.round((charEstimate * 0.55) + (words * 0.58) + punctuationWeight * 0.25));
}

export function formatUtcDate(utcSeconds: number, includeTime = false): string {
  if (!utcSeconds || !Number.isFinite(utcSeconds)) return 'Unknown date';
  const date = new Date(utcSeconds * 1000);
  const iso = date.toISOString();
  return includeTime ? `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC` : iso.slice(0, 10);
}

function escapeYamlString(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ')}"`;
}

function normalizeBodyWhitespace(text: string, compact: boolean): string {
  const cleaned = text.replace(/\n{3,}/g, '\n\n').trim();
  if (!compact) return cleaned;

  const lines = cleaned.replace(/[ \t]+\n/g, '\n').split('\n');
  const out: string[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      if (!inFence && out.length > 0 && out[out.length - 1] !== '') {
        out.push('');
      }
      inFence = !inFence;
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    if (trimmed === '') {
      const prev = out[out.length - 1]?.trim() ?? '';
      const next = lines[i + 1]?.trim() ?? '';
      const adjacentToBlock =
        prev.startsWith('|') ||
        next.startsWith('|') ||
        prev.startsWith('```') ||
        next.startsWith('```');
      if (adjacentToBlock && out[out.length - 1] !== '') {
        out.push('');
      }
      continue;
    }

    out.push(line);
  }

  return out.join('\n').trim();
}

function sortCommentList(comments: RedditComment[], sortBy: CommentSort): RedditComment[] {
  if (sortBy === 'original') return comments;
  const copy = [...comments];
  if (sortBy === 'top') {
    copy.sort((a, b) => b.score - a.score);
  } else if (sortBy === 'newest') {
    copy.sort((a, b) => b.createdUtc - a.createdUtc);
  } else if (sortBy === 'oldest') {
    copy.sort((a, b) => a.createdUtc - b.createdUtc);
  }
  return copy;
}

interface FilteredCommentNode {
  comment: RedditComment;
  replies: FilteredCommentNode[];
}

function matchesSearch(comment: RedditComment, queryLower: string): boolean {
  if (!queryLower) return true;
  return (
    comment.body.toLowerCase().includes(queryLower) ||
    comment.author.toLowerCase().includes(queryLower)
  );
}

function filterTree(
  comments: RedditComment[],
  options: ConversionOptions,
  queryLower: string,
  budget: { remaining: number }
): FilteredCommentNode[] {
  const sorted = sortCommentList(comments, options.sortBy);
  const out: FilteredCommentNode[] = [];

  for (const comment of sorted) {
    if (options.maxComments > 0 && budget.remaining <= 0) break;
    if (options.maxDepth > 0 && comment.depth >= options.maxDepth) continue;
    if (options.stripDeleted && comment.isDeleted) continue;
    if (options.filterBots && comment.isBot) continue;

    const passesScore = options.minScore === null || comment.score >= options.minScore;
    const selfMatchesSearch = matchesSearch(comment, queryLower);

    // If a search query is active, evaluate children first so matching descendants are preserved
    if (queryLower) {
      const childNodes = filterTree(comment.replies, options, queryLower, budget);
      if ((selfMatchesSearch && passesScore) || childNodes.length > 0) {
        if (options.maxComments > 0) {
          if (budget.remaining <= 0) break;
          budget.remaining -= 1;
        }
        out.push({ comment, replies: childNodes });
      }
      continue;
    }

    if (!passesScore) continue;

    if (options.maxComments > 0) {
      budget.remaining -= 1;
    }
    const childNodes = filterTree(comment.replies, options, queryLower, budget);
    out.push({ comment, replies: childNodes });
  }

  return out;
}

function formatCommentHeader(comment: RedditComment, options: ConversionOptions): string {
  const parts: string[] = [];
  const authorLabel = `u/${comment.author}`;
  const opTag = options.highlightOp && comment.isSubmitter ? ' [OP]' : '';
  const modTag = comment.distinguished === 'moderator' ? ' [MOD]' : '';
  parts.push(`**${authorLabel}${opTag}${modTag}**`);
  parts.push(`${comment.score} pts`);

  if (options.includeTimestamps && comment.createdUtc > 0) {
    parts.push(formatUtcDate(comment.createdUtc));
  }

  if (options.includePermalinks && comment.permalink) {
    parts.push(`[link](${comment.permalink})`);
  }

  return parts.join(' · ');
}

function renderCommentNodes(
  nodes: FilteredCommentNode[],
  options: ConversionOptions,
  includedIds: Set<string>,
  lines: string[]
): void {
  for (const node of nodes) {
    const { comment, replies } = node;
    includedIds.add(comment.id);

    const header = formatCommentHeader(comment, options);
    const body = normalizeBodyWhitespace(comment.body, options.compactMode);

    if (options.commentLayout === 'blockquote') {
      const prefix = comment.depth === 0 ? '' : `${'> '.repeat(comment.depth)}`;
      lines.push(`${prefix}${header}`);
      if (!options.compactMode) {
        lines.push(`${prefix}`.trimEnd());
      }
      for (const bodyLine of body.split('\n')) {
        lines.push(prefix ? `${prefix}${bodyLine}`.trimEnd() : bodyLine);
      }
      lines.push('');
    } else if (options.commentLayout === 'list') {
      const indent = '  '.repeat(comment.depth);
      const bodyIndent = `${indent}  `;
      const bodyLines = body.split('\n');
      if (options.compactMode && bodyLines.length === 1) {
        lines.push(`${indent}- ${header}: ${bodyLines[0]}`);
      } else {
        lines.push(`${indent}- ${header}`);
        for (const bodyLine of bodyLines) {
          lines.push(bodyLine ? `${bodyIndent}${bodyLine}` : '');
        }
      }
      if (!options.compactMode) {
        lines.push('');
      }
    } else {
      // Flat headings layout
      const headingLevel = Math.min(6, 3 + comment.depth);
      lines.push(`${'#'.repeat(headingLevel)} ${header}`);
      if (!options.compactMode) lines.push('');
      lines.push(body);
      lines.push('');
    }

    if (replies.length > 0) {
      renderCommentNodes(replies, options, includedIds, lines);
    }
  }
}

function compileMarkdownBody(
  thread: ParsedRedditThread,
  options: ConversionOptions,
  postNumber?: number
): { markdown: string; includedCommentIds: Set<string> } {
  const { post } = thread;
  const includedCommentIds = new Set<string>();
  const queryLower = options.searchQuery.trim().toLowerCase();

  const filteredNodes = options.includeComments
    ? filterTree(thread.comments, options, queryLower, {
        remaining: options.maxComments > 0 ? options.maxComments : Number.MAX_SAFE_INTEGER,
      })
    : [];

  // Count included comments ahead of YAML frontmatter if frontmatter is enabled
  const countNodes = (nodes: FilteredCommentNode[]): number =>
    nodes.reduce((sum, n) => sum + 1 + countNodes(n.replies), 0);
  const includedCount = countNodes(filteredNodes);

  const lines: string[] = [];

  if (options.includeFrontmatter) {
    lines.push('---');
    lines.push(`title: ${escapeYamlString(post.title)}`);
    lines.push(`subreddit: ${escapeYamlString(post.subreddit)}`);
    lines.push(`author: ${escapeYamlString(`u/${post.author}`)}`);
    lines.push(`score: ${post.score}`);
    if (post.upvoteRatio !== null) {
      lines.push(`upvote_ratio: ${post.upvoteRatio}`);
    }
    lines.push(`created_utc: ${escapeYamlString(formatUtcDate(post.createdUtc, true))}`);
    if (post.permalink) {
      lines.push(`source_url: ${escapeYamlString(post.permalink)}`);
    }
    if (post.flair) {
      lines.push(`flair: ${escapeYamlString(post.flair)}`);
    }
    lines.push(`comments_exported: ${includedCount}`);
    lines.push('---');
    lines.push('');
  }

  lines.push(postNumber ? `# Post ${postNumber}: ${post.title}` : `# ${post.title}`);
  lines.push('');

  if (options.includePostMeta) {
    const metaParts: string[] = [
      `**${post.subreddit}**`,
      `by u/${post.author}`,
      `${post.score} pts`,
    ];
    if (post.upvoteRatio !== null) {
      metaParts.push(`${Math.round(post.upvoteRatio * 100)}% upvoted`);
    }
    if (options.includeTimestamps) {
      metaParts.push(formatUtcDate(post.createdUtc, true));
    }
    if (post.flair) {
      metaParts.push(`Flair: ${post.flair}`);
    }
    if (options.includePermalinks && post.permalink) {
      metaParts.push(`[Original Thread](${post.permalink})`);
    }
    lines.push(metaParts.join(' · '));
    lines.push('');
  }

  if (post.crosspostParent) {
    lines.push(
      `> Crossposted from **${post.crosspostParent.subreddit}**: [${post.crosspostParent.title}](${post.crosspostParent.permalink})`
    );
    lines.push('');
  }

  if (post.selftext) {
    lines.push(normalizeBodyWhitespace(post.selftext, options.compactMode));
    lines.push('');
  }

  if (post.media.length > 0) {
    for (const item of post.media) {
      if (item.type === 'image' || item.type === 'gallery') {
        const alt = item.caption || post.title;
        lines.push(`![${alt}](${item.url})`);
      } else if (item.type === 'video') {
        lines.push(`- Video: ${item.url}`);
      } else {
        lines.push(`- Link: [${item.url}](${item.url})`);
      }
    }
    lines.push('');
  }

  if (options.includeComments) {
    lines.push('---');
    lines.push('');
    lines.push(`## Comments (${includedCount})`);
    lines.push('');

    if (filteredNodes.length === 0) {
      lines.push(
        queryLower
          ? `_No comments matched the current filters and search query ("${options.searchQuery.trim()}")._`
          : '_No comments matched the current filters._'
      );
      lines.push('');
    } else {
      renderCommentNodes(filteredNodes, options, includedCommentIds, lines);
    }
  }

  const markdown = lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
    .concat('\n');

  return { markdown, includedCommentIds };
}

/**
 * Compiles a parsed Reddit thread into clean Markdown and computes deterministic metrics
 * including token count and token reduction versus an unfiltered archive export.
 */
export function generateMarkdown(
  thread: ParsedRedditThread,
  options: ConversionOptions
): ConversionResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const { markdown, includedCommentIds } = compileMarkdownBody(thread, options);
  const { markdown: baselineMarkdown } = compileMarkdownBody(thread, PRESET_OPTIONS.archive);

  const tokens = estimateTokens(markdown);
  const rawTokens = Math.max(tokens, estimateTokens(baselineMarkdown));
  const tokenSavingsPct =
    rawTokens > 0 ? Math.max(0, Math.round(((rawTokens - tokens) / rawTokens) * 100)) : 0;

  const words = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
  const chars = markdown.length;

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const durationMs = Math.max(0.1, Math.round((end - start) * 10) / 10);

  return {
    markdown,
    filename: buildSlugFilename(thread.post.subreddit, thread.post.title, thread.post.id),
    includedCommentIds,
    metrics: {
      tokens,
      rawTokens,
      tokenSavingsPct,
      words,
      chars,
      includedComments: includedCommentIds.size,
      totalComments: thread.totalParsedComments,
      filteredOutComments: Math.max(0, thread.totalParsedComments - includedCommentIds.size),
      durationMs,
    },
  };
}

/**
 * Compiles one or more parsed Reddit threads into a single Markdown document.
 * When given a single thread, delegates directly to generateMarkdown for identical output.
 */
export function generateCombinedMarkdown(
  threads: ParsedRedditThread[],
  options: ConversionOptions
): ConversionResult {
  if (threads.length === 1) {
    return generateMarkdown(threads[0], options);
  }

  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const perThreadOptions: ConversionOptions = options.includeFrontmatter
    ? { ...options, includeFrontmatter: false }
    : options;

  const sections: string[] = [];
  const baselineSections: string[] = [];
  const combinedIncludedIds = new Set<string>();
  let totalComments = 0;

  for (let idx = 0; idx < threads.length; idx += 1) {
    const thread = threads[idx];
    const postNumber = idx + 1;
    const compiled = compileMarkdownBody(thread, perThreadOptions, postNumber);
    const baseline = compileMarkdownBody(
      thread,
      {
        ...PRESET_OPTIONS.archive,
        includeFrontmatter: false,
      },
      postNumber
    );

    sections.push(compiled.markdown.trim());
    baselineSections.push(baseline.markdown.trim());
    totalComments += thread.totalParsedComments;

    for (const commentId of compiled.includedCommentIds) {
      combinedIncludedIds.add(`${thread.post.id}:${commentId}`);
    }
  }

  const headerLines: string[] = [];
  if (options.includeFrontmatter) {
    headerLines.push('---');
    headerLines.push(`title: ${escapeYamlString(`Combined Reddit Threads (${threads.length})`)}`);
    headerLines.push(`threads_combined: ${threads.length}`);
    headerLines.push(
      `subreddits: [${Array.from(new Set(threads.map((t) => escapeYamlString(t.post.subreddit)))).join(', ')}]`
    );
    headerLines.push(`comments_exported: ${combinedIncludedIds.size}`);
    headerLines.push('---');
    headerLines.push('');
  }

  const postDivider = '########################################';
  const joinedSections = sections.join(`\n\n${postDivider}\n\n`);
  const markdown = `${headerLines.join('\n')}${joinedSections}`.trimEnd().concat('\n');
  const baselineMarkdown = baselineSections
    .join(`\n\n${postDivider}\n\n`)
    .trimEnd()
    .concat('\n');

  const tokens = estimateTokens(markdown);
  const rawTokens = Math.max(tokens, estimateTokens(baselineMarkdown));
  const tokenSavingsPct =
    rawTokens > 0 ? Math.max(0, Math.round(((rawTokens - tokens) / rawTokens) * 100)) : 0;

  const words = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
  const chars = markdown.length;

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const durationMs = Math.max(0.1, Math.round((end - start) * 10) / 10);

  return {
    markdown,
    filename: `reddit-combined-${threads.length}-threads.md`,
    includedCommentIds: combinedIncludedIds,
    metrics: {
      tokens,
      rawTokens,
      tokenSavingsPct,
      words,
      chars,
      includedComments: combinedIncludedIds.size,
      totalComments,
      filteredOutComments: Math.max(0, totalComments - combinedIncludedIds.size),
      durationMs,
    },
  };
}
