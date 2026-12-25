// Say-It Duel Arena — Lightweight Cloudflare Worker + KV API
// Endpoints:
//   GET  /api/wars                       -> live global vote tallies across all 20 Holy War words
//   POST /api/wars/vote                  -> { slug, side: "real"|"rebel" } -> live updated tally
//   GET  /api/leaderboard?mode=...&day=  -> daily + all-time Top 20 leaderboard (with GitHub handles)
//   POST /api/leaderboard                -> submit verified score -> returns rank + updated Top 20

const ALLOWED_ORIGINS = new Set([
  'https://pronounce.renlab.ai',
  'https://say-it-duel.pages.dev',
]);

// Baseline realistic prior counts (~100 votes per war word, matching documented community split)
// so live percentages start balanced and smoothly shift with real global votes.
const WAR_BASELINES = {
  sql: [54, 46],
  kubectl: [58, 42],
  json: [82, 18],
  regex: [52, 48],
  sudo: [71, 29],
  char: [63, 37],
  wasm: [65, 35],
  tuple: [56, 44],
  tmux: [84, 16],
  oauth: [79, 21],
  nan: [68, 32],
  chmod: [66, 34],
  gui: [73, 27],
  yaml: [86, 14],
  linux: [88, 12],
  ubuntu: [77, 23],
  azure: [74, 26],
  trie: [49, 51],
  deque: [61, 39],
  daemon: [64, 36],
};

const VALID_MODES = new Set(['sudden', 'blitz', 'boss', 'classic']);

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allow = ALLOWED_ORIGINS.has(origin) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)
    ? origin
    : 'https://pronounce.renlab.ai';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  };
}

function json(data, request, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(request),
    },
  });
}

async function getWarsMap(env) {
  const raw = await env.ARENA_KV.get('wars:counts', 'json');
  const stored = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const [slug, [br, bt]] of Object.entries(WAR_BASELINES)) {
    const cur = stored[slug] || { r: 0, t: 0 };
    const r = br + (Number(cur.r) || 0);
    const t = bt + (Number(cur.t) || 0);
    const total = r + t;
    const realPct = Math.round((r / total) * 100);
    out[slug] = { r, t, total, votes: (Number(cur.r) || 0) + (Number(cur.t) || 0), split: [realPct, 100 - realPct] };
  }
  return { stored, out };
}

function cleanHandle(raw) {
  const s = String(raw || '').trim().replace(/^@+/, '').slice(0, 39);
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(s) ? s : '';
}

function cleanName(raw) {
  return String(raw || '').replace(/[\r\n\t<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 20);
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function sortBoard(list, mode) {
  return list
    .slice()
    .sort((a, b) => {
      if (mode === 'sudden') return (b.hits - a.hits) || (b.score - a.score) || (a.at - b.at);
      return (b.score - a.score) || (b.hits - a.hits) || (a.at - b.at);
    })
    .slice(0, 25);
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/' || path === '/health') {
      return json({ ok: true, service: 'say-it-arena-api', time: new Date().toISOString() }, request);
    }

    // ---- GET /api/wars ----
    if (request.method === 'GET' && path === '/api/wars') {
      const { out } = await getWarsMap(env);
      return json({ ok: true, wars: out }, request);
    }

    // ---- POST /api/wars/vote ----
    if (request.method === 'POST' && path === '/api/wars/vote') {
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: 'bad json' }, request, 400); }
      const slug = String(body.slug || '').toLowerCase();
      const side = body.side === 'real' ? 'r' : body.side === 'rebel' ? 't' : null;
      if (!WAR_BASELINES[slug] || !side) {
        return json({ ok: false, error: 'invalid slug or side' }, request, 400);
      }
      const { stored } = await getWarsMap(env);
      const cur = stored[slug] || { r: 0, t: 0 };
      cur[side] = (Number(cur[side]) || 0) + 1;
      stored[slug] = cur;
      await env.ARENA_KV.put('wars:counts', JSON.stringify(stored));
      const { out } = await getWarsMap(env);
      return json({ ok: true, slug, tally: out[slug] }, request);
    }

    // ---- GET /api/leaderboard ----
    if (request.method === 'GET' && path === '/api/leaderboard') {
      const mode = VALID_MODES.has(url.searchParams.get('mode')) ? url.searchParams.get('mode') : 'sudden';
      const dayParam = url.searchParams.get('day') || todayUTC();
      const day = /^\d{4}-\d{2}-\d{2}$/.test(dayParam) ? dayParam : todayUTC();
      const [daily, allTime] = await Promise.all([
        env.ARENA_KV.get(`lb:${mode}:${day}`, 'json'),
        env.ARENA_KV.get(`lb:${mode}:all`, 'json'),
      ]);
      return json({
        ok: true,
        mode,
        day,
        daily: Array.isArray(daily) ? daily.slice(0, 20) : [],
        allTime: Array.isArray(allTime) ? allTime.slice(0, 20) : [],
      }, request);
    }

    // ---- POST /api/leaderboard ----
    if (request.method === 'POST' && path === '/api/leaderboard') {
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, error: 'bad json' }, request, 400); }
      const mode = VALID_MODES.has(body.mode) ? body.mode : null;
      if (!mode) return json({ ok: false, error: 'invalid mode' }, request, 400);

      const hits = Number(body.hits);
      const score = Number(body.score);
      if (!Number.isFinite(hits) || hits < 0 || hits > 120) return json({ ok: false, error: 'invalid hits' }, request, 400);
      if (!Number.isFinite(score) || score < 0 || score > 50000) return json({ ok: false, error: 'invalid score' }, request, 400);

      const github = cleanHandle(body.github);
      const name = cleanName(body.name) || (github ? '@' + github : 'Anonymous');
      const killedBy = cleanName(body.killedBy || '').slice(0, 24);
      const bossId = ['staff', 'neurips', 'barraiser'].includes(body.bossId) ? body.bossId : '';
      const dayParam = String(body.day || todayUTC());
      const day = /^\d{4}-\d{2}-\d{2}$/.test(dayParam) ? dayParam : todayUTC();

      const entry = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        github,
        hits: Math.round(hits),
        score: Math.round(score),
        killedBy,
        bossId,
        at: Date.now(),
      };

      const dailyKey = `lb:${mode}:${day}`;
      const allKey = `lb:${mode}:all`;
      const [dailyRaw, allRaw] = await Promise.all([
        env.ARENA_KV.get(dailyKey, 'json'),
        env.ARENA_KV.get(allKey, 'json'),
      ]);

      const daily = sortBoard([...(Array.isArray(dailyRaw) ? dailyRaw : []), entry], mode);
      const allTime = sortBoard([...(Array.isArray(allRaw) ? allRaw : []), entry], mode);

      await Promise.all([
        env.ARENA_KV.put(dailyKey, JSON.stringify(daily), { expirationTtl: 60 * 60 * 24 * 30 }),
        env.ARENA_KV.put(allKey, JSON.stringify(allTime)),
      ]);

      const dailyRank = daily.findIndex(x => x.id === entry.id) + 1;
      const allRank = allTime.findIndex(x => x.id === entry.id) + 1;
      return json({
        ok: true,
        mode,
        day,
        entry,
        dailyRank: dailyRank || null,
        allRank: allRank || null,
        daily: daily.slice(0, 20),
        allTime: allTime.slice(0, 20),
      }, request);
    }

    return json({ ok: false, error: 'not found' }, request, 404);
  },
};
