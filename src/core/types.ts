export type CommentLayout = 'blockquote' | 'list' | 'headings';
export type CommentSort = 'original' | 'top' | 'newest' | 'oldest';
export type PresetId = 'standard' | 'llm' | 'archive' | 'custom';
export type ThreadSource = 'url' | 'json' | 'sample';

export interface ConversionOptions {
  preset: PresetId;
  commentLayout: CommentLayout;
  includeFrontmatter: boolean;
  includePostMeta: boolean;
  includeComments: boolean;
  includePermalinks: boolean;
  includeTimestamps: boolean;
  maxDepth: number; // 0 = unlimited
  maxComments: number; // 0 = unlimited
  minScore: number | null;
  sortBy: CommentSort;
  stripDeleted: boolean;
  filterBots: boolean;
  highlightOp: boolean;
  compactMode: boolean;
  searchQuery: string;
}

export interface RedditMediaItem {
  type: 'image' | 'video' | 'link' | 'gallery';
  url: string;
  caption?: string;
}

export interface RedditPost {
  id: string;
  title: string;
  subreddit: string;
  author: string;
  createdUtc: number;
  score: number;
  upvoteRatio: number | null;
  numComments: number;
  permalink: string;
  url: string;
  selftext: string;
  isSelf: boolean;
  flair?: string;
  domain?: string;
  media: RedditMediaItem[];
  crosspostParent?: {
    subreddit: string;
    title: string;
    permalink: string;
  };
}

export interface RedditComment {
  id: string;
  author: string;
  body: string;
  score: number;
  createdUtc: number;
  depth: number;
  permalink: string;
  isSubmitter: boolean;
  distinguished?: string;
  stickied: boolean;
  isDeleted: boolean;
  isBot: boolean;
  replies: RedditComment[];
}

export interface ParsedRedditThread {
  post: RedditPost;
  comments: RedditComment[];
  totalParsedComments: number;
  moreRepliesCount: number;
  source: ThreadSource;
  fetchedAt: string;
}

export interface ConversionMetrics {
  tokens: number;
  rawTokens: number;
  tokenSavingsPct: number;
  words: number;
  chars: number;
  includedComments: number;
  totalComments: number;
  filteredOutComments: number;
  durationMs: number;
}

export interface ConversionResult {
  markdown: string;
  filename: string;
  metrics: ConversionMetrics;
  includedCommentIds: Set<string>;
}

export interface HistoryItem {
  id: string;
  postId: string;
  title: string;
  subreddit: string;
  author: string;
  permalink: string;
  convertedAt: string;
  commentCount: number;
  tokens: number;
  source: ThreadSource;
  rawPayload: unknown;
}
