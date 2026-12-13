export type AiProviderId = 'chatgpt' | 'gemini' | 'claude';

export const DEFAULT_SUMMARY_PROMPT =
  'Summarize the above Reddit post and discussion clearly: highlight the main takeaway, key insights from the comments, notable caveats or disagreements, and practical conclusions.';

const MAX_ENCODED_QUERY_LENGTH = 12_000;

/**
 * Combines the converted Reddit Markdown with a clear summarization instruction below it.
 */
export function buildAiSummaryPrompt(markdown: string, instruction = DEFAULT_SUMMARY_PROMPT): string {
  const cleanMarkdown = markdown.trim();
  const cleanInstruction = instruction.trim() || DEFAULT_SUMMARY_PROMPT;
  if (!cleanMarkdown) return cleanInstruction;
  return `${cleanMarkdown}\n\n---\n\n${cleanInstruction}`;
}

/**
 * Fits the Markdown + summary prompt cleanly inside the ?q= URL parameter limit so ChatGPT
 * and Claude always open pre-filled and ready to send (even for long Reddit threads).
 */
export function buildUrlSafeQueryPrompt(
  markdown: string,
  instruction = DEFAULT_SUMMARY_PROMPT
): { queryPrompt: string; wasTruncated: boolean } {
  const cleanInstruction = instruction.trim() || DEFAULT_SUMMARY_PROMPT;
  const full = buildAiSummaryPrompt(markdown, cleanInstruction);

  if (encodeURIComponent(full).length <= MAX_ENCODED_QUERY_LENGTH) {
    return { queryPrompt: full, wasTruncated: false };
  }

  const suffix = `\n\n[Truncated for URL length — full thread copied to clipboard]\n\n---\n\n${cleanInstruction}`;
  const suffixEncodedLen = encodeURIComponent(suffix).length;
  const budget = Math.max(400, MAX_ENCODED_QUERY_LENGTH - suffixEncodedLen);

  // Binary search the longest Markdown prefix whose URI-encoded form fits within the budget
  const trimmedMd = markdown.trim();
  let low = 0;
  let high = trimmedMd.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (encodeURIComponent(trimmedMd.slice(0, mid)).length <= budget) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }

  return {
    queryPrompt: `${trimmedMd.slice(0, low).trimEnd()}${suffix}`,
    wasTruncated: true,
  };
}

export interface AiProviderTarget {
  id: AiProviderId;
  label: string;
  href: string;
  prefilledInUrl: boolean;
  wasTruncated: boolean;
}

/**
 * Builds direct web/app links for ChatGPT, Gemini, and Claude.
 * Always pre-fills ?q= on ChatGPT and Claude so the post Markdown + summary prompt are
 * pasted in the input box and ready to send immediately.
 */
export function buildAiProviderTarget(
  provider: AiProviderId,
  markdown: string,
  instruction = DEFAULT_SUMMARY_PROMPT
): AiProviderTarget {
  const { queryPrompt, wasTruncated } = buildUrlSafeQueryPrompt(markdown, instruction);
  const encoded = encodeURIComponent(queryPrompt);

  if (provider === 'chatgpt') {
    return {
      id: 'chatgpt',
      label: 'ChatGPT',
      href: `https://chatgpt.com/?q=${encoded}`,
      prefilledInUrl: true,
      wasTruncated,
    };
  }

  if (provider === 'claude') {
    return {
      id: 'claude',
      label: 'Claude',
      href: `https://claude.ai/new?q=${encoded}`,
      prefilledInUrl: true,
      wasTruncated,
    };
  }

  return {
    id: 'gemini',
    label: 'Gemini',
    href: 'https://gemini.google.com/app',
    prefilledInUrl: false,
    wasTruncated: false,
  };
}
