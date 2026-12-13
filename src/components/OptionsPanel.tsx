import { RotateCcw, Search, X } from 'lucide-react';
import { PRESET_OPTIONS } from '../core/markdownGenerator';
import type { CommentLayout, CommentSort, ConversionOptions, PresetId } from '../core/types';

interface OptionsPanelProps {
  options: ConversionOptions;
  onChange: (next: ConversionOptions) => void;
  onReset: () => void;
}

const PRESETS: { id: Exclude<PresetId, 'custom'>; label: string; hint: string }[] = [
  { id: 'standard', label: 'Standard', hint: 'Clean GFM for reading and notes' },
  { id: 'llm', label: 'LLM Context', hint: 'Compact output, filters noise & bots' },
  { id: 'archive', label: 'Archive', hint: 'YAML frontmatter, links, full tree' },
];

const LAYOUTS: { id: CommentLayout; label: string }[] = [
  { id: 'blockquote', label: 'Blockquotes' },
  { id: 'list', label: 'Nested List' },
  { id: 'headings', label: 'Headings' },
];

interface ToggleRowProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ id, label, checked, onChange }: ToggleRowProps) {
  return (
    <label
      htmlFor={id}
      className="flex items-center justify-between gap-3 py-1.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer select-none"
    >
      <span>{label}</span>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-[#D9480F] dark:accent-orange-500 cursor-pointer"
      />
    </label>
  );
}

export function OptionsPanel({ options, onChange, onReset }: OptionsPanelProps) {
  const update = <K extends keyof ConversionOptions>(key: K, value: ConversionOptions[K]) => {
    onChange({
      ...options,
      preset: key === 'searchQuery' ? options.preset : 'custom',
      [key]: value,
    });
  };

  const applyPreset = (presetId: Exclude<PresetId, 'custom'>) => {
    onChange({
      ...PRESET_OPTIONS[presetId],
      searchQuery: options.searchQuery,
    });
  };

  const activePresetHint =
    options.preset === 'custom'
      ? 'Custom formatting rules active'
      : PRESETS.find((p) => p.id === options.preset)?.hint;

  return (
    <aside
      aria-label="Formatting options"
      className="flex flex-col gap-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Formatting Options
        </h2>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Presets */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Output Preset
        </span>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
          {PRESETS.map((preset) => {
            const active = options.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(preset.id)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-[#D9480F] dark:text-orange-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{activePresetHint}</p>
      </div>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* Filter comments by keyword */}
      <div className="space-y-1.5">
        <label
          htmlFor="comment-search-input"
          className="block text-xs font-medium text-slate-600 dark:text-slate-400"
        >
          Filter Comments by Keyword or Author
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="comment-search-input"
            type="search"
            value={options.searchQuery}
            onChange={(e) => update('searchQuery', e.target.value)}
            placeholder="e.g. FlashAttention or cuda_plumber"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 py-2 pl-8 pr-8 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#D9480F] dark:focus:border-orange-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none"
          />
          {options.searchQuery && (
            <button
              type="button"
              onClick={() => update('searchQuery', '')}
              aria-label="Clear comment filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Comment structure */}
      <div className="space-y-3">
        <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Comment Layout
        </span>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
          {LAYOUTS.map((layout) => {
            const active = options.commentLayout === layout.id;
            return (
              <button
                key={layout.id}
                type="button"
                aria-pressed={active}
                onClick={() => update('commentLayout', layout.id)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'
                }`}
              >
                {layout.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <label
              htmlFor="sort-comments-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Sort Order
            </label>
            <select
              id="sort-comments-select"
              value={options.sortBy}
              onChange={(e) => update('sortBy', e.target.value as CommentSort)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#D9480F] focus:outline-none"
            >
              <option value="original">Reddit Order</option>
              <option value="top">Top Score</option>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="min-score-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Min Score
            </label>
            <select
              id="min-score-select"
              value={options.minScore === null ? 'any' : String(options.minScore)}
              onChange={(e) =>
                update('minScore', e.target.value === 'any' ? null : Number(e.target.value))
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#D9480F] focus:outline-none"
            >
              <option value="any">Any score</option>
              <option value="1">≥ 1 pt</option>
              <option value="2">≥ 2 pts</option>
              <option value="10">≥ 10 pts</option>
              <option value="50">≥ 50 pts</option>
              <option value="100">≥ 100 pts</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="max-depth-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Max Depth
            </label>
            <select
              id="max-depth-select"
              value={String(options.maxDepth)}
              onChange={(e) => update('maxDepth', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#D9480F] focus:outline-none"
            >
              <option value="0">Unlimited</option>
              <option value="1">Top-level only</option>
              <option value="2">2 levels</option>
              <option value="3">3 levels</option>
              <option value="4">4 levels</option>
              <option value="5">5 levels</option>
              <option value="8">8 levels</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="max-comments-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Comment Limit
            </label>
            <select
              id="max-comments-select"
              value={String(options.maxComments)}
              onChange={(e) => update('maxComments', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#D9480F] focus:outline-none"
            >
              <option value="0">All comments</option>
              <option value="25">Up to 25</option>
              <option value="60">Up to 60</option>
              <option value="100">Up to 100</option>
              <option value="250">Up to 250</option>
            </select>
          </div>
        </div>
      </div>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* Content & LLM toggles */}
      <div className="space-y-0.5">
        <span className="block pb-1 text-xs font-medium text-slate-600 dark:text-slate-400">
          Metadata & Noise Reduction
        </span>
        <ToggleRow
          id="opt-frontmatter"
          label="YAML Frontmatter"
          checked={options.includeFrontmatter}
          onChange={(v) => update('includeFrontmatter', v)}
        />
        <ToggleRow
          id="opt-post-meta"
          label="Post Metadata Line"
          checked={options.includePostMeta}
          onChange={(v) => update('includePostMeta', v)}
        />
        <ToggleRow
          id="opt-comments"
          label="Include Comments"
          checked={options.includeComments}
          onChange={(v) => update('includeComments', v)}
        />
        <ToggleRow
          id="opt-strip-deleted"
          label="Strip Deleted & Removed"
          checked={options.stripDeleted}
          onChange={(v) => update('stripDeleted', v)}
        />
        <ToggleRow
          id="opt-filter-bots"
          label="Filter AutoModerator & Bots"
          checked={options.filterBots}
          onChange={(v) => update('filterBots', v)}
        />
        <ToggleRow
          id="opt-highlight-op"
          label="Mark OP Replies [OP]"
          checked={options.highlightOp}
          onChange={(v) => update('highlightOp', v)}
        />
        <ToggleRow
          id="opt-timestamps"
          label="Include Dates"
          checked={options.includeTimestamps}
          onChange={(v) => update('includeTimestamps', v)}
        />
        <ToggleRow
          id="opt-permalinks"
          label="Include Permalinks"
          checked={options.includePermalinks}
          onChange={(v) => update('includePermalinks', v)}
        />
        <ToggleRow
          id="opt-compact"
          label="Compact Whitespace"
          checked={options.compactMode}
          onChange={(v) => update('compactMode', v)}
        />
      </div>
    </aside>
  );
}
