import { useRef, useState } from 'react';
import { ArrowRight, ExternalLink, FileJson, Link2, Loader2, Upload, X } from 'lucide-react';

export type InputMode = 'url' | 'json';

interface InputBarProps {
  urlValue: string;
  onUrlChange: (value: string) => void;
  onFetchUrl: (url: string) => void;
  onConvertRawJson: (rawText: string) => void;
  isLoading: boolean;
  error: { message: string; jsonFallbackUrl?: string; shareFallbackUrl?: string } | null;
  onClearError: () => void;
}

export function InputBar({
  urlValue,
  onUrlChange,
  onFetchUrl,
  onConvertRawJson,
  isLoading,
  error,
  onClearError,
}: InputBarProps) {
  const [inputMode, setInputMode] = useState<InputMode>('url');
  const [rawJsonText, setRawJsonText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFetchUrl(urlValue);
  };

  const handleJsonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConvertRawJson(rawJsonText);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawJsonText(content);
      onConvertRawJson(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section
      aria-label="Thread input"
      className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-4 sm:py-5">
        <div className="flex flex-col gap-3">
          {/* Input mode segmented control */}
          <div className="flex items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Input method"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'url'}
                onClick={() => {
                  setInputMode('url');
                  onClearError();
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  inputMode === 'url'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
                }`}
              >
                <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Reddit URL
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'json'}
                onClick={() => {
                  setInputMode('json');
                  onClearError();
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  inputMode === 'json'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
                }`}
              >
                <FileJson className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Paste JSON
              </button>
            </div>
          </div>

          {/* URL form */}
          {inputMode === 'url' ? (
            <form onSubmit={handleUrlSubmit} className="space-y-2" noValidate>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <label htmlFor="reddit-url-input" className="sr-only">
                    Reddit thread URL
                  </label>
                  <input
                    id="reddit-url-input"
                    type="text"
                    inputMode="url"
                    value={urlValue}
                    onChange={(e) => {
                      onUrlChange(e.target.value);
                      if (error) onClearError();
                    }}
                    placeholder="Paste any Reddit post or mobile /s/ share link..."
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2.5 pr-9 font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#D9480F] dark:focus:border-orange-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#D9480F]/20"
                  />
                  {urlValue && (
                    <button
                      type="button"
                      onClick={() => {
                        onUrlChange('');
                        onClearError();
                      }}
                      aria-label="Clear URL input"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 disabled:opacity-60 px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9480F]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Converting…
                    </>
                  ) : (
                    <>
                      Convert Thread
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Supports reddit.com links, mobile app /s/ share links, old.reddit.com, and redd.it URLs.
              </p>
            </form>
          ) : (
            /* Paste / Upload JSON form */
            <form onSubmit={handleJsonSubmit} className="space-y-2.5" noValidate>
              <div>
                <label htmlFor="reddit-json-input" className="sr-only">
                  Raw Reddit JSON payload
                </label>
                <textarea
                  id="reddit-json-input"
                  rows={4}
                  value={rawJsonText}
                  onChange={(e) => {
                    setRawJsonText(e.target.value);
                    if (error) onClearError();
                  }}
                  placeholder='Paste the JSON returned when appending ".json" to any Reddit thread URL'
                  spellCheck={false}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#D9480F] dark:focus:border-orange-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#D9480F]/20"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                    aria-label="Upload Reddit JSON file"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload .json file
                  </button>
                  {rawJsonText && (
                    <button
                      type="button"
                      onClick={() => {
                        setRawJsonText('');
                        onClearError();
                      }}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 px-2 py-1"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Convert JSON
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          )}

          {/* Explicit error banner */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="leading-relaxed">{error.message}</p>
                <button
                  type="button"
                  onClick={onClearError}
                  aria-label="Dismiss error"
                  className="-mt-0.5 -mr-1 shrink-0 rounded p-1 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {(error.shareFallbackUrl || error.jsonFallbackUrl) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-red-200/70 dark:border-red-900/50 pt-2.5">
                  {error.shareFallbackUrl && (
                    <a
                      href={error.shareFallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-900 dark:text-red-100 underline underline-offset-4 whitespace-nowrap"
                    >
                      Open share link
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {error.jsonFallbackUrl && (
                    <a
                      href={error.jsonFallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-900 dark:text-red-100 underline underline-offset-4 whitespace-nowrap"
                    >
                      Open raw .json
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setInputMode('json');
                      onClearError();
                    }}
                    className="text-xs font-semibold text-red-900 dark:text-red-100 underline underline-offset-4 whitespace-nowrap"
                  >
                    Switch to Paste JSON
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
