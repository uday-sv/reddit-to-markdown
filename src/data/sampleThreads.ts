export interface SampleThreadPreset {
  id: string;
  label: string;
  subreddit: string;
  summary: string;
  rawPayload: unknown;
}

export const SAMPLE_THREADS: SampleThreadPreset[] = [
  {
    id: 'llm-quantization',
    label: 'LLM Quantization Benchmarks',
    subreddit: 'r/LocalLLaMA',
    summary: '4-bit vs 6-bit KV-cache benchmarks with Markdown tables, bots, and deep technical replies.',
    rawPayload: [
      {
        kind: 'Listing',
        data: {
          children: [
            {
              kind: 't3',
              data: {
                id: '1k8q2mz',
                title:
                  'Benchmarking 4-bit vs 6-bit KV Cache Quantization on 32K Context Windows (Measured Perplexity & Throughput)',
                subreddit: 'LocalLLaMA',
                subreddit_name_prefixed: 'r/LocalLLaMA',
                author: 'quant_benchmarker',
                created_utc: 1765480200,
                score: 842,
                upvote_ratio: 0.97,
                num_comments: 9,
                permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/',
                url: 'https://www.reddit.com/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/',
                is_self: true,
                link_flair_text: 'Benchmarks',
                selftext:
                  'I ran a reproducible sweep comparing **FP16**, **Q8_0**, **Q6_K**, and **Q4_0** KV-cache quantization on a single 24GB GPU at 32K context.\n\n| KV Mode | VRAM (32K) | Tok/s (Prefill) | Tok/s (Gen) | Needle Pass |\n| :--- | ---: | ---: | ---: | ---: |\n| FP16 | 21.8 GB | 1,420 | 38.4 | 100% |\n| Q8_0 | 14.9 GB | 1,395 | 41.2 | 100% |\n| Q6_K | 12.6 GB | 1,340 | 40.8 | 99.4% |\n| Q4_0 | 10.4 GB | 1,290 | 42.1 | 94.2% |\n\nKey takeaway: `Q8_0` is virtually lossless &amp; actually *faster* during decode due to memory-bandwidth savings. `Q4_0` starts losing exact key recall on code retrieval past 24K tokens.\n\n```bash\nllama-server -m model.gguf -c 32768 --cache-type-k q8_0 --cache-type-v q8_0 -fa\n```',
              },
            },
          ],
        },
      },
      {
        kind: 'Listing',
        data: {
          children: [
            {
              kind: 't1',
              data: {
                id: 'c_auto_1',
                author: 'AutoModerator',
                body: 'Please remember to include hardware specifications and model versions when sharing local inference benchmarks.',
                score: 1,
                created_utc: 1765480205,
                permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_auto_1/',
                is_submitter: false,
                distinguished: 'moderator',
                stickied: true,
                replies: '',
              },
            },
            {
              kind: 't1',
              data: {
                id: 'c_top_1',
                author: 'cuda_plumber',
                body: 'This matches what we observed in production RAG pipelines. Have you tested asymmetric quantization — keeping **K at Q8_0** and dropping **V to Q4_0**? K is far more sensitive to attention dot-product drift than V.',
                score: 318,
                created_utc: 1765481400,
                permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_top_1/',
                is_submitter: false,
                stickied: false,
                replies: {
                  kind: 'Listing',
                  data: {
                    children: [
                      {
                        kind: 't1',
                        data: {
                          id: 'c_top_1_op',
                          author: 'quant_benchmarker',
                          body: 'Great suggestion — I just re-ran `K=q8_0, V=q4_0` on the exact same needle suite. VRAM dropped to **12.5 GB** while Needle Pass stayed at **99.6%**. That asymmetric split is probably the sweet spot for 16GB cards.',
                          score: 244,
                          created_utc: 1765482900,
                          permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_top_1_op/',
                          is_submitter: true,
                          stickied: false,
                          replies: {
                            kind: 'Listing',
                            data: {
                              children: [
                                {
                                  kind: 't1',
                                  data: {
                                    id: 'c_top_1_deep',
                                    author: 'attention_sink',
                                    body: 'Also note that FlashAttention (`-fa`) is required for quantized V caches in `llama.cpp`, otherwise it silently falls back or rejects the flag.',
                                    score: 91,
                                    created_utc: 1765484100,
                                    permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_top_1_deep/',
                                    is_submitter: false,
                                    stickied: false,
                                    replies: '',
                                  },
                                },
                              ],
                            },
                          },
                        },
                      },
                    ],
                  },
                },
              },
            },
            {
              kind: 't1',
              data: {
                id: 'c_del_1',
                author: '[deleted]',
                body: '[removed]',
                score: -4,
                created_utc: 1765482100,
                permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_del_1/',
                is_submitter: false,
                stickied: false,
                replies: '',
              },
            },
            {
              kind: 't1',
              data: {
                id: 'c_top_2',
                author: 'rag_architect',
                body: 'If you are feeding Reddit threads or long docs into a local model, stripping boilerplate metadata &amp; deleted branches before tokenization usually saves 25–40% of context budget before you even touch KV quantization.',
                score: 147,
                created_utc: 1765485300,
                permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_top_2/',
                is_submitter: false,
                stickied: false,
                replies: {
                  kind: 'Listing',
                  data: {
                    children: [
                      {
                        kind: 't1',
                        data: {
                          id: 'c_top_2_reply',
                          author: 'obsidian_writer',
                          body: '100%. Clean Markdown with compact nested lists beats raw HTML scrapes by a mile for both Obsidian vaults and LLM prompts.',
                          score: 52,
                          created_utc: 1765486500,
                          permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_top_2_reply/',
                          is_submitter: false,
                          stickied: false,
                          replies: '',
                        },
                      },
                    ],
                  },
                },
              },
            },
            {
              kind: 't1',
              data: {
                id: 'c_low_1',
                author: 'driveby_commenter',
                body: 'Following for later!',
                score: 1,
                created_utc: 1765487000,
                permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_low_1/',
                is_submitter: false,
                stickied: false,
                replies: '',
              },
            },
            {
              kind: 't1',
              data: {
                id: 'c_bot_2',
                author: 'RemindMeBot',
                body: 'I will be messaging you in 7 days to remind you of this thread.',
                score: 1,
                created_utc: 1765487100,
                permalink: '/r/LocalLLaMA/comments/1k8q2mz/benchmarking_4bit_vs_6bit_kv_cache/c_bot_2/',
                is_submitter: false,
                stickied: false,
                replies: '',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'gh-pages-perf',
    label: 'GitHub Pages Static Architecture',
    subreddit: 'r/webdev',
    summary: 'Deep discussion on Vite relative base paths, bundle splitting, and zero-server static tools.',
    rawPayload: [
      {
        kind: 'Listing',
        data: {
          children: [
            {
              kind: 't3',
              data: {
                id: '1m4p9kx',
                title: 'Checklist for shipping a fast zero-backend React + Vite tool on GitHub Pages',
                subreddit: 'webdev',
                subreddit_name_prefixed: 'r/webdev',
                author: 'static_craft',
                created_utc: 1765391000,
                score: 529,
                upvote_ratio: 0.96,
                num_comments: 5,
                permalink: '/r/webdev/comments/1m4p9kx/checklist_for_shipping_a_fast_zerobackend_react/',
                url: 'https://www.reddit.com/r/webdev/comments/1m4p9kx/checklist_for_shipping_a_fast_zerobackend_react/',
                is_self: true,
                link_flair_text: 'Discussion',
                selftext:
                  'After migrating a dozen developer utilities from paid containers to **GitHub Pages**, these four details prevent 95% of deployment headaches:\n\n1. Set `base: "./"` in `vite.config.ts` so JS/CSS chunks load identically on `username.github.io/repo/` and custom domains.\n2. Include `public/.nojekyll` so static assets never collide with Jekyll rules.\n3. Use the official `actions/deploy-pages` workflow instead of pushing build output to a `gh-pages` branch.\n4. Keep state in `localStorage` and URL hash fragments so links stay shareable without a backend router.',
              },
            },
          ],
        },
      },
      {
        kind: 'Listing',
        data: {
          children: [
            {
              kind: 't1',
              data: {
                id: 'w_1',
                author: 'bundle_watcher',
                body: 'Also split vendor chunks (`react`, icon packs) and avoid shipping a 400KB syntax highlighter if a lightweight renderer covers 99% of cases. Sub-100KB gzipped loads instantaneously on mobile.',
                score: 184,
                created_utc: 1765392400,
                permalink: '/r/webdev/comments/1m4p9kx/checklist_for_shipping_a_fast_zerobackend_react/w_1/',
                is_submitter: false,
                stickied: false,
                replies: {
                  kind: 'Listing',
                  data: {
                    children: [
                      {
                        kind: 't1',
                        data: {
                          id: 'w_1_op',
                          author: 'static_craft',
                          body: 'Agreed. Zero-dependency pure TypeScript parsers also make unit testing trivial with Node\'s built-in test runner.',
                          score: 96,
                          created_utc: 1765394100,
                          permalink: '/r/webdev/comments/1m4p9kx/checklist_for_shipping_a_fast_zerobackend_react/w_1_op/',
                          is_submitter: true,
                          stickied: false,
                          replies: '',
                        },
                      },
                    ],
                  },
                },
              },
            },
            {
              kind: 't1',
              data: {
                id: 'w_2',
                author: 'cors_survivor',
                body: 'For client-side tools that fetch third-party JSON (like Reddit or GitHub APIs), always offer a **Paste / Upload JSON** fallback so users behind strict corporate proxies or rate limits are never blocked.',
                score: 142,
                created_utc: 1765395500,
                permalink: '/r/webdev/comments/1m4p9kx/checklist_for_shipping_a_fast_zerobackend_react/w_2/',
                is_submitter: false,
                stickied: false,
                replies: '',
              },
            },
            {
              kind: 't1',
              data: {
                id: 'w_3',
                author: 'accessibility_dev',
                body: 'Don\'t forget `404.html` redirection for deep links and proper `aria-label`s on icon-only copy/download buttons.',
                score: 68,
                created_utc: 1765398000,
                permalink: '/r/webdev/comments/1m4p9kx/checklist_for_shipping_a_fast_zerobackend_react/w_3/',
                is_submitter: false,
                stickied: false,
                replies: '',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'askscience-trees',
    label: 'AskScience Deep-Dive',
    subreddit: 'r/askscience',
    summary: 'Cited Q&A thread demonstrating multi-level blockquotes, moderator tags, and clean archival frontmatter.',
    rawPayload: [
      {
        kind: 'Listing',
        data: {
          children: [
            {
              kind: 't3',
              data: {
                id: '1n9v4rt',
                title: 'How do coastal redwoods pull water over 100 meters upward without mechanical pumps?',
                subreddit: 'askscience',
                subreddit_name_prefixed: 'r/askscience',
                author: 'curious_hiker',
                created_utc: 1765218000,
                score: 1290,
                upvote_ratio: 0.98,
                num_comments: 4,
                permalink: '/r/askscience/comments/1n9v4rt/how_do_coastal_redwoods_pull_water_over_100/',
                url: 'https://www.reddit.com/r/askscience/comments/1n9v4rt/how_do_coastal_redwoods_pull_water_over_100/',
                is_self: true,
                link_flair_text: 'Biology',
                selftext:
                  'Atmospheric pressure can only push water up a vacuum column about 10.3 meters. How do tall trees like *Sequoia sempervirens* supply leaves at 110 meters without the water column snapping into vapor?',
              },
            },
          ],
        },
      },
      {
        kind: 'Listing',
        data: {
          children: [
            {
              kind: 't1',
              data: {
                id: 's_1',
                author: 'xylem_physicist',
                body: 'They rely on **cohesion-tension theory**, not atmospheric pushing.\n\n1. Water evaporates from microscopic menisci inside leaf cell walls (transpiration), creating strong negative pressure (tension) down to -1.5 to -2.0 MPa.\n2. Because water is confined inside narrow xylem conduits (~20–50 micrometers) and strongly hydrogen-bonded to itself, liquid water can sustain substantial tensile stress without boiling.\n3. Coastal redwoods also absorb fog directly through needles at the crown, relieving top-of-canopy tension during dry summers.',
                score: 982,
                created_utc: 1765220100,
                permalink: '/r/askscience/comments/1n9v4rt/how_do_coastal_redwoods_pull_water_over_100/s_1/',
                is_submitter: false,
                stickied: false,
                replies: {
                  kind: 'Listing',
                  data: {
                    children: [
                      {
                        kind: 't1',
                        data: {
                          id: 's_1_reply',
                          author: 'curious_hiker',
                          body: 'What prevents an air bubble (cavitation) from shutting down the whole tree once tension gets that negative?',
                          score: 310,
                          created_utc: 1765221800,
                          permalink: '/r/askscience/comments/1n9v4rt/how_do_coastal_redwoods_pull_water_over_100/s_1_reply/',
                          is_submitter: true,
                          stickied: false,
                          replies: {
                            kind: 'Listing',
                            data: {
                              children: [
                                {
                                  kind: 't1',
                                  data: {
                                    id: 's_1_reply_2',
                                    author: 'xylem_physicist',
                                    body: 'Conifers use **torus-margo pit valves** between tracheids. When one tracheid cavitates, the pressure differential slams a solid central disk (the torus) against the pit aperture, sealing the embolism locally so neighboring conduits keep flowing.',
                                    score: 465,
                                    created_utc: 1765223200,
                                    permalink: '/r/askscience/comments/1n9v4rt/how_do_coastal_redwoods_pull_water_over_100/s_1_reply_2/',
                                    is_submitter: false,
                                    stickied: false,
                                    replies: '',
                                  },
                                },
                              ],
                            },
                          },
                        },
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    ],
  },
];
