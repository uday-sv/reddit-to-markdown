import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSlugFilename, extractUrlFromInput, parseRedditUrl } from './redditUrl';
import {
  decodeRedditText,
  isBotAuthor,
  normalizeArcticShiftPayload,
  parseRedditJson,
} from './redditParser';
import { estimateTokens, generateMarkdown, PRESET_OPTIONS } from './markdownGenerator';
import { SAMPLE_THREADS } from '../data/sampleThreads';

test('parseRedditUrl normalizes standard, old, np, redd.it, and mobile /s/ share URLs', () => {
  const std = parseRedditUrl('https://www.reddit.com/r/LocalLLaMA/comments/1k8q2mz/some_slug/?utm_source=share');
  assert.equal(std.valid, true);
  if (std.valid && std.kind === 'post') {
    assert.equal(std.postId, '1k8q2mz');
    assert.equal(std.subreddit, 'LocalLLaMA');
    assert.equal(
      std.jsonUrl,
      'https://www.reddit.com/r/LocalLLaMA/comments/1k8q2mz.json?raw_json=1&limit=500'
    );
  }

  const short = parseRedditUrl('redd.it/abc123');
  assert.equal(short.valid, true);
  if (short.valid && short.kind === 'post') {
    assert.equal(short.postId, 'abc123');
    assert.equal(short.jsonUrl, 'https://www.reddit.com/comments/abc123.json?raw_json=1&limit=500');
  }

  const share = parseRedditUrl('https://www.reddit.com/r/OnePlus13/s/AbCdEfGhIj');
  assert.equal(share.valid, true);
  if (share.valid && share.kind === 'share') {
    assert.equal(share.subreddit, 'OnePlus13');
    assert.equal(share.shareId, 'AbCdEfGhIj');
  }

  const fromShareSheet = parseRedditUrl(
    'Check out this post on Reddit: https://www.reddit.com/r/OnePlus13/comments/1k8q2mz/review/'
  );
  assert.equal(fromShareSheet.valid, true);
  if (fromShareSheet.valid && fromShareSheet.kind === 'post') {
    assert.equal(fromShareSheet.postId, '1k8q2mz');
  }

  const oldUrl = parseRedditUrl('https://old.reddit.com/r/webdev/comments/1m4p9kx/title/.json');
  assert.equal(oldUrl.valid, true);
});

test('extractUrlFromInput pulls URLs cleanly out of pasted mobile text', () => {
  assert.equal(
    extractUrlFromInput('OnePlus 13 review https://www.reddit.com/r/OnePlus13/s/XyZ123!'),
    'https://www.reddit.com/r/OnePlus13/s/XyZ123'
  );
});

test('parseRedditUrl rejects non-reddit domains and empty strings', () => {
  assert.equal(parseRedditUrl('').valid, false);
  assert.equal(parseRedditUrl('https://example.com/r/webdev/comments/abc123').valid, false);
});

test('normalizeArcticShiftPayload maps Arctic Shift API responses into canonical Reddit threads', () => {
  const normalized = normalizeArcticShiftPayload(
    {
      data: [
        {
          id: '1k8q2mz',
          title: 'OnePlus 13 Battery Benchmark',
          subreddit: 'OnePlus13',
          author: 'mobile_tester',
          score: 312,
          created_utc: 1765500000,
          is_self: true,
          selftext: 'Measured 11h SOT on Wi-Fi.',
          permalink: '/r/OnePlus13/comments/1k8q2mz/oneplus_13_battery_benchmark/',
        },
      ],
    },
    {
      data: [
        {
          kind: 't1',
          data: {
            id: 'c1',
            author: 'reply_user',
            body: 'Impressive battery endurance.',
            score: 45,
            created_utc: 1765501000,
            replies: '',
          },
        },
      ],
    }
  );
  assert.ok(normalized);
  const parsed = parseRedditJson(normalized, 'url');
  assert.equal(parsed.post.title, 'OnePlus 13 Battery Benchmark');
  assert.equal(parsed.post.subreddit, 'r/OnePlus13');
  assert.equal(parsed.totalParsedComments, 1);
  assert.equal(parsed.comments[0].author, 'reply_user');
});

test('buildSlugFilename produces clean kebab-case markdown filenames', () => {
  const name = buildSlugFilename('r/LocalLLaMA', 'Benchmarking 4-bit & 6-bit KV Cache!', '1k8q2mz');
  assert.equal(name, 'r-localllama-benchmarking-4-bit-6-bit-kv-cache.md');
});

