export const runtime = 'edge';

import { env, backendUrl } from '@/lib/env';

// ─── Constants ────────────────────────────────────────────────────────────────

const BACKEND_URL = backendUrl;
const MAX_RPH     = 20;         // max requests per sessionId per hour
const WINDOW_MS   = 3_600_000;  // 1 hour
const TIMEOUT_MS  = 30_000;     // 30 seconds

// ─── In-memory rate limiter ───────────────────────────────────────────────────
//
// Map is per-isolate — resets on cold start, acceptable for edge rate limiting.

const rlMap = new Map<string, { count: number; resetAt: number }>();

function allowRequest(sessionId: string): boolean {
  const now   = Date.now();
  const entry = rlMap.get(sessionId);

  if (!entry || now >= entry.resetAt) {
    rlMap.set(sessionId, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_RPH) return false;
  entry.count++;
  return true;
}

// ─── SSE helpers ─────────────────────────────────────────────────────────────

const enc = new TextEncoder();

function sseFrame(eventType: string, data: string): Uint8Array {
  return enc.encode(`event: ${eventType}\ndata: ${data}\n\n`);
}

// ─── Handler ─────────────────────────────────────────────────────────────────

export async function POST(request: Request): Promise<Response> {
  // Mock mode — court-circuite FastAPI pour les tests frontend
  if (env.server.MOCK_CHAT === 'true') {
    const body = await request.text();
    return fetch(new URL('/api/chat/mock', request.url), {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
  }

  // 1. Parse body
  let query: string;
  let sessionId: string;
  let history: unknown[];

  try {
    const body = await request.json() as Record<string, unknown>;
    query     = typeof body.query     === 'string' ? body.query.trim()       : '';
    sessionId = typeof body.sessionId === 'string' ? body.sessionId          : crypto.randomUUID();
    history   = Array.isArray(body.history)        ? body.history.slice(-6)  : [];
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  if (!query) return new Response('Missing query', { status: 400 });

  // 2. Rate limiting
  if (!allowRequest(sessionId)) {
    return new Response('Trop de messages. Réessaie dans une heure.', { status: 429 });
  }

  // 3. Timers
  const startTime  = Date.now();
  const controller = new AbortController();
  const timeoutId  = setTimeout(() => controller.abort(), TIMEOUT_MS);

  // 4. TransformStream — pipe FastAPI SSE → client, parse in-flight for logging
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();

  void (async () => {
    let fullResponse = '';
    let sourceSlugs: string[] = [];
    let streamOk = false;

    try {
      const upstream = await fetch(`${BACKEND_URL}/rag/query`, {
        method:  'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key':    env.server.RAG_API_KEY,
        },
        body:   JSON.stringify({ query, session_id: sessionId, history }),
        signal: controller.signal,
      });

      if (!upstream.ok || !upstream.body) {
        await writer.write(sseFrame('error', JSON.stringify({
          message: `Le serveur a retourné une erreur (${upstream.status}).`,
        })));
        return;
      }

      // Pipe and parse simultaneously
      const reader  = upstream.body.getReader();
      const decoder = new TextDecoder();
      let   buffer  = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // Forward raw bytes to the client unchanged
        await writer.write(value);

        // Parse SSE events to accumulate log data
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6)) as {
              type:     string;
              token?:   string;
              sources?: Array<{ title: string; slug: string }>;
            };
            if (data.type === 'token'   && data.token)   fullResponse += data.token;
            if (data.type === 'sources' && data.sources) sourceSlugs  = data.sources.map((s) => s.slug);
          } catch { /* malformed chunk — ignore */ }
        }
      }

      streamOk = true;
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort) {
        await writer.write(sseFrame('timeout', JSON.stringify({
          message: 'La requête a expiré après 30 secondes.',
        })));
      } else {
        await writer.write(sseFrame('error', JSON.stringify({
          message: 'Le serveur est indisponible. Réessaie dans un instant.',
        })));
      }
    } finally {
      clearTimeout(timeoutId);
      await writer.close().catch(() => {});

      // Fire-and-forget — only on successful streams with content
      if (streamOk && fullResponse) {
        fetch(`${BACKEND_URL}/rag/log`, {
          method:  'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key':    env.server.RAG_API_KEY,
          },
          body: JSON.stringify({
            session_id:       sessionId,
            query,
            response:         fullResponse,
            chunks_used:      sourceSlugs,
            response_time_ms: Date.now() - startTime,
          }),
        }).catch(() => {});
      }
    }
  })();

  return new Response(readable, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
