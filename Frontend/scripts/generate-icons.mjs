import sharp from 'sharp';
import { existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(__dirname, '../public');
const source    = resolve(publicDir, 'icon-source.png');

if (!existsSync(source)) {
  console.error('❌  public/icon-source.png introuvable. Place une image PNG 1024×1024 à cet emplacement.');
  process.exit(1);
}

const icons = [
  { file: 'favicon-16x16.png',          size: 16  },
  { file: 'favicon-32x32.png',          size: 32  },
  { file: 'apple-touch-icon.png',       size: 180 },
  { file: 'android-chrome-192x192.png', size: 192 },
  { file: 'android-chrome-512x512.png', size: 512 },
  { file: 'og-icon-1200x630.png',       width: 1200, height: 630 },
];

for (const icon of icons) {
  const dest = resolve(publicDir, icon.file);
  const resize = icon.size
    ? { width: icon.size, height: icon.size }
    : { width: icon.width, height: icon.height, fit: 'contain', background: { r: 124, g: 58, b: 237, alpha: 1 } };

  await sharp(source).resize(resize).toFile(dest);
  console.log(`✓  ${icon.file}`);
}

console.log('\nIcones générées dans public/. Pense à créer safari-pinned-tab.svg manuellement.');