test('decodeRedditText decodes HTML entities and strips zero-width spaces', () => {
  assert.equal(
    decodeRedditText('A &amp; B &gt; C &lt; D &#x200B; &quot;quoted&quot;'),
    'A & B > C < D  "quoted"'
  );
});

test('isBotAuthor identifies common bots without false positives', () => {
  assert.equal(isBotAuthor('AutoModerator'), true);
  assert.equal(isBotAuthor('RemindMeBot'), true);
  assert.equal(isBotAuthor('converter-bot'), true);
  assert.equal(isBotAuthor('roboticist'), false);
  assert.equal(isBotAuthor('sabotage_dev'), false);
});

test('parseRedditJson parses full nested thread and counts comments accurately', () => {
  const thread = parseRedditJson(SAMPLE_THREADS[0].rawPayload, 'sample');
  assert.equal(thread.post.id, '1k8q2mz');
  assert.equal(thread.post.subreddit, 'r/LocalLLaMA');
  assert.equal(thread.totalParsedComments, 9);
  assert.equal(thread.comments.length, 6);
  assert.equal(thread.comments[1].replies[0].isSubmitter, true);
  assert.equal(thread.comments[0].isBot, true);
  assert.equal(thread.comments[2].isDeleted, true);
});

test('parseRedditJson rejects invalid payloads cleanly', () => {
  assert.throws(() => parseRedditJson({ hello: 'world' }), /Unrecognized Reddit JSON format/);
});

test('generateMarkdown respects LLM preset filtering and reduces tokens vs archive preset', () => {
  const thread = parseRedditJson(SAMPLE_THREADS[0].rawPayload, 'sample');
  const archiveResult = generateMarkdown(thread, PRESET_OPTIONS.archive);
  const llmResult = generateMarkdown(thread, PRESET_OPTIONS.llm);

  assert.match(archiveResult.markdown, /^---\ntitle:/);
  assert.match(archiveResult.markdown, /AutoModerator/);
  assert.match(archiveResult.markdown, /\[removed\]/);

  assert.doesNotMatch(llmResult.markdown, /^---\n/);
  assert.doesNotMatch(llmResult.markdown, /AutoModerator/);
  assert.doesNotMatch(llmResult.markdown, /RemindMeBot/);
  assert.doesNotMatch(llmResult.markdown, /\[removed\]/);
  assert.doesNotMatch(llmResult.markdown, /Following for later!/);
  assert.match(llmResult.markdown, /\[OP\]/);

  assert.ok(
    llmResult.metrics.tokens < archiveResult.metrics.tokens,
    `Expected LLM tokens (${llmResult.metrics.tokens}) < Archive tokens (${archiveResult.metrics.tokens})`
  );
  assert.ok(llmResult.metrics.tokenSavingsPct > 0);
});

test('generateMarkdown search filter preserves parent chain for deep matching replies', () => {
  const thread = parseRedditJson(SAMPLE_THREADS[0].rawPayload, 'sample');
  const searched = generateMarkdown(thread, {
    ...PRESET_OPTIONS.standard,
    searchQuery: 'FlashAttention',
  });

  assert.match(searched.markdown, /FlashAttention/);
  assert.equal(searched.metrics.includedComments, 3); // top comment -> OP reply -> deep FlashAttention reply
});

test('estimateTokens returns sensible non-zero counts', () => {
  assert.equal(estimateTokens(''), 0);
  const count = estimateTokens('This is a clean Markdown sentence with 12 tokens or so.');
  assert.ok(count >= 8 && count <= 22, `Unexpected token estimate: ${count}`);
});

