import { ArrowUpRight, Trash2 } from 'lucide-react';
import type { HistoryItem } from '../core/types';

interface HistoryViewProps {
  items: HistoryItem[];
  onOpenItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onReturnToWorkspace: () => void;
}

export function HistoryView({
  items,
  onOpenItem,
  onDeleteItem,
  onClearAll,
  onReturnToWorkspace,
}: HistoryViewProps) {
  return (
    <section className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Local Conversion History
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Recent conversions saved locally in your browser&apos;s storage. Nothing leaves your device.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
          >
            Clear History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            No saved conversions yet
          </h2>
          <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
            Convert any Reddit URL or pasted JSON payload in the workspace and it will automatically
            appear here for instant offline reopening.
          </p>
          <button
            type="button"
            onClick={onReturnToWorkspace}
            className="rounded-lg bg-[#D9480F] hover:bg-[#C2410C] px-4 py-2 text-xs font-medium text-white transition-colors"
          >
            Go to Workspace
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-200 dark:divide-slate-800">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/50 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <h2 className="truncate font-display text-sm font-semibold text-slate-950 dark:text-white">
                  {item.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.subreddit}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>u/{item.author}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.commentCount} comments</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {item.tokens.toLocaleString()} tokens
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(item.convertedAt).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 transition-colors whitespace-nowrap"
                >
                  Reopen
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Delete "${item.title}" from history`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
