import {
  Body, Button, Column, Container, Head, Hr,
  Html, Preview, Row, Section, Text,
} from '@react-email/components';
import React from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ContactNotificationProps {
  name:    string;
  email:   string;
  subject: string;
  budget?: string;
  message: string;
  sentAt:  string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SUBJECT_LABELS: Record<string, string> = {
  mission:       'Mission / Freelance',
  collaboration: 'Collaboration',
  question:      'Question',
  autre:         'Autre',
};

// ─── Component ────────────────────────────────────────────────────────────────

export function ContactNotification({
  name, email, subject, budget, message, sentAt,
}: ContactNotificationProps) {
  const subjectLabel = SUBJECT_LABELS[subject] ?? subject;
  const replyHref    = `mailto:${email}?subject=${encodeURIComponent(`Re : [Portfolio] ${subjectLabel}`)}`;

  return (
    <Html lang="fr">
      <Head />
      <Preview>Nouveau message de {name} · {subjectLabel}</Preview>

      <Body style={s.body}>

        {/* ── Header ── */}
        <Section style={s.header}>
          <Text style={s.headerLogo}>B · Portfolio</Text>
        </Section>

        <Container style={s.container}>

          {/* ── Title ── */}
          <Section style={{ padding: '32px 40px 0' }}>
            <Text style={s.title}>Nouveau message</Text>
            <Text style={s.subtitle}>Envoyé depuis le formulaire de contact</Text>
          </Section>

          {/* ── Summary table ── */}
          <Section style={{ padding: '20px 40px 0' }}>

            <Row style={s.tableRowEven}>
              <Column style={s.tableLabel}>Nom</Column>
              <Column style={s.tableValue}>{name}</Column>
            </Row>

            <Row style={s.tableRowOdd}>
              <Column style={s.tableLabel}>Email</Column>
              <Column style={{ ...s.tableValue, color: '#6366f1' }}>{email}</Column>
            </Row>

            <Row style={s.tableRowEven}>
              <Column style={s.tableLabel}>Sujet</Column>
              <Column style={s.tableValue}>{subjectLabel}</Column>
            </Row>

            {budget && (
              <Row style={s.tableRowOdd}>
                <Column style={s.tableLabel}>Budget</Column>
                <Column style={s.tableValue}>{budget}</Column>
              </Row>
            )}

          </Section>

          {/* ── Message block ── */}
          <Section style={{ padding: '24px 40px 0' }}>
            <Text style={s.sectionLabel}>Message</Text>
            <Section style={s.messageBlock}>
              <Text style={s.messageText}>{message}</Text>
            </Section>
          </Section>

          {/* ── CTA ── */}
          <Section style={{ padding: '28px 40px 0', textAlign: 'center' as const }}>
            <Button href={replyHref} style={s.button}>
              Répondre à {name}
            </Button>
          </Section>

          <Hr style={s.hr} />

          {/* ── Footer ── */}
          <Section style={{ padding: '0 40px 32px' }}>
            <Text style={s.footer}>Reçu le {sentAt}</Text>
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
    color:          '#a5b4fc',
    fontSize:       '18px',
    fontWeight:     '700',
    margin:         0,
    letterSpacing:  '0.08em',
  },
  container: {
    maxWidth:        '600px',
    margin:          '0 auto',
    backgroundColor: '#ffffff',
    borderRadius:    '8px',
    overflow:        'hidden',
  },
  title: {
    fontSize:   '22px',
    fontWeight: '700',
    color:      '#1e293b',
    margin:     '0 0 6px',
  },
  subtitle: {
    fontSize: '13px',
    color:    '#94a3b8',
    margin:   0,
  },
  tableRowEven: {
    backgroundColor: '#ffffff',
    borderTop:       '1px solid #e2e8f0',
  },
  tableRowOdd: {
    backgroundColor: '#f8fafc',
    borderTop:       '1px solid #e2e8f0',
  },
  tableLabel: {
    padding:    '10px 16px',
    width:      '100px',
    fontSize:   '12px',
    fontWeight: '600' as const,
    color:      '#64748b',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
    borderRight: '1px solid #e2e8f0',
  },
  tableValue: {
    padding:  '10px 16px',
    fontSize: '14px',
    color:    '#1e293b',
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
    color:      '#334155',
    lineHeight: '1.7',
    margin:     0,
    whiteSpace: 'pre-wrap' as const,
  },
  button: {
    backgroundColor: '#6366f1',
    color:           '#ffffff',
    padding:         '12px 28px',
    borderRadius:    '6px',
    fontSize:        '14px',
    fontWeight:      '600' as const,
    textDecoration:  'none',
    display:         'inline-block',
  },
  hr: {
    borderColor: '#e2e8f0',
    margin:      '24px 40px',
  },
  footer: {
    fontSize: '12px',
    color:    '#94a3b8',
    margin:   0,
  },
} satisfies Record<string, React.CSSProperties>;
