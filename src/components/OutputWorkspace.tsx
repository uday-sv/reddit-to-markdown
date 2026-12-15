import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileJson,
  ListTree,
  Pencil,
  SlidersHorizontal,
} from 'lucide-react';
import {
  buildAiProviderTarget,
  buildAiSummaryPrompt,
  DEFAULT_SUMMARY_PROMPT,
  type AiProviderId,
} from '../core/aiPrompt';
import type { ConversionResult, ParsedRedditThread, RedditComment } from '../core/types';
import { AiProviderLogo } from './AiLogos';
import { SafeMarkdownPreview } from './SafeMarkdownPreview';

type OutputTab = 'markdown' | 'preview' | 'outline';

interface OutputWorkspaceProps {
  threads: ParsedRedditThread[];
  result: ConversionResult | null;
  isLoading: boolean;
  onDownloadMarkdown: () => void;
  onDownloadJson: () => void;
  onOpenMobileOptions: () => void;
}

const INDENT_CLASSES = ['pl-0', 'pl-5', 'pl-10', 'pl-14', 'pl-20', 'pl-24'];
const AI_PROVIDERS: AiProviderId[] = ['chatgpt', 'gemini', 'claude'];

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.className = 'fixed -left-[9999px]';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

function OutlineNode({
  comment,
  includedIds,
  idPrefix = '',
}: {
  comment: RedditComment;
  includedIds: Set<string>;
  idPrefix?: string;
}) {
  const included = includedIds.has(idPrefix ? `${idPrefix}${comment.id}` : comment.id);
  const indent = INDENT_CLASSES[Math.min(comment.depth, INDENT_CLASSES.length - 1)];

  return (
    <div className={indent}>
      <div
        className={`flex flex-col gap-1 border-b border-slate-100 dark:border-slate-800/80 py-2.5 ${
          included ? '' : 'opacity-45'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            u/{comment.author}
          </span>
          {comment.isSubmitter && (
            <span className="font-mono font-semibold text-[#D9480F] dark:text-orange-400">
              OP
            </span>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{comment.score} pts</span>
          <span aria-hidden="true">·</span>
          <span>{included ? 'Included' : 'Filtered out'}</span>
          {comment.isBot && (
            <>
              <span aria-hidden="true">·</span>
              <span>Bot</span>
            </>
          )}
          {comment.isDeleted && (
            <>
              <span aria-hidden="true">·</span>
              <span>Deleted</span>
            </>
          )}
        </div>
        <p className="line-clamp-2 text-sm text-slate-700 dark:text-slate-300">
          {comment.body || '(empty comment)'}
        </p>
      </div>
      {comment.replies.length > 0 && (
        <div>
          {comment.replies.map((reply) => (
            <OutlineNode
              key={reply.id}
              comment={reply}
              includedIds={includedIds}
              idPrefix={idPrefix}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function OutputWorkspace({
  threads,
  result,
  isLoading,
  onDownloadMarkdown,
  onDownloadJson,
  onOpenMobileOptions,
}: OutputWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<OutputTab>('markdown');
  const [copied, setCopied] = useState(false);
  const [summaryPrompt, setSummaryPrompt] = useState(DEFAULT_SUMMARY_PROMPT);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState<string | null>(null);

  const fullAiPrompt = useMemo(() => {
    if (!result) return '';
    return buildAiSummaryPrompt(result.markdown, summaryPrompt);
  }, [result, summaryPrompt]);

  const aiTargets = useMemo(() => {
    if (!result) return [];
    return AI_PROVIDERS.map((id) => buildAiProviderTarget(id, result.markdown, summaryPrompt));
  }, [result, summaryPrompt]);

  const chatgptTarget = aiTargets.find((t) => t.id === 'chatgpt');

  const handleCopy = async () => {
    if (!result) return;
    await copyTextToClipboard(result.markdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleAiLaunch = (label: string, prefilledInUrl: boolean, wasTruncated: boolean) => {
    if (!fullAiPrompt) return;
    void copyTextToClipboard(fullAiPrompt);
    if (prefilledInUrl) {
      setAiStatusMessage(
        wasTruncated
          ? `Opened ${label} pre-filled & copied full thread to clipboard.`
          : `Opened ${label} with post & prompt ready to send.`
      );
    } else {
      setAiStatusMessage(`Copied post + summary prompt — paste in ${label}.`);
    }
    window.setTimeout(() => setAiStatusMessage(null), 4500);
  };

  if (isLoading) {
    return (
      <section
        aria-label="Loading thread"
        aria-busy="true"
        className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5"
      >
        <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="mt-3 space-y-2.5">
          <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-28 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/50" />
        </div>
      </section>
    );
  }

  const primaryThread = threads[0] ?? null;

  if (!primaryThread || !result) {
    return (
      <section
        aria-label="Empty workspace"
        className="flex flex-col gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8"
      >
        <div className="space-y-1.5">
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            Convert any Reddit thread to clean Markdown
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Paste a Reddit post URL or a mobile app <code className="font-mono">/s/</code> share
            link above to generate token-optimized Markdown ready for notes, ChatGPT, Gemini, or Claude.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={onOpenMobileOptions}
            className="inline-flex lg:hidden items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Formatting Options
          </button>
          <span>Runs 100% in your browser · Strips bots &amp; deleted branches · One-click AI summary</span>
        </div>
      </section>
    );
  }

  const isCombined = threads.length > 1;
  const { post } = primaryThread;
  const { metrics } = result;
  const uniqueSubreddits = Array.from(new Set(threads.map((t) => t.post.subreddit)));

  return (
    <section
      aria-label="Converted Markdown workspace"
      className="flex min-w-0 flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
    >
      {/* Compact thread summary + single-flow metadata & inline tabular metrics */}
      <div
        className={`border-b border-slate-200 dark:border-slate-800 px-4 sm:px-5 ${
          isCombined ? 'py-2 space-y-1.5' : 'py-3 space-y-2'
        }`}
      >
        {isCombined ? (
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h1 className="font-display text-sm sm:text-[15px] font-bold leading-tight text-slate-950 dark:text-white">
                {threads.length} Posts Combined
              </h1>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {uniqueSubreddits.join(' · ')}
              </span>
            </div>
            <ol className="space-y-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
              {threads.map((item, idx) => (
                <li key={`${item.post.id}-${idx}`} className="truncate">
                  <span className="font-mono font-semibold text-slate-500 dark:text-slate-300 mr-1.5">
                    {idx + 1}.
                  </span>
                  {item.post.title}
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <>
            <h1 className="font-display text-base sm:text-lg font-bold leading-snug text-slate-950 dark:text-white">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">{post.subreddit}</span>
              <span aria-hidden="true">·</span>
              <span>u/{post.author}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{post.score.toLocaleString()} pts</span>
              {post.flair && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{post.flair}</span>
                </>
              )}
            </div>
          </>
        )}

        {/* Compact inline metrics strip */}
        <dl
          data-testid="metrics-strip"
          className={`flex flex-wrap items-center gap-x-3 sm:gap-x-2.5 gap-y-1 border-t border-slate-100 dark:border-slate-800/80 text-xs ${
            isCombined ? 'pt-1.5' : 'pt-2'
          }`}
        >
          <div className="inline-flex items-baseline gap-1.5">
            <dt className="text-slate-500 dark:text-slate-400">Tokens</dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              <span data-testid="metric-tokens">{metrics.tokens.toLocaleString()}</span>
              {metrics.tokenSavingsPct > 0 && (
                <span className="ml-1 font-medium text-emerald-700 dark:text-emerald-400">
                  (-{metrics.tokenSavingsPct}%)
                </span>
              )}
            </dd>
          </div>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
          <div className="inline-flex items-baseline gap-1.5">
            <dt className="text-slate-500 dark:text-slate-400">Words</dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.words.toLocaleString()}
            </dd>
          </div>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
          <div className="inline-flex items-baseline gap-1.5">
            <dt className="text-slate-500 dark:text-slate-400">Comments</dt>
            <dd
              data-testid="metric-comments"
              className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100"
            >
              {metrics.includedComments}/{metrics.totalComments}
            </dd>
          </div>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
          <div className="inline-flex items-baseline gap-1.5">
            <dt className="text-slate-500 dark:text-slate-400">Time</dt>
            <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.durationMs.toFixed(1)} ms
            </dd>
          </div>
        </dl>
      </div>

      {/* One-line AI Summarize Bar (below thread info, above Markdown context) */}
      <div
        aria-label="Summarize in AI assistants"
        className="border-b border-slate-200 dark:border-slate-800 px-3.5 sm:px-5 py-2 space-y-2"
      >
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto min-w-0">
            {chatgptTarget && (
              <a
                href={chatgptTarget.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  handleAiLaunch(
                    'ChatGPT',
                    chatgptTarget.prefilledInUrl,
                    chatgptTarget.wasTruncated
                  )
                }
                className="inline-flex items-center gap-1 rounded-md bg-[#D9480F] hover:bg-[#C2410C] dark:bg-orange-600 dark:hover:bg-orange-500 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
              >
                Summarize
                <ArrowUpRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}

            {aiTargets.map((target) => (
              <a
                key={target.id}
                href={target.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open in ${target.label}`}
                title={target.label}
                onClick={() =>
                  handleAiLaunch(target.label, target.prefilledInUrl, target.wasTruncated)
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 hover:scale-105 transition-all shrink-0"
              >
                <AiProviderLogo provider={target.id} className="h-4 w-4" />
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setEditingPrompt((v) => !v)}
            aria-expanded={editingPrompt}
            aria-label="Edit summary prompt"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {aiStatusMessage && (
          <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {aiStatusMessage}
          </p>
        )}

        {editingPrompt && (
          <div className="space-y-1">
            <label
              htmlFor="ai-summary-prompt"
              className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
            >
              Prompt attached below the Reddit Markdown
            </label>
            <input
              id="ai-summary-prompt"
              type="text"
              value={summaryPrompt}
              onChange={(e) => setSummaryPrompt(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:border-[#D9480F] dark:focus:border-orange-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* View tabs & export toolbar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 sm:px-5 py-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div
            role="tablist"
            aria-label="Output format view"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'markdown'}
              onClick={() => setActiveTab('markdown')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'markdown'
                  ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              Markdown
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={() => setActiveTab('preview')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'preview'
                  ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Preview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'outline'}
              onClick={() => setActiveTab('outline')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'outline'
                  ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
              }`}
            >
              <ListTree className="h-3.5 w-3.5" aria-hidden="true" />
              Outline
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileOptions}
            className="inline-flex lg:hidden items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Options
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
                <span className="hidden sm:inline">Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadJson}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={onDownloadMarkdown}
            aria-label={`Download ${result.filename}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap min-w-0"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="max-w-[125px] sm:max-w-[165px] truncate font-mono">{result.filename}</span>
          </button>
        </div>
      </div>

      {/* Main output viewport */}
      <div className="min-h-[340px] p-4 sm:p-5">
        {activeTab === 'markdown' && (
          <pre
            data-testid="markdown-output"
            className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-slate-200"
          >
            {result.markdown}
          </pre>
        )}

        {activeTab === 'preview' && (
          <div data-testid="preview-output">
            <SafeMarkdownPreview markdown={result.markdown} />
          </div>
        )}

        {activeTab === 'outline' && (
          <div data-testid="outline-output" className="space-y-4">
            {isCombined ? (
              threads.map((item, idx) => (
                <div key={`${item.post.id}-${idx}`} className="space-y-1">
                  <div className="border-b border-slate-200 dark:border-slate-800 pb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {idx + 1}. {item.post.title}{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      ({item.post.subreddit})
                    </span>
                  </div>
                  {item.comments.length === 0 ? (
                    <p className="py-1.5 text-xs text-slate-500 dark:text-slate-400">
                      No parsed comments in this thread.
                    </p>
                  ) : (
                    item.comments.map((comment) => (
                      <OutlineNode
                        key={comment.id}
                        comment={comment}
                        includedIds={result.includedCommentIds}
                        idPrefix={`${item.post.id}:`}
                      />
                    ))
                  )}
                </div>
              ))
            ) : primaryThread.comments.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                This post has no parsed comments.
              </p>
            ) : (
              primaryThread.comments.map((comment) => (
                <OutlineNode
                  key={comment.id}
                  comment={comment}
                  includedIds={result.includedCommentIds}
                />
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
}
