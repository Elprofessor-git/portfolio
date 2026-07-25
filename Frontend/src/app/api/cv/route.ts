import { readFile } from 'node:fs/promises';
import { join }      from 'node:path';
import { env, backendUrl } from '@/lib/env'

const BACKEND_URL = backendUrl;
const CV_FILENAME = 'CV-Boubaker.pdf';

// ─── Fire-and-forget : log côté backend ───────────────────────────────────────

function logDownload(): void {
  void fetch(`${BACKEND_URL}/stats/cv_download`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({
      event:     'cv_download',
      filename:  CV_FILENAME,
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => {
    // Le backend peut ne pas encore exposer cet endpoint — on ignore silencieusement
  });
}

// ─── Route handler ────────────────────────────────────────────────────────────

/**
 * GET /api/cv
 *
 * Sert /public/cv.pdf avec les bons headers de téléchargement.
 * Enregistre le téléchargement côté backend en fire-and-forget :
 * l'appel backend n'est pas attendu et ne peut pas faire échouer la réponse.
 */
export async function GET(): Promise<Response> {
  const filePath = join(process.cwd(), 'public', 'cv.pdf');

  let pdf: Buffer;
  try {
    pdf = await readFile(filePath);
  } catch {
    return new Response('CV non disponible pour le moment.', { status: 404 });
  }

  // Log fire-and-forget — ne bloque pas la réponse
  logDownload();

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type':        'application/pdf',
      'Content-Disposition': `attachment; filename="${CV_FILENAME}"`,
      'Content-Length':      String(pdf.byteLength),
      'Cache-Control':       'no-store',
    },
  });
}
