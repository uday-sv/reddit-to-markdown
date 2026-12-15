export type ParsedRedditUrlResult =
  | {
      valid: true;
      kind: 'post';
      postId: string;
      subreddit?: string;
      commentId?: string;
      canonicalUrl: string;
      jsonUrl: string;
      oldJsonUrl: string;
    }
  | {
      valid: true;
      kind: 'share';
      shareId: string;
      subreddit: string;
      canonicalUrl: string;
    }
  | {
      valid: false;
      error: string;
    };

const REDDIT_HOSTS = new Set([
  'reddit.com',
  'www.reddit.com',
  'old.reddit.com',
  'new.reddit.com',
  'np.reddit.com',
  'm.reddit.com',
  'sh.reddit.com',
  'rxddit.com',
  'www.rxddit.com',
  'vxreddit.com',
  'www.vxreddit.com',
  'redd.it',
  'www.redd.it',
]);

/**
 * Builds the rxddit.com mirror URL for a Reddit /s/ share link so CORS redirect expanders
 * can follow the 302 redirect without Reddit's datacenter 403 block.
 */
export function buildRxdditShareUrl(subreddit: string, shareId: string): string {
  return `https://rxddit.com/r/${subreddit}/s/${shareId}`;
}

/**
 * Extracts a Reddit URL even if pasted from a mobile share sheet containing surrounding text.
 */
export function extractUrlFromInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Match an explicit https?:// URL anywhere inside pasted share text
  const explicitMatch = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
  if (explicitMatch) {
    return explicitMatch[0].replace(/[),.;!?]+$/, '');
  }

  // Match a bare reddit.com or redd.it URL without protocol
  const bareMatch = trimmed.match(/(?:(?:www|old|new|np|m|sh)\.)?(?:reddit\.com|redd\.it)\/[^\s"'<>]+/i);
  if (bareMatch) {
    return bareMatch[0].replace(/[),.;!?]+$/, '');
  }

  return trimmed;
}

/**
 * Extracts multiple Reddit URLs from pasted multi-line or share-sheet text, deduplicating in order.
 */
