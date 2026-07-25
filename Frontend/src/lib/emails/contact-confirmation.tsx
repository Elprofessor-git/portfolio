import {
  Body, Container, Head, Hr,
  Html, Link, Preview, Section, Text,
} from '@react-email/components';
import React from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ContactConfirmationProps {
  name:    string;
  subject: string;
  message: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SITE_URL   = 'https://boubaker.dev';
const GITHUB_URL = 'https://github.com/Elprofessor-git';

const SUBJECT_LABELS: Record<string, string> = {
  mission:       'Mission / Freelance',
  collaboration: 'Collaboration',
  question:      'Question',
  autre:         'Autre',
};

// ─── Component ────────────────────────────────────────────────────────────────

export function ContactConfirmation({ name, subject, message }: ContactConfirmationProps) {
  const subjectLabel = SUBJECT_LABELS[subject] ?? subject;

  return (
    <Html lang="fr">
      <Head />
      <Preview>J&apos;ai bien reçu ton message — je te réponds sous 48h ouvrées</Preview>

      <Body style={s.body}>

        {/* ── Header ── */}
        <Section style={s.header}>
          <Text style={s.headerLogo}>B · Portfolio</Text>
        </Section>

        <Container style={s.container}>

          {/* ── Greeting ── */}
          <Section style={{ padding: '36px 40px 0' }}>
            <Text style={s.greeting}>Merci {name} !</Text>
            <Text style={s.confirmation}>
              J&apos;ai bien reçu ton message concernant &ldquo;{subjectLabel}&rdquo; et je te
              répondrai sous <strong>48h ouvrées</strong>.
            </Text>
          </Section>

          {/* ── Message summary ── */}
          <Section style={{ padding: '4px 40px 0' }}>
            <Text style={s.sectionLabel}>Ton message</Text>
            <Section style={s.messageBlock}>
              <Text style={s.messageText}>{message}</Text>
            </Section>
          </Section>

          <Hr style={s.hr} />

          {/* ── En attendant ── */}
          <Section style={{ padding: '0 40px' }}>
            <Text style={s.waitingTitle}>En attendant…</Text>
            <Section style={s.linkRow}>
              <Link href={`${SITE_URL}/projects`} style={s.link}>
                → Voir mes projets
              </Link>
            </Section>
            <Section style={s.linkRow}>
              <Link href={GITHUB_URL} style={s.link}>
                → Mon GitHub
              </Link>
            </Section>
            <Section style={{ ...s.linkRow, marginBottom: 0 }}>
              <Link href={SITE_URL} style={s.link}>
                → boubaker.dev
              </Link>
            </Section>
          </Section>

          <Hr style={s.hr} />

          {/* ── Footer ── */}
          <Section style={{ padding: '0 40px 32px' }}>
            <Text style={s.footer}>
              Cet email a été envoyé suite à l&apos;utilisation du formulaire de contact
              sur{' '}
              <Link href={SITE_URL} style={s.footerLink}>
                boubaker.dev
              </Link>
              . Vous ne recevrez aucun autre email de notre part.
            </Text>
          </Section>

        </Container>
      </Body>
    </Html>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = {
  body: {
    backgroundColor: '#f1f5f9',
    margin:          0,
    padding:         '40px 0',
    fontFamily:      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  header: {
    backgroundColor: '#0f172a',
    padding:         '18px 0',
    textAlign:       'center' as const,
  },
  headerLogo: {
    color:         '#a5b4fc',
    fontSize:      '18px',
    fontWeight:    '700',
    margin:        0,
    letterSpacing: '0.08em',
  },
  container: {
    maxWidth:        '600px',
    margin:          '0 auto',
    backgroundColor: '#ffffff',
    borderRadius:    '8px',
    overflow:        'hidden',
  },
  greeting: {
    fontSize:   '26px',
    fontWeight: '700',
    color:      '#1e293b',
    margin:     '0 0 12px',
  },
  confirmation: {
    fontSize:   '15px',
    color:      '#334155',
    lineHeight: '1.7',
    margin:     0,
  },
  sectionLabel: {
    fontSize:      '11px',
    fontWeight:    '600' as const,
    color:         '#94a3b8',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    margin:        '0 0 8px',
  },
  messageBlock: {
    backgroundColor: '#f8fafc',
    borderLeft:      '3px solid #6366f1',
    borderRadius:    '4px',
    padding:         '16px',
  },
  messageText: {
    fontSize:   '14px',
    color:      '#64748b',
    lineHeight: '1.7',
    fontStyle:  'italic' as const,
    margin:     0,
    whiteSpace: 'pre-wrap' as const,
  },
  hr: {
    borderColor: '#e2e8f0',
    margin:      '24px 40px',
  },
  waitingTitle: {
    fontSize:   '15px',
    fontWeight: '600' as const,
    color:      '#1e293b',
    margin:     '0 0 12px',
  },
  linkRow: {
    margin: '0 0 8px',
  },
  link: {
    color:          '#6366f1',
    fontSize:       '14px',
    textDecoration: 'none',
    fontWeight:     '500' as const,
  },
  footer: {
    fontSize:   '12px',
    color:      '#94a3b8',
    lineHeight: '1.6',
    margin:     0,
  },
  footerLink: {
    color:          '#6366f1',
    textDecoration: 'none',
  },
} satisfies Record<string, React.CSSProperties>;
