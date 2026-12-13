import type {
  ParsedRedditThread,
  RedditComment,
  RedditMediaItem,
  RedditPost,
  ThreadSource,
} from './types';

const KNOWN_BOTS = new Set([
  'automoderator',
  'remindmebot',
  'savevideo',
  'wikisummarizerbot',
  'sneakpeekbot',
  'totesmessenger',
  'repostsleuthbot',
  'haikusbot',
  'converter-bot',
  'transcribersofreddit',
  'botdefense',
  'magic_eye_bot',
]);

/**
 * Decodes common HTML entities found in Reddit API payloads and removes zero-width artifacts.
 */
export function decodeRedditText(input: string): string {
  if (!input) return '';
  return input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x200B;|&#8203;|\u200B/gi, '')
    .trim();
}

/**
 * Identifies AutoModerator and common Reddit utility bots without flagging ordinary usernames.
 */
export function isBotAuthor(author: string): boolean {
  const normalized = author.trim();
  if (!normalized || normalized === '[deleted]' || normalized === '[removed]') return false;
  if (KNOWN_BOTS.has(normalized.toLowerCase())) return true;
  if (/[_-]bot$/i.test(normalized)) return true;
  if (/[a-z]Bot$/.test(normalized)) return true;
  return false;
}

interface RawRecord {
  [key: string]: unknown;
}

function asRecord(value: unknown): RawRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as RawRecord)
    : null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function extractMedia(data: RawRecord): RedditMediaItem[] {
  const items: RedditMediaItem[] = [];
  const postUrl = decodeRedditText(asString(data.url_overridden_by_dest) || asString(data.url));
  const isSelf = Boolean(data.is_self);

  // Gallery items
  const galleryData = asRecord(data.gallery_data);
  const mediaMetadata = asRecord(data.media_metadata);
  if (galleryData && Array.isArray(galleryData.items) && mediaMetadata) {
    for (const rawItem of galleryData.items) {
      const item = asRecord(rawItem);
      const mediaId = asString(item?.media_id);
      if (!mediaId) continue;
      const meta = asRecord(mediaMetadata[mediaId]);
      const source = asRecord(meta?.s);
      const imgUrl = decodeRedditText(asString(source?.u) || asString(source?.gif));
      if (imgUrl) {
        items.push({
          type: 'gallery',
          url: imgUrl,
          caption: asString(item?.caption) || undefined,
        });
      }
    }
    return items;
  }

  // Hosted Reddit video
  const secureMedia = asRecord(data.secure_media) ?? asRecord(data.media);
  const redditVideo = asRecord(secureMedia?.reddit_video);
  const videoUrl = decodeRedditText(asString(redditVideo?.fallback_url));
  if (videoUrl) {
    items.push({ type: 'video', url: videoUrl });
    return items;
  }

  // External link or direct image
  if (!isSelf && postUrl && !postUrl.includes('/comments/')) {
    const isImage = /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(postUrl) || postUrl.includes('i.redd.it');
    items.push({
      type: isImage ? 'image' : 'link',
      url: postUrl,
    });
  }

  return items;
}

function parsePostNode(data: RawRecord): RedditPost {
  const permalinkRaw = asString(data.permalink);
  const permalink = permalinkRaw.startsWith('http')
    ? permalinkRaw
    : permalinkRaw
      ? `https://www.reddit.com${permalinkRaw.startsWith('/') ? '' : '/'}${permalinkRaw}`
      : '';

  const crosspostList = Array.isArray(data.crosspost_parent_list)
    ? data.crosspost_parent_list
    : [];
  const firstCrosspost = asRecord(crosspostList[0]);

  const upvoteRatio =
    typeof data.upvote_ratio === 'number' && Number.isFinite(data.upvote_ratio)
      ? data.upvote_ratio
      : null;

  return {
    id: asString(data.id, 'unknown'),
    title: decodeRedditText(asString(data.title, 'Untitled Reddit Thread')),
    subreddit: asString(data.subreddit_name_prefixed) || `r/${asString(data.subreddit, 'reddit')}`,
    author: asString(data.author, '[deleted]'),
    createdUtc: asNumber(data.created_utc, Math.floor(Date.now() / 1000)),
    score: asNumber(data.score, 0),
    upvoteRatio,
    numComments: asNumber(data.num_comments, 0),
    permalink,
    url: decodeRedditText(asString(data.url, permalink)),
    selftext: decodeRedditText(asString(data.selftext)),
    isSelf: Boolean(data.is_self),
    flair: decodeRedditText(asString(data.link_flair_text)) || undefined,
    domain: asString(data.domain) || undefined,
    media: extractMedia(data),
    crosspostParent: firstCrosspost
      ? {
          subreddit:
            asString(firstCrosspost.subreddit_name_prefixed) ||
            `r/${asString(firstCrosspost.subreddit, 'reddit')}`,
          title: decodeRedditText(asString(firstCrosspost.title)),
          permalink: `https://www.reddit.com${asString(firstCrosspost.permalink)}`,
        }
      : undefined,
  };
}

interface ParseStats {
  totalParsedComments: number;
  moreRepliesCount: number;
}

