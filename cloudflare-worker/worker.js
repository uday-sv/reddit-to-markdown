/**
 * Lightweight, SSRF-safe Cloudflare Worker proxy for Reddit to Markdown on GitHub Pages.
 *
 * Features:
 * - Resolves Reddit mobile /r/<sub>/s/<shareId> redirects automatically
 * - Proxies canonical Reddit .json endpoints with Access-Control-Allow-Origin: *
 * - Strictly allow-lists reddit.com and redd.it hosts to prevent open-proxy abuse
 *
 * Usage:
 *   https://<your-worker>.workers.dev/?url=<encoded-reddit-url>
 */

const ALLOWED_HOSTS = new Set([
  'reddit.com',
  'www.reddit.com',
  'old.reddit.com',
  'np.reddit.com',
  'm.reddit.com',
  'redd.it',
]);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=120',
    },
  });
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const reqUrl = new URL(request.url);
    const targetParam = reqUrl.searchParams.get('url');
    if (!targetParam) {
      return jsonResponse({ error: 'Missing ?url= parameter' }, 400);
    }

    let target;
    try {
      target = new URL(targetParam);
    } catch {
      return jsonResponse({ error: 'Invalid target URL' }, 400);
    }

    if (!ALLOWED_HOSTS.has(target.hostname.toLowerCase())) {
      return jsonResponse({ error: 'Only reddit.com and redd.it URLs are permitted' }, 403);
    }

    const ua = 'web:reddit-to-markdown:v1.0 (Cloudflare Worker)';

    // Follow /s/ mobile share links and redd.it shortlinks to canonical /comments/<id> JSON
    let finalUrl = target.toString();
    if (/\/s\/[A-Za-z0-9]+/.test(target.pathname) || target.hostname.toLowerCase() === 'redd.it') {
      const redirectRes = await fetch(finalUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': ua },
      });
      finalUrl = redirectRes.url;
      const expanded = new URL(finalUrl);
      if (!ALLOWED_HOSTS.has(expanded.hostname.toLowerCase())) {
        return jsonResponse({ error: 'Unexpected redirect target' }, 403);
      }
      const cleanPath = expanded.pathname.replace(/\.json$/i, '').replace(/\/+$/, '');
      finalUrl = `https://www.reddit.com${cleanPath}.json?raw_json=1&limit=500`;
    }

    const upstream = await fetch(finalUrl, {
      headers: {
        'User-Agent': ua,
        Accept: 'application/json',
      },
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=120',
      },
    });
  },
};