export function extractMultipleUrlsFromInput(rawInput: string): string[] {
  const trimmed = rawInput.trim();
  if (!trimmed) return [];

  const found: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (candidate: string) => {
    const cleaned = candidate.replace(/[),.;!?]+$/, '').trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      found.push(cleaned);
    }
  };

  // First pull all explicit http(s) URLs in order
  const explicitMatches = trimmed.match(/https?:\/\/[^\s"'<>]+/gi);
  if (explicitMatches && explicitMatches.length > 0) {
    for (const match of explicitMatches) {
      pushUnique(match);
    }
  }

  // Also inspect line-by-line for bare reddit.com / redd.it URLs without protocol
  for (const line of trimmed.split(/\r?\n/)) {
    const lineTrimmed = line.trim();
    if (!lineTrimmed) continue;
    if (/https?:\/\//i.test(lineTrimmed)) continue;
    const bareMatches = lineTrimmed.match(
      /(?:(?:www|old|new|np|m|sh)\.)?(?:reddit\.com|redd\.it)\/[^\s"'<>]+/gi
    );
    if (bareMatches) {
      for (const match of bareMatches) {
        pushUnique(match);
      }
    }
  }

  return found;
}

/**
 * Validates and normalizes any Reddit post URL or mobile /s/ share link into canonical endpoints.
 */
export function parseRedditUrl(rawInput: string): ParsedRedditUrlResult {
  const extracted = extractUrlFromInput(rawInput);
  if (!extracted) {
    return { valid: false, error: 'Enter a Reddit thread URL to convert.' };
  }

  const withProtocol = /^https?:\/\//i.test(extracted) ? extracted : `https://${extracted}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return {
      valid: false,
      error:
        'That does not look like a valid URL. Example: https://www.reddit.com/r/programming/comments/abc123/title/',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!REDDIT_HOSTS.has(host)) {
    return {
      valid: false,
      error: `Unsupported host "${parsed.hostname}". Provide a reddit.com or redd.it thread URL.`,
    };
  }

  // Strip trailing .json if the user already pasted a raw JSON endpoint
  const cleanPath = parsed.pathname.replace(/\.json$/i, '').replace(/\/+$/, '');

  // Shortlink format: https://redd.it/<postId>
  if (host === 'redd.it' || host === 'www.redd.it') {
    const shortMatch = cleanPath.match(/^\/([a-z0-9]{4,12})$/i);
    if (!shortMatch) {
      return {
        valid: false,
        error: 'Short redd.it links must include a post ID (e.g., https://redd.it/abc123).',
      };
    }
    const postId = shortMatch[1];
    return {
      valid: true,
      kind: 'post',
      postId,
      canonicalUrl: `https://www.reddit.com/comments/${postId}/`,
      jsonUrl: `https://www.reddit.com/comments/${postId}.json?raw_json=1&limit=500`,
      oldJsonUrl: `https://old.reddit.com/comments/${postId}.json?raw_json=1&limit=500`,
    };
  }

  // Mobile share link format: /r/<sub>/s/<shareId>
  const shareMatch = cleanPath.match(/^\/r\/([A-Za-z0-9_]+)\/s\/([A-Za-z0-9]+)$/i);
  if (shareMatch) {
    const [, subreddit, shareId] = shareMatch;
    return {
      valid: true,
      kind: 'share',
      subreddit,
      shareId,
      canonicalUrl: `https://www.reddit.com/r/${subreddit}/s/${shareId}`,
    };
  }

  // Standard subreddit thread format: /r/<sub>/comments/<id>(/<slug>)?(/<commentId>)?
  const subMatch = cleanPath.match(
    /^\/r\/([A-Za-z0-9_]+)\/comments\/([a-z0-9]{4,12})(?:\/[^/]+)?(?:\/([a-z0-9]+))?$/i
  );
  if (subMatch) {
    const [, subreddit, postId, commentId] = subMatch;
    const basePath = commentId
      ? `/r/${subreddit}/comments/${postId}/_/${commentId}`
      : `/r/${subreddit}/comments/${postId}`;
    return {
      valid: true,
      kind: 'post',
      postId,
      subreddit,
      commentId,
      canonicalUrl: `https://www.reddit.com${basePath}/`,
      jsonUrl: `https://www.reddit.com${basePath}.json?raw_json=1&limit=500`,
      oldJsonUrl: `https://old.reddit.com${basePath}.json?raw_json=1&limit=500`,
    };
  }

  // Direct comments format: /comments/<id>(/<slug>)?
  const directMatch = cleanPath.match(/^\/comments\/([a-z0-9]{4,12})(?:\/[^/]+)?$/i);
  if (directMatch) {
    const [, postId] = directMatch;
    return {
      valid: true,
      kind: 'post',
      postId,
      canonicalUrl: `https://www.reddit.com/comments/${postId}/`,
      jsonUrl: `https://www.reddit.com/comments/${postId}.json?raw_json=1&limit=500`,
      oldJsonUrl: `https://old.reddit.com/comments/${postId}.json?raw_json=1&limit=500`,
    };
  }

  return {
    valid: false,
    error:
      'URL must point to a specific Reddit post (/r/subreddit/comments/<id>/..., /r/subreddit/s/<id>, or redd.it/<id>).',
  };
}

/**
 * Generates a deterministic, filesystem-safe Markdown filename from a post's metadata.
 */
export function buildSlugFilename(subreddit: string, title: string, postId: string): string {
  const cleanSub = subreddit
    .replace(/^r\//i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const cleanTitle = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 52)
    .replace(/-+$/g, '');

  const prefix = cleanSub ? `r-${cleanSub}` : 'reddit';
  const slug = cleanTitle || postId || 'thread';
  return `${prefix}-${slug}.md`;
}
