export type AiProviderId = 'chatgpt' | 'gemini' | 'claude';

export const DEFAULT_SUMMARY_PROMPT =
  'Summarize the Reddit post and discussion above: highlight the core topic or question, key insights from the comments, notable disagreements or caveats, and practical takeaways.';

const MAX_ENCODED_QUERY_LENGTH = 3400;

/**
 * Combines the converted Reddit Markdown with a clear summarization instruction below it.
 */
export function buildAiSummaryPrompt(markdown: string, instruction = DEFAULT_SUMMARY_PROMPT): string {
  const cleanMarkdown = markdown.trim();
  const cleanInstruction = instruction.trim() || DEFAULT_SUMMARY_PROMPT;
  if (!cleanMarkdown) return cleanInstruction;
  return `${cleanMarkdown}\n\n---\n\nPrompt:\n${cleanInstruction}`;
}

export interface AiProviderTarget {
  id: AiProviderId;
  label: string;
  href: string;
  prefilledInUrl: boolean;
}

/**
 * Builds direct web/app links for ChatGPT, Gemini, and Claude.
 * Pre-fills ?q= for ChatGPT and Claude when within safe mobile/browser URL limits;
 * callers should always also copy the full prompt to clipboard for long threads and Gemini.
 */
export function buildAiProviderTarget(
  provider: AiProviderId,
  fullPrompt: string
): AiProviderTarget {
  const encoded = encodeURIComponent(fullPrompt);
  const canPrefill = encoded.length <= MAX_ENCODED_QUERY_LENGTH;

  if (provider === 'chatgpt') {
    return {
      id: 'chatgpt',
      label: 'ChatGPT',
      href: canPrefill ? `https://chatgpt.com/?q=${encoded}` : 'https://chatgpt.com/',
      prefilledInUrl: canPrefill,
    };
  }

  if (provider === 'claude') {
    return {
      id: 'claude',
      label: 'Claude',
      href: canPrefill ? `https://claude.ai/new?q=${encoded}` : 'https://claude.ai/new',
      prefilledInUrl: canPrefill,
    };
  }

  return {
    id: 'gemini',
    label: 'Gemini',
    href: 'https://gemini.google.com/app',
    prefilledInUrl: false,
  };
}
