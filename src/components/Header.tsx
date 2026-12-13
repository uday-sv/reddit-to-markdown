import { Download, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../utils/storage';

export type ActivePage = 'workspace' | 'history';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onDownloadMarkdown: () => void;
  canDownload: boolean;
  historyCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: ActivePage; label: string }[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'history', label: 'History' },
];

export function Header({
  activePage,
  onNavigate,
  onDownloadMarkdown,
  canDownload,
  historyCount,
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-element Brand wordmark */}
        <a
          href="#workspace"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('workspace');
          }}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9480F]"
        >
          Reddit to Markdown
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            const displayLabel =
              item.id === 'history' && historyCount > 0 ? `History (${historyCount})` : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9480F] ${
                  isActive
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {displayLabel}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#D9480F] dark:bg-orange-500"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme adjuster + primary export action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownloadMarkdown}
            disabled={!canDownload}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D9480F] hover:bg-[#C2410C] dark:bg-orange-600 dark:hover:bg-orange-500 disabled:opacity-45 disabled:pointer-events-none px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9480F]"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Download .md</span>
            <span className="sm:hidden">Export</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9480F]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row (< sm) */}
      <nav
        aria-label="Mobile navigation"
        className="flex sm:hidden items-center gap-6 border-t border-slate-100 dark:border-slate-800/80 px-4"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.id;
          const displayLabel =
            item.id === 'history' && historyCount > 0 ? `History (${historyCount})` : item.label;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {displayLabel}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[#D9480F] dark:bg-orange-500"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
