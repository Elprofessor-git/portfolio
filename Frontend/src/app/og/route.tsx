import { ImageResponse } from '@vercel/og';
import { type NextRequest } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

export const runtime = 'nodejs';

const SIZE = { width: 1200, height: 630 };

function loadFont(name: string): ArrayBuffer {
  const buf = readFileSync(join(process.cwd(), 'public/fonts', name));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const title    = searchParams.get('title')    ?? 'Portfolio';
  const subtitle = searchParams.get('subtitle') ?? 'Développeur Full-Stack & IA';
  const type     = searchParams.get('type')     ?? 'page';

  const badge = type === 'project' ? '🚀 Projet' : '💼 Portfolio';

  return new ImageResponse(
    (
      <div
        style={{
          display:         'flex',
          flexDirection:   'column',
          justifyContent:  'space-between',
          width:           '100%',
          height:          '100%',
          padding:         '64px 72px',
          background:      'linear-gradient(135deg, #0f0c29 0%, #1a0533 50%, #0d0d26 100%)',
          fontFamily:      'sans-serif',
          position:        'relative',
        }}
      >
        {/* Cercles décoratifs */}
        <div
          style={{
            position:     'absolute',
            top:          '-80px',
            right:        '-80px',
            width:        '400px',
            height:       '400px',
            borderRadius: '50%',
            background:   'radial-gradient(circle, rgba(124,58,237,0.35) 0%, transparent 70%)',
            display:      'flex',
          }}
        />
        <div
          style={{
            position:     'absolute',
            bottom:       '-60px',
            left:         '10%',
            width:        '300px',
            height:       '300px',
            borderRadius: '50%',
            background:   'radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)',
            display:      'flex',
          }}
        />

        {/* Contenu principal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0px' }}>

          {/* Badge type */}
          <div
            style={{
              display:         'flex',
              alignSelf:       'flex-start',
              alignItems:      'center',
              padding:         '8px 20px',
              borderRadius:    '999px',
              background:      'rgba(124,58,237,0.25)',
              border:          '1px solid rgba(167,139,250,0.4)',
              color:           '#c4b5fd',
              fontSize:        '18px',
              fontWeight:      600,
              letterSpacing:   '0.05em',
              marginBottom:    '32px',
            }}
          >
            {badge}
          </div>

          {/* Titre */}
          <div
            style={{
              fontSize:     title.length > 40 ? '52px' : '64px',
              fontWeight:   800,
              color:        '#ffffff',
              lineHeight:   1.1,
              letterSpacing: '-0.02em',
              marginBottom: '20px',
              maxWidth:     '900px',
            }}
          >
            {title}
          </div>

          {/* Sous-titre */}
          <div
            style={{
              fontSize:   '26px',
              fontWeight: 400,
              color:      '#a78bfa',
              lineHeight: 1.4,
              maxWidth:   '800px',
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display:        'flex',
            justifyContent: 'space-between',
            alignItems:     'center',
            borderTop:      '1px solid rgba(167,139,250,0.2)',
            paddingTop:     '24px',
          }}
        >
          {/* Domaine */}
          <div
            style={{
              display:    'flex',
              alignItems: 'center',
              gap:        '12px',
            }}
          >
            <div
              style={{
                width:        '40px',
                height:       '40px',
                borderRadius: '50%',
                background:   'linear-gradient(135deg, #7c3aed, #a855f7)',
                display:      'flex',
                alignItems:   'center',
                justifyContent: 'center',
                fontSize:     '18px',
                fontWeight:   700,
                color:        '#fff',
              }}
            >
              B
            </div>
            <div
              style={{
                fontSize:     '22px',
                fontWeight:   600,
                color:        '#e9d5ff',
                letterSpacing: '-0.01em',
              }}
            >
              boubaker.dev
            </div>
          </div>

          {/* Stack technique */}
          <div
            style={{
              fontSize:      '16px',
              color:         '#7c6dad',
              letterSpacing: '0.04em',
              fontWeight:    500,
            }}
          >
            Next.js · FastAPI · pgvector
          </div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      fonts: [
        { name: 'NotoSans', data: loadFont('NotoSans-Regular.ttf'), weight: 400 },
        { name: 'NotoSans', data: loadFont('NotoSans-Bold.ttf'),    weight: 700 },
        { name: 'NotoSans', data: loadFont('NotoSans-Black.ttf'),   weight: 800 },
      ],
    },
  );
}
