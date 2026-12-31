// Cloudflare Pages Function for the hosted MCP endpoint.
// Public URL: https://pronounce.renlab.ai/mcp (and *.pages.dev/mcp).
// Mirrors api/mcp.js 1:1 while reading /api/*.json directly from
// context.env.ASSETS (zero outbound CDN hop, unlimited Pages static reads).

import mcpLib from "../api/mcp-lib.js";

const { handleRequest, SUPPORTED_PROTOCOLS } = mcpLib;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function makeAssetsFetch(request, env) {
  const origin = new URL(request.url).origin;
  return async function assetsFetch(targetUrl) {
    const u = new URL(String(targetUrl));
    if (env && env.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(new Request(origin + u.pathname + u.search, { method: "GET" }));
    }
    return fetch(targetUrl);
  };
}

export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (method === "GET") {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        error: {
          code: -32000,
          message:
            "Streamable-HTTP MCP endpoint. POST JSON-RPC 2.0 messages " +
            "(initialize, tools/list, tools/call). " +
            "Add to Claude Code: claude mcp add --transport http pronounce " +
            "https://pronounce.renlab.ai/mcp",
        },
      },
      405,
    );
  }
  if (method === "DELETE") {
    return new Response(null, { status: 200, headers: CORS_HEADERS });
  }
  if (method !== "POST") {
    return jsonResponse({ error: "POST, GET, DELETE, OPTIONS only" }, 405);
  }

  const pv = request.headers.get("mcp-protocol-version");
  if (pv !== null && SUPPORTED_PROTOCOLS.indexOf(String(pv)) === -1) {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32000,
          message:
            "Unsupported MCP-Protocol-Version: " +
            pv +
            " (supported: " +
            SUPPORTED_PROTOCOLS.join(", ") +
            ")",
        },
      },
      400,
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(await request.text());
  } catch (e) {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: " + e.message },
      },
      400,
    );
  }

  try {
    const fetchImpl = makeAssetsFetch(request, env);
    const r = await handleRequest(fetchImpl, parsed);
    if (r.body === undefined) {
      return new Response(null, { status: r.status, headers: CORS_HEADERS });
    }
    return jsonResponse(r.body, r.status);
  } catch {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32603, message: "Internal error" },
      },
      500,
    );
  }
}
