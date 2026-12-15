import type { AiProviderId } from '../core/aiPrompt';

interface AiLogoProps {
  provider: AiProviderId;
  className?: string;
}

/**
 * Simple, cute, crisp vector brand marks for ChatGPT, Gemini, and Claude.
 */
export function AiProviderLogo({ provider, className = 'h-4 w-4' }: AiLogoProps) {
  if (provider === 'chatgpt') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={`${className} text-emerald-600 dark:text-emerald-400`}
      >
        <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="2.2" />
          <path d="M12 4.2a3.3 3.3 0 0 1 3.2 2.4l.7 2.4-2.1 1.2" />
          <path d="M18.8 8.1a3.3 3.3 0 0 1-.5 4l-1.7 1.8-2.1-1.2" />
          <path d="M18.8 15.9a3.3 3.3 0 0 1-3.7 1.6l-2.4-.6v-2.4" />
          <path d="M12 19.8a3.3 3.3 0 0 1-3.2-2.4l-.7-2.4 2.1-1.2" />
          <path d="M5.2 15.9a3.3 3.3 0 0 1 .5-4l1.7-1.8 2.1 1.2" />
          <path d="M5.2 8.1a3.3 3.3 0 0 1 3.7-1.6l2.4.6v2.4" />
        </g>
      </svg>
    );
  }

  if (provider === 'gemini') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={`${className} text-blue-500 dark:text-sky-400`}
      >
        <path
          d="M11.5 3.5c.6 4.4 3.6 7.4 8 8-4.4.6-7.4 3.6-8 8-.6-4.4-3.6-7.4-8-8 4.4-.6 7.4-3.6 8-8Z"
          fill="currentColor"
        />
        <path
          d="M19.2 4.2c.25 1.35 1.15 2.25 2.5 2.5-1.35.25-2.25 1.15-2.5 2.5-.25-1.35-1.15-2.25-2.5-2.5 1.35-.25 2.25-1.15 2.5-2.5Z"
          fill="currentColor"
          opacity="0.7"
        />
      </svg>
    );
  }

  // Claude: cute warm 8-ray rounded sunburst
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`${className} text-[#D97757] dark:text-[#E89172]`}
    >
      <g stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
        <line x1="12" y1="3.5" x2="12" y2="8.2" />
        <line x1="12" y1="15.8" x2="12" y2="20.5" />
        <line x1="3.5" y1="12" x2="8.2" y2="12" />
        <line x1="15.8" y1="12" x2="20.5" y2="12" />
        <line x1="6" y1="6" x2="9.3" y2="9.3" />
        <line x1="14.7" y1="14.7" x2="18" y2="18" />
        <line x1="18" y1="6" x2="14.7" y2="9.3" />
        <line x1="9.3" y1="14.7" x2="6" y2="18" />
      </g>
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}
