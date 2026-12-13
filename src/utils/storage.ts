import type { ConversionOptions, HistoryItem } from '../core/types';
import { DEFAULT_OPTIONS } from '../core/markdownGenerator';

const HISTORY_KEY = 'rtm_history_v1';
const OPTIONS_KEY = 'rtm_options_v1';
const THEME_KEY = 'rtm_theme_v1';
const PROXY_KEY = 'rtm_cors_proxy_v1';
const MAX_HISTORY_ITEMS = 12;

export type ThemeMode = 'light' | 'dark';

export function loadTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage quota / private browsing errors
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadOptions(): ConversionOptions {
  try {
    const raw = window.localStorage.getItem(OPTIONS_KEY);
    if (!raw) return DEFAULT_OPTIONS;
    const parsed = JSON.parse(raw) as Partial<ConversionOptions>;
    return {
      ...DEFAULT_OPTIONS,
      ...parsed,
      searchQuery: '', // Always start with a clean search query on reload
    };
  } catch {
    return DEFAULT_OPTIONS;
  }
}

export function saveOptions(options: ConversionOptions): void {
  try {
    window.localStorage.setItem(
      OPTIONS_KEY,
      JSON.stringify({ ...options, searchQuery: '' })
    );
  } catch {
    // Ignore
  }
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as HistoryItem[];
  } catch {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]): void {
  try {
    const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    // If payload exceeds localStorage quota, keep fewer items
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 4)));
    } catch {
      // Ignore
    }
  }
}

export function loadCustomProxy(): string {
  try {
    return window.localStorage.getItem(PROXY_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveCustomProxy(proxyTemplate: string): void {
  try {
    const clean = proxyTemplate.trim();
    if (!clean) {
      window.localStorage.removeItem(PROXY_KEY);
    } else {
      window.localStorage.setItem(PROXY_KEY, clean);
    }
  } catch {
    // Ignore
  }
}
