import { NextRequest, NextResponse } from 'next/server';
import { Ratelimit }                 from '@upstash/ratelimit';
import { Redis }                     from '@upstash/redis';
import { Resend }                    from 'resend';
import { z }                         from 'zod';
import { env, backendUrl }           from '@/lib/env';
import { ContactSchema }             from '@/lib/validations/contact';
import {
  renderEmail,
  ContactNotification,
  ContactConfirmation,
}                                    from '@/lib/emails';

// ─── Constants ────────────────────────────────────────────────────────────────

const BACKEND_URL = backendUrl;
const FROM_EMAIL  = 'Portfolio <contact@boubaker.dev>';

// ─── Lazy singletons ──────────────────────────────────────────────────────────
//
// Redis valide l'URL à l'instanciation — initialiser au niveau module ferait
// planter `next build` avec les valeurs placeholder du .env.local.
// Les singletons sont créés à la première requête et réutilisés dans le worker.

let _redis:     Redis     | undefined;
let _ratelimit: Ratelimit | undefined;
let _resend:    Resend    | undefined;

function getRedis(): Redis {
  _redis ??= new Redis({
    url:   env.server.UPSTASH_REDIS_REST_URL!,
    token: env.server.UPSTASH_REDIS_REST_TOKEN!,
  });
  return _redis;
}

function getRatelimit(): Ratelimit {
  _ratelimit ??= new Ratelimit({
    redis:     getRedis(),
    limiter:   Ratelimit.slidingWindow(3, '1 h'),
    analytics: false,
  });
  return _ratelimit;
}

function getResend(): Resend {
  _resend ??= new Resend(env.server.RESEND_API_KEY);
  return _resend;
}

// ─── Schema étendu (inclut le timestamp anti-spam) ────────────────────────────

const BodySchema = ContactSchema.extend({
  loadedAt: z.number().int().positive(),
  // On accepte n'importe quelle valeur ici — on la vérifie manuellement après
  // pour retourner un 200 silencieux plutôt qu'un 400 qui alerterait les bots.
  honeypot: z.string().optional(),
});

type Body = z.infer<typeof BodySchema>;

// ─── Fire-and-forget log ──────────────────────────────────────────────────────

function logContact(data: Body): void {
  void fetch(`${BACKEND_URL}/admin/contact-log`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({
      name:      data.name,
      email:     data.email,
      subject:   data.subject,
      budget:    data.budget ?? null,
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => {});
}

// ─── Handler ──────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  // 1. Rate limiting
  const ip = request.headers.get('x-forwarded-for') ?? '127.0.0.1';
  try {
    const { success, reset } = await getRatelimit().limit(ip);
    if (!success) {
      const minutes = Math.ceil((reset - Date.now()) / 60_000);
      return NextResponse.json(
        { error: `Trop de messages envoyés. Réessaie dans ${minutes} minutes.` },
        { status: 429 },
      );
    }
  } catch (err) {
    // Redis indisponible (env non configuré) — on laisse passer plutôt que bloquer
    console.error('[contact] rate limiter unavailable:', err);
  }

  // 2. Validation Zod
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON invalide' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const data = parsed.data;

  // 3. Honeypot — réponse silencieuse pour ne pas alerter le bot
  if (data.honeypot) {
    return NextResponse.json({ success: true });
  }

  // 4. Anti-spam temporel — soumission en < 3 s = bot probable
  if (Date.now() - data.loadedAt < 3_000) {
    return NextResponse.json({ success: true });
  }

  // 5. Envoi email au propriétaire
  const sentAt      = new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
  const ownerHtml   = await renderEmail(ContactNotification, {
    name:    data.name,
    email:   data.email,
    subject: data.subject,
    budget:  data.budget,
    message: data.message,
    sentAt,
  });

  const { error: ownerError } = await getResend().emails.send({
    from:    FROM_EMAIL,
    to:      env.server.TO_EMAIL!,
    subject: `[Portfolio] Nouveau message — ${data.subject} (${data.name})`,
    html:    ownerHtml,
  });

  if (ownerError) {
    console.error('[contact] owner email failed:', ownerError);
    return NextResponse.json(
      { error: "Erreur lors de l'envoi. Réessaie plus tard." },
      { status: 500 },
    );
  }

  // Email de confirmation à l'expéditeur — fire-and-forget
  void renderEmail(ContactConfirmation, {
    name:    data.name,
    subject: data.subject,
    message: data.message,
  }).then((html) =>
    getResend().emails.send({
      from:    FROM_EMAIL,
      to:      data.email,
      subject: 'Message bien reçu !',
      html,
    }),
  ).catch((err: unknown) => {
    console.error('[contact] confirmation email failed:', err);
  });

  // 6. Log backend fire-and-forget
  logContact(data);

  return NextResponse.json({ success: true });
}