function parseCommentChildren(
  children: unknown[],
  depth: number,
  postAuthor: string,
  stats: ParseStats
): RedditComment[] {
  const results: RedditComment[] = [];

  for (const rawChild of children) {
    const child = asRecord(rawChild);
    if (!child) continue;

    const kind = asString(child.kind);
    const data = asRecord(child.data);
    if (!data) continue;

    if (kind === 'more') {
      const count = asNumber(data.count, 0);
      stats.moreRepliesCount += Math.max(count, Array.isArray(data.children) ? data.children.length : 0);
      continue;
    }

    if (kind !== 't1') continue;

    const author = asString(data.author, '[deleted]');
    const body = decodeRedditText(asString(data.body));
    const isDeleted =
      author === '[deleted]' ||
      author === '[removed]' ||
      body === '[deleted]' ||
      body === '[removed]';

    const permalinkRaw = asString(data.permalink);
    const permalink = permalinkRaw
      ? permalinkRaw.startsWith('http')
        ? permalinkRaw
        : `https://www.reddit.com${permalinkRaw}`
      : '';

    let nestedReplies: RedditComment[] = [];
    const repliesListing = asRecord(data.replies);
    const repliesData = asRecord(repliesListing?.data);
    if (repliesData && Array.isArray(repliesData.children)) {
      nestedReplies = parseCommentChildren(repliesData.children, depth + 1, postAuthor, stats);
    }

    stats.totalParsedComments += 1;

    results.push({
      id: asString(data.id, `c-${stats.totalParsedComments}`),
      author,
      body,
      score: asNumber(data.score, 0),
      createdUtc: asNumber(data.created_utc, 0),
      depth,
      permalink,
      isSubmitter: Boolean(data.is_submitter) || (author !== '[deleted]' && author === postAuthor),
      distinguished: asString(data.distinguished) || undefined,
      stickied: Boolean(data.stickied),
      isDeleted,
      isBot: isBotAuthor(author),
      replies: nestedReplies,
    });
  }

  return results;
}

/**
 * Parses a raw Reddit JSON payload (standard 2-element listing array, single listing, or t3 node)
 * into a clean, normalized thread tree.
 */
export function parseRedditJson(raw: unknown, source: ThreadSource = 'json'): ParsedRedditThread {
  let postData: RawRecord | null = null;
  let commentChildren: unknown[] = [];

  if (Array.isArray(raw)) {
    // Standard thread response: [postListing, commentsListing]
    const postListing = asRecord(raw[0]);
    const postListingData = asRecord(postListing?.data);
    const postChildren = Array.isArray(postListingData?.children) ? postListingData.children : [];
    const firstPostWrapper = asRecord(postChildren[0]);
    if (firstPostWrapper && asString(firstPostWrapper.kind) === 't3') {
      postData = asRecord(firstPostWrapper.data);
    }

    const commentListing = asRecord(raw[1]);
    const commentListingData = asRecord(commentListing?.data);
    if (commentListingData && Array.isArray(commentListingData.children)) {
      commentChildren = commentListingData.children;
    }
  } else {
    const obj = asRecord(raw);
    if (obj) {
      if (asString(obj.kind) === 't3') {
        postData = asRecord(obj.data);
      } else if (asString(obj.kind) === 'Listing') {
        const listingData = asRecord(obj.data);
        const children = Array.isArray(listingData?.children) ? listingData.children : [];
        const first = asRecord(children[0]);
        if (first && asString(first.kind) === 't3') {
          postData = asRecord(first.data);
        }
      } else if (typeof obj.title === 'string' && typeof obj.subreddit === 'string') {
        // Direct unwrapped post data object
        postData = obj;
      }
    }
  }

  if (!postData) {
    throw new Error(
      'Unrecognized Reddit JSON format. Paste the full JSON returned by appending .json to any Reddit thread URL.'
    );
  }

  const post = parsePostNode(postData);
  const stats: ParseStats = { totalParsedComments: 0, moreRepliesCount: 0 };
  const comments = parseCommentChildren(commentChildren, 0, post.author, stats);

  return {
    post,
    comments,
    totalParsedComments: stats.totalParsedComments,
    moreRepliesCount: stats.moreRepliesCount,
    source,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Converts Arctic Shift API responses ({ data: [postObj] } + { data: commentTree[] })
 * into the canonical 2-element Reddit Listing tuple consumed by parseRedditJson.
 */
export function normalizeArcticShiftPayload(
  postResponse: unknown,
  commentsResponse: unknown
): [unknown, unknown] | null {
  const postRec = asRecord(postResponse);
  const posts = Array.isArray(postRec?.data) ? postRec.data : [];
  const firstPost = asRecord(posts[0]);
  if (!firstPost || typeof firstPost.title !== 'string') {
    return null;
  }

  const commentsRec = asRecord(commentsResponse);
  const rawComments = Array.isArray(commentsRec?.data) ? commentsRec.data : [];

  const commentChildren = rawComments
    .map((item) => {
      const rec = asRecord(item);
      if (!rec) return null;
      if (asString(rec.kind) === 't1' && asRecord(rec.data)) {
        return rec;
      }
      // Handle flat comment objects if returned unwrapped
      if (typeof rec.body === 'string') {
        return { kind: 't1', data: rec };
      }
      return null;
    })
    .filter(Boolean);

  return [
    {
      kind: 'Listing',
      data: {
        children: [{ kind: 't3', data: firstPost }],
      },
    },
    {
      kind: 'Listing',
      data: {
        children: commentChildren,
      },
    },
  ];
}
