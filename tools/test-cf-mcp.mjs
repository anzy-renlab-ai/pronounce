import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/mcp.js';

function makeEnv(fixtures = {}) {
  return {
    ASSETS: {
      async fetch(req) {
        const u = new URL(req.url);
        if (Object.prototype.hasOwnProperty.call(fixtures, u.pathname)) {
          return new Response(JSON.stringify(fixtures[u.pathname]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('Not Found', { status: 404 });
      },
    },
  };
}

function makeReq(method, body = null, headers = {}) {
  return new Request('https://pronounce-renlab.pages.dev/mcp', {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === null ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
  });
}

test('Cloudflare Pages /mcp handles OPTIONS, GET 405, DELETE 200, and unsupported version 400', async () => {
  const env = makeEnv();
  const opt = await onRequest({ request: makeReq('OPTIONS'), env });
  assert.equal(opt.status, 204);
  assert.equal(opt.headers.get('Access-Control-Allow-Origin'), '*');

  const get = await onRequest({ request: makeReq('GET'), env });
  assert.equal(get.status, 405);
  assert.match((await get.json()).error.message, /Streamable-HTTP MCP/);

  const del = await onRequest({ request: makeReq('DELETE'), env });
  assert.equal(del.status, 200);

  const badVer = await onRequest({
    request: makeReq('POST', { jsonrpc: '2.0', id: 1, method: 'ping' }, { 'MCP-Protocol-Version': '1999-01-01' }),
    env,
  });
  assert.equal(badVer.status, 400);
});

test('Cloudflare Pages /mcp serves initialize, tools/list, pronounce, and search via ASSETS', async () => {
  const env = makeEnv({
    '/api/word/kettu.json': {
      word: 'Kettu',
      ipa: '/ˈkɛtuː/',
      respelling_us: 'KET too',
      category: 'tool',
      confidence: 'community-consensus',
    },
    '/api/words.json': [
      { word: 'Kettu', slug: 'kettu', category: 'tool', confidence: 'community-consensus' },
      { word: 'nginx', slug: 'nginx', category: 'project', confidence: 'creator-clarified' },
    ],
  });

  const init = await onRequest({
    request: makeReq('POST', { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }),
    env,
  });
  assert.equal(init.status, 200);
  assert.equal((await init.json()).result.serverInfo.name, 'pronounce');

  const call = await onRequest({
    request: makeReq('POST', { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'pronounce', arguments: { word: 'Kettu' } } }),
    env,
  });
  assert.equal(call.status, 200);
  const payload = JSON.parse((await call.json()).result.content[0].text);
  assert.equal(payload.word, 'Kettu');
  assert.equal(payload.respelling_us, 'KET too');
  assert.equal(payload.audio_url, 'https://pronounce.renlab.ai/audio/kettu.mp3');

  const miss = await onRequest({
    request: makeReq('POST', { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'pronounce', arguments: { word: 'no-such-word-xyz' } } }),
    env,
  });
  assert.equal(miss.status, 200);
  assert.equal(JSON.parse((await miss.json()).result.content[0].text).error, 'not_found');

  const search = await onRequest({
    request: makeReq('POST', { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'search_pronunciations', arguments: { query: 'ket' } } }),
    env,
  });
  assert.equal(search.status, 200);
  assert.equal(JSON.parse((await search.json()).result.content[0].text)[0].slug, 'kettu');
});
