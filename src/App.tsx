import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_OPTIONS,
  generateCombinedMarkdown,
  generateMarkdown,
} from './core/markdownGenerator';
import { parseRedditJson } from './core/redditParser';
import type { ConversionOptions, HistoryItem, ParsedRedditThread } from './core/types';
import { fetchRedditThread } from './utils/redditFetcher';
import {
  loadHistory,
  loadOptions,
  loadTheme,
  saveHistory,
  saveOptions,
  saveTheme,
  type ThemeMode,
} from './utils/storage';
import { Header, type ActivePage } from './components/Header';
import { InputBar } from './components/InputBar';
import { OptionsPanel } from './components/OptionsPanel';
import { OutputWorkspace } from './components/OutputWorkspace';
import { HistoryView } from './components/HistoryView';

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function App() {
  const [activePage, setActivePage] = useState<ActivePage>('workspace');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [options, setOptions] = useState<ConversionOptions>(() => loadOptions());
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());

  const [urlInput, setUrlInput] = useState('');
  const [rawPayload, setRawPayload] = useState<unknown>(null);
  const [threads, setThreads] = useState<ParsedRedditThread[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState<string | null>(null);
  const [error, setError] = useState<{
    message: string;
    jsonFallbackUrl?: string;
    shareFallbackUrl?: string;
  } | null>(null);
  const [mobileOptionsOpen, setMobileOptionsOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist user preferences
  useEffect(() => {
    saveOptions(options);
  }, [options]);

  // Recompute Markdown reactively whenever threads or options change
  const conversionResult = useMemo(() => {
    if (threads.length === 0) return null;
    return generateCombinedMarkdown(threads, options);
  }, [threads, options]);

  const recordHistory = (
    parsedThread: ParsedRedditThread,
    payload: unknown,
    tokens: number
  ) => {
    const entry: HistoryItem = {
      id: `${parsedThread.post.id}-${Date.now()}`,
      postId: parsedThread.post.id,
      title: parsedThread.post.title,
      subreddit: parsedThread.post.subreddit,
      author: parsedThread.post.author,
      permalink: parsedThread.post.permalink,
      convertedAt: new Date().toISOString(),
      commentCount: parsedThread.totalParsedComments,
      tokens,
      source: parsedThread.source,
      rawPayload: payload,
    };

    setHistory((prev) => {
      const deduped = prev.filter((item) => item.postId !== entry.postId);
      const next = [entry, ...deduped].slice(0, 12);
      saveHistory(next);
      return next;
    });
  };

  const handleFetchUrl = async (rawUrl: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setIsLoading(true);
    setLoadingStatus(null);

    try {
      const { rawPayload: fetched } = await fetchRedditThread(rawUrl, {
        signal: controller.signal,
      });
      const parsed = parseRedditJson(fetched, 'url');
      const compiled = generateMarkdown(parsed, options);
      setRawPayload(fetched);
      setThreads([parsed]);
      recordHistory(parsed, fetched, compiled.metrics.tokens);
    } catch (err) {
      if (err instanceof Error && err.message === 'Request cancelled.') return;
      const errObj = err as Error & { jsonFallbackUrl?: string; shareFallbackUrl?: string };
      setError({
        message: errObj.message || 'Unable to fetch that Reddit thread.',
        jsonFallbackUrl: errObj.jsonFallbackUrl,
        shareFallbackUrl: errObj.shareFallbackUrl,
      });
    } finally {
      setIsLoading(false);
      setLoadingStatus(null);
    }
  };

  const handleFetchMultipleUrls = async (rawUrls: string[]) => {
    const uniqueUrls = Array.from(
      new Set(rawUrls.map((u) => u.trim()).filter(Boolean))
    );

    if (uniqueUrls.length === 0) {
      setError({ message: 'Add at least one Reddit link to combine.' });
      return;
    }

    if (uniqueUrls.length === 1) {
      await handleFetchUrl(uniqueUrls[0]);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setIsLoading(true);

    const parsedBatch: ParsedRedditThread[] = [];
    const payloadBatch: unknown[] = [];
    const failedUrls: string[] = [];

    try {
      for (let i = 0; i < uniqueUrls.length; i += 1) {
        if (controller.signal.aborted) return;
        setLoadingStatus(`Fetching ${i + 1} of ${uniqueUrls.length}…`);

        try {
          const { rawPayload: fetched } = await fetchRedditThread(uniqueUrls[i], {
            signal: controller.signal,
          });
          const parsed = parseRedditJson(fetched, 'url');
          const singleCompiled = generateMarkdown(parsed, options);
          parsedBatch.push(parsed);
          payloadBatch.push(fetched);
          recordHistory(parsed, fetched, singleCompiled.metrics.tokens);
        } catch (err) {
          if (err instanceof Error && err.message === 'Request cancelled.') return;
          failedUrls.push(`#${i + 1}`);
        }
      }

      if (parsedBatch.length === 0) {
        setError({
          message:
            'None of those Reddit links could be fetched right now. Check the URLs or try Paste JSON for restricted posts.',
        });
        return;
      }

      setRawPayload(payloadBatch);
      setThreads(parsedBatch);

      if (failedUrls.length > 0) {
        setError({
          message: `Combined ${parsedBatch.length} of ${uniqueUrls.length} threads. Link ${failedUrls.join(', ')} could not be fetched.`,
        });
      }
    } finally {
      setIsLoading(false);
      setLoadingStatus(null);
    }
  };

  const handleConvertRawJson = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setError({ message: 'Paste a Reddit JSON payload or upload a .json file to convert.' });
      return;
    }

    setError(null);
    try {
      const parsedJson: unknown = JSON.parse(trimmed);
      const parsedThread = parseRedditJson(parsedJson, 'json');
      const compiled = generateMarkdown(parsedThread, options);
      setRawPayload(parsedJson);
      setThreads([parsedThread]);
      recordHistory(parsedThread, parsedJson, compiled.metrics.tokens);
    } catch (err) {
      setError({
        message:
          err instanceof Error
            ? err.message
            : 'Invalid JSON input. Ensure you copied the complete Reddit .json document.',
      });
    }
  };

  const handleDownloadMarkdown = () => {
    if (!conversionResult) return;
    triggerDownload(
      conversionResult.markdown,
      conversionResult.filename,
      'text/markdown;charset=utf-8'
    );
  };

  const handleDownloadJson = () => {
    if (threads.length === 0 || !conversionResult) return;
    const jsonName = conversionResult.filename.replace(/\.md$/, '.json');
    const payload =
      threads.length === 1
        ? {
            post: threads[0].post,
            comments: threads[0].comments,
            metrics: conversionResult.metrics,
            rawPayloadAvailable: Boolean(rawPayload),
          }
        : {
            threads: threads.map((t) => ({ post: t.post, comments: t.comments })),
            metrics: conversionResult.metrics,
            rawPayloadAvailable: Boolean(rawPayload),
          };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      jsonName,
      'application/json;charset=utf-8'
    );
  };

  const handleOpenHistoryItem = (item: HistoryItem) => {
    try {
      const parsed = parseRedditJson(item.rawPayload, item.source);
      setRawPayload(item.rawPayload);
      setThreads([parsed]);
      setError(null);
      setActivePage('workspace');
    } catch {
      setError({ message: 'Saved history entry could not be restored.' });
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        onDownloadMarkdown={handleDownloadMarkdown}
        canDownload={Boolean(conversionResult)}
        historyCount={history.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <main className="flex-1">
        {activePage === 'workspace' && (
          <>
            <InputBar
              urlValue={urlInput}
              onUrlChange={setUrlInput}
              onFetchUrl={handleFetchUrl}
              onFetchMultipleUrls={handleFetchMultipleUrls}
              onConvertRawJson={handleConvertRawJson}
              isLoading={isLoading}
              loadingStatus={loadingStatus}
              error={error}
              onClearError={() => setError(null)}
            />

            <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-6">
              <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] items-start gap-6">
                {/* Desktop formatting sidebar */}
                <div className="hidden lg:block lg:sticky lg:top-20">
                  <OptionsPanel
                    options={options}
                    onChange={setOptions}
                    onReset={() => setOptions(DEFAULT_OPTIONS)}
                  />
                </div>

                {/* Main output workspace */}
                <OutputWorkspace
                  threads={threads}
                  result={conversionResult}
                  isLoading={isLoading}
                  onDownloadMarkdown={handleDownloadMarkdown}
                  onDownloadJson={handleDownloadJson}
                  onOpenMobileOptions={() => setMobileOptionsOpen(true)}
                />
              </div>
            </div>

            {/* Mobile formatting options drawer */}
            {mobileOptionsOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Formatting options"
                className="fixed inset-0 z-50 flex lg:hidden justify-end bg-slate-950/50 backdrop-blur-[2px]"
              >
                <div className="relative h-full w-full max-w-sm overflow-y-auto bg-[#FAFAFB] dark:bg-[#0B0F17] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Formatting Options
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileOptionsOpen(false)}
                      aria-label="Close formatting options"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <OptionsPanel
                    options={options}
                    onChange={setOptions}
                    onReset={() => setOptions(DEFAULT_OPTIONS)}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {activePage === 'history' && (
          <HistoryView
            items={history}
            onOpenItem={handleOpenHistoryItem}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
            onReturnToWorkspace={() => setActivePage('workspace')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F17]">
        <div className="mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1440px] px-4 sm:px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
          <span>Reddit to Markdown</span>
          <span>100% client-side conversion</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
