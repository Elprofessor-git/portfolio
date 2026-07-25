import { backendUrl } from '@/lib/env';

const API_URL = backendUrl;

export async function GET(): Promise<Response> {
  const apiOk = await fetch(`${API_URL}/health`, { cache: 'no-store' })
    .then((r) => r.ok)
    .catch(() => false);

  return Response.json(
    {
      status:    apiOk ? 'healthy' : 'degraded',
      api:       apiOk ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
    },
    { status: apiOk ? 200 : 503 },
  );
}
