export const runtime = 'edge';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const enc = new TextEncoder();

function sseData(payload: object): Uint8Array {
  return enc.encode(`data: ${JSON.stringify(payload)}\n\n`);
}

const MOCK_SOURCES = [
  { title: 'Portfolio RAG',   slug: 'portfolio-rag'   },
  { title: 'Portfolio RAG 2', slug: 'portfolio-rag-2' },
];

// ─── Handler ─────────────────────────────────────────────────────────────────

export async function POST(request: Request): Promise<Response> {
  let query = '';
  try {
    const body = await request.json() as { query?: string };
    query = body.query?.trim() ?? '';
  } catch { /* ignore — query reste vide */ }

  // Réponse simulée, découpée mot par mot pour le streaming
  const fullText =
    `Bonjour ! Je suis l'assistant du portfolio. ` +
    `Tu m'as demandé : « ${query || '...'} ». ` +
    `Je vais chercher dans mes projets... ` +
    `J'ai trouvé 2 projets pertinents.`;

  // Chaque mot devient un token (espace inclus sauf dernier)
  const words  = fullText.split(' ');
  const tokens = words.map((w, i) => (i < words.length - 1 ? w + ' ' : w));

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();

  void (async () => {
    try {
      // Stream token par token via setInterval à 80 ms
      await new Promise<void>((resolve, reject) => {
        let i = 0;
        const interval = setInterval(() => {
          if (i >= tokens.length) {
            clearInterval(interval);
            resolve();
            return;
          }
          writer
            .write(sseData({ type: 'token', token: tokens[i++] }))
            .catch((err) => { clearInterval(interval); reject(err as Error); });
        }, 80);
      });

      // Sources RAG simulées (légère pause pour imiter le retrieval)
      await new Promise<void>((r) => setTimeout(r, 150));
      await writer.write(sseData({ type: 'sources', sources: MOCK_SOURCES }));
      await writer.write(sseData({ type: 'done' }));
    } catch {
      // Écriture impossible (client déconnecté) — on ignore
    } finally {
      await writer.close().catch(() => {});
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
