import { env, backendUrl } from '@/lib/env'
const BACKEND_URL = backendUrl;

export async function GET(
  _request: Request,
  { params }: { params: { sessionId: string } },
): Promise<Response> {
  const { sessionId } = params;

  try {
    const upstream = await fetch(
      `${BACKEND_URL}/rag/history/${encodeURIComponent(sessionId)}`,
      { headers: { 'Content-Type': 'application/json' } },
    );

    const body = await upstream.text();
    return new Response(body, {
      status: upstream.ok ? 200 : upstream.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response('[]', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