test('LLM compact mode preserves valid GFM table and fenced code boundaries', () => {
  const thread = parseRedditJson(SAMPLE_THREADS[0].rawPayload, 'sample');
  const llmResult = generateMarkdown(thread, PRESET_OPTIONS.llm);
  assert.match(llmResult.markdown, /\n\n\| KV Mode \| VRAM \(32K\) \|/);
  assert.match(llmResult.markdown, /\n\n```bash\n/);
});

test('buildAiSummaryPrompt appends summary instruction below Reddit Markdown and targets ChatGPT/Gemini/Claude', async () => {
  const { buildAiProviderTarget, buildAiSummaryPrompt } = await import('./aiPrompt');
  const { buildRxdditShareUrl } = await import('./redditUrl');

  assert.equal(
    buildRxdditShareUrl('LLMDevs', 'WobfxFyKGL'),
    'https://rxddit.com/r/LLMDevs/s/WobfxFyKGL'
  );

  const sampleMd = '# Test Post\n\nBody content here.';
  const prompt = buildAiSummaryPrompt(sampleMd);
  assert.match(prompt, /^# Test Post/);
  assert.match(prompt, /Summarize the above Reddit post/);

  const chatgpt = buildAiProviderTarget('chatgpt', sampleMd);
  assert.equal(chatgpt.prefilledInUrl, true);
  assert.equal(chatgpt.wasTruncated, false);
  assert.ok(chatgpt.href.startsWith('https://chatgpt.com/?q='));
  assert.match(decodeURIComponent(chatgpt.href), /# Test Post/);
  assert.match(decodeURIComponent(chatgpt.href), /Summarize the above Reddit post/);

  const claude = buildAiProviderTarget('claude', sampleMd);
  assert.equal(claude.prefilledInUrl, true);
  assert.ok(claude.href.startsWith('https://claude.ai/new?q='));

  const gemini = buildAiProviderTarget('gemini', sampleMd);
  assert.equal(gemini.href, 'https://gemini.google.com/app');

  // Very long threads still pre-fill ChatGPT/Claude cleanly within safe URL limits
  const longMd = `# Long Thread\n\n${'word '.repeat(4000)}`;
  const longChatGpt = buildAiProviderTarget('chatgpt', longMd);
  assert.equal(longChatGpt.prefilledInUrl, true);
  assert.equal(longChatGpt.wasTruncated, true);
  assert.ok(longChatGpt.href.startsWith('https://chatgpt.com/?q='));
  assert.ok(longChatGpt.href.length <= 12_100);
  assert.match(decodeURIComponent(longChatGpt.href), /Summarize the above Reddit post/);
});

test('extractMultipleUrlsFromInput parses multiple Reddit links and deduplicates cleanly', async () => {
  const { extractMultipleUrlsFromInput } = await import('./redditUrl');

  const pasted = `
    Check this out: https://www.reddit.com/r/LLMDevs/s/WobfxFyKGL
    https://www.reddit.com/r/LocalLLaMA/comments/1abc23/kv_cache/
    reddit.com/r/webdev/comments/9xyz88/css_grid/
    https://www.reddit.com/r/LLMDevs/s/WobfxFyKGL
  `;

  const urls = extractMultipleUrlsFromInput(pasted);
  assert.equal(urls.length, 3);
  assert.equal(urls[0], 'https://www.reddit.com/r/LLMDevs/s/WobfxFyKGL');
  assert.equal(urls[1], 'https://www.reddit.com/r/LocalLLaMA/comments/1abc23/kv_cache/');
  assert.equal(urls[2], 'reddit.com/r/webdev/comments/9xyz88/css_grid/');
});

test('generateCombinedMarkdown merges multiple threads cleanly and matches single-thread output for 1 thread', async () => {
  const { DEFAULT_OPTIONS, generateCombinedMarkdown } = await import('./markdownGenerator');

  const t1 = parseRedditJson(SAMPLE_THREADS[0].rawPayload, 'sample');
  const t2 = parseRedditJson(SAMPLE_THREADS[1].rawPayload, 'sample');

  const singleDirect = generateMarkdown(t1, DEFAULT_OPTIONS);
  const singleViaCombined = generateCombinedMarkdown([t1], DEFAULT_OPTIONS);
  assert.equal(singleViaCombined.markdown, singleDirect.markdown);
  assert.equal(singleViaCombined.filename, singleDirect.filename);

  const merged = generateCombinedMarkdown([t1, t2], {
    ...DEFAULT_OPTIONS,
    includeFrontmatter: true,
  });

  assert.equal(merged.filename, 'reddit-combined-2-threads.md');
  assert.match(merged.markdown, /^---\ntitle: "Combined Reddit Threads \(2\)"/);
  assert.ok(merged.markdown.includes(`# Post 1: ${t1.post.title}`));
  assert.ok(merged.markdown.includes(`# Post 2: ${t2.post.title}`));
  assert.ok(merged.markdown.includes('\n\n########################################\n\n'));
  assert.ok(!singleDirect.markdown.includes('Post 1:'));
  assert.equal(
    merged.metrics.totalComments,
    t1.totalParsedComments + t2.totalParsedComments
  );
  assert.ok(merged.metrics.tokens > singleDirect.metrics.tokens);
});
