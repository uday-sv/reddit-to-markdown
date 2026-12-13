import { normalizeArcticShiftPayload } from '../core/redditParser';
import { buildRxdditShareUrl, parseRedditUrl } from '../core/redditUrl';

export interface FetchRedditResult {
  rawPayload: unknown;
  resolvedUrl: string;
  via: 'arctic-shift' | 'reddit-direct';
}

const FETCH_TIMEOUT_MS = 12_000;
const ARCTIC_SHIFT_BASE = 'https://arctic-shift.photon-reddit.com/api';
const SHARE_CACHE_KEY = 'rtm_share_cache_v1';

async function fetchWithTimeout(url: string, signal?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    // Omit custom headers on cross-origin GET requests so browsers skip CORS preflight.
    return await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

async function fetchJsonWithTimeout(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetchWithTimeout(url, signal);
  if (response.status === 429) {
    throw new Error('Upstream endpoint rate-limited this request (HTTP 429).');
  }
  if (!response.ok) {
    throw new Error(`Upstream returned HTTP ${response.status}.`);
  }
  return await response.json();
}

function getCachedShareUrl(shareKey: string): string | null {
  try {
    const raw = window.localStorage.getItem(SHARE_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return typeof map[shareKey] === 'string' ? map[shareKey] : null;
  } catch {
    return null;
  }
}

function setCachedShareUrl(shareKey: string, resolvedUrl: string): void {
  try {
    const raw = window.localStorage.getItem(SHARE_CACHE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    const entries = Object.entries(map).slice(-40);
    entries.push([shareKey, resolvedUrl]);
    window.localStorage.setItem(SHARE_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Resolves a Reddit mobile /r/<sub>/s/<shareId> link into a canonical /comments/<id> URL
 * completely client-side with zero backend or manual proxy setup:
 * 1. Check localStorage cache so repeat lookups are instant.
 * 2. Expand via rxddit.com (which cleanly 302-redirects /s/ links without Reddit's datacenter 403)
 *    through CORS-enabled unshorten endpoints (plain-text /s/ then /json/).
 */
async function resolveMobileShareLink(
  subreddit: string,
  shareId: string,
  canonicalShareUrl: string,
  signal?: AbortSignal
): Promise<string | null> {
  const cacheKey = `${subreddit.toLowerCase()}/${shareId}`;
  const cached = getCachedShareUrl(cacheKey);
  if (cached) return cached;

  const rxdditUrl = buildRxdditShareUrl(subreddit, shareId);

  // Strategy 1: Plain-text unshorten endpoint via rxddit.com (CORS Access-Control-Allow-Origin: *)
  const plainEndpoints = [
    `https://unshorten.me/s/${rxdditUrl}`,
    `https://unshorten.me/s/${canonicalShareUrl}`,
  ];

  for (const endpoint of plainEndpoints) {
    try {
      const res = await fetchWithTimeout(endpoint, signal);
      if (!res.ok) continue;
      const text = (await res.text()).trim();
      if (text.includes('/comments/')) {
        setCachedShareUrl(cacheKey, text);
        return text;
      }
    } catch (err) {
      if (signal?.aborted) throw new Error('Request cancelled.');
      void err;
    }
  }

  // Strategy 2: JSON unshorten endpoint via rxddit.com
  const jsonEndpoints = [
    `https://unshorten.me/json/${rxdditUrl}`,
    `https://unshorten.me/json/${canonicalShareUrl}`,
  ];

  for (const endpoint of jsonEndpoints) {
    try {
      const data = await fetchJsonWithTimeout(endpoint, signal);
      if (data && typeof data === 'object') {
        const rec = data as Record<string, unknown>;
        const resolved = typeof rec.resolved_url === 'string' ? rec.resolved_url : '';
        if (rec.success && resolved.includes('/comments/')) {
          setCachedShareUrl(cacheKey, resolved);
          return resolved;
        }
      }
    } catch (err) {
      if (signal?.aborted) throw new Error('Request cancelled.');
      void err;
    }
  }

  return null;
}

/**
 * Fetches a Reddit post and its nested comment tree from Arctic Shift's CORS-enabled public API.
 */
async function fetchViaArcticShift(
  postId: string,
  signal?: AbortSignal
): Promise<[unknown, unknown] | null> {
  const cleanId = postId.replace(/^t3_/i, '');
  const [postJson, commentsJson] = await Promise.all([
    fetchJsonWithTimeout(`${ARCTIC_SHIFT_BASE}/posts/ids?ids=${encodeURIComponent(cleanId)}`, signal),
    fetchJsonWithTimeout(
      `${ARCTIC_SHIFT_BASE}/comments/tree?link_id=${encodeURIComponent(cleanId)}&limit=9999`,
      signal
    ).catch(() => ({ data: [] })),
  ]);

  return normalizeArcticShiftPayload(postJson, commentsJson);
}

/**
 * Resilient, 100% static GitHub Pages compatible Reddit thread fetcher.
 * Automatically resolves mobile /r/<sub>/s/<shareId> links and fetches post + comments CORS-free.
 */
export async function fetchRedditThread(
  inputUrl: string,
  options?: { signal?: AbortSignal }
): Promise<FetchRedditResult> {
  let parsed = parseRedditUrl(inputUrl);
  if (!parsed.valid) {
    throw Object.assign(new Error(parsed.error), { isValidation: true });
  }

  // Seamlessly resolve mobile /r/<sub>/s/<shareId> links into canonical /comments/<id>
  if (parsed.kind === 'share') {
    const resolvedUrl = await resolveMobileShareLink(
      parsed.subreddit,
      parsed.shareId,
      parsed.canonicalUrl,
      options?.signal
    );

    if (resolvedUrl) {
      const reparsed = parseRedditUrl(resolvedUrl);
      if (reparsed.valid && reparsed.kind === 'post') {
        parsed = reparsed;
      }
    }

    if (parsed.kind === 'share') {
      const error = new Error(
        'Could not automatically expand this mobile /s/ link right now. Open it once in your browser and copy the full /comments/ URL, or paste its .json export.'
      ) as Error & { shareFallbackUrl?: string };
      error.shareFallbackUrl = parsed.canonicalUrl;
      throw error;
    }
  }

  // 1. Arctic Shift CORS-enabled API (works natively in every browser on GitHub Pages)
  try {
    const arcticPayload = await fetchViaArcticShift(parsed.postId, options?.signal);
    if (arcticPayload) {
      return {
        rawPayload: arcticPayload,
        resolvedUrl: parsed.canonicalUrl,
        via: 'arctic-shift',
      };
    }
  } catch (err) {
    if (options?.signal?.aborted) throw new Error('Request cancelled.');
    void err;
  }

  // 2. Direct Reddit JSON fallback (for brand-new posts not yet indexed when browser allows)
  for (const endpoint of [parsed.jsonUrl, parsed.oldJsonUrl]) {
    try {
      const rawPayload = await fetchJsonWithTimeout(endpoint, options?.signal);
      return { rawPayload, resolvedUrl: parsed.canonicalUrl, via: 'reddit-direct' };
    } catch (err) {
      if (options?.signal?.aborted) throw new Error('Request cancelled.');
      void err;
    }
  }

  const error = new Error(
    'This thread could not be fetched directly right now (it may be brand-new, private, or rate-limited). Open the raw .json link and paste it in the Paste JSON tab.'
  ) as Error & { jsonFallbackUrl?: string };
  error.jsonFallbackUrl = parsed.jsonUrl;
  throw error;
}
