/**
 * Utilitaires pour next/image — placeholder blur.
 *
 * Génère un SVG animé (shimmer) encodé en base64 utilisable comme
 * valeur de `blurDataURL` pour les images distantes.
 */

// ─── Shimmer SVG ──────────────────────────────────────────────────────────────

/**
 * Produit un SVG avec un dégradé animé de type « skeleton shimmer ».
 * Utilise des couleurs neutres adaptées au mode sombre.
 */
function shimmerSVG(w: number, h: number): string {
  return `
<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"
     xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs>
    <linearGradient id="shimmer" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%"   stop-color="#1e293b" />
      <stop offset="45%"  stop-color="#334155" />
      <stop offset="55%"  stop-color="#334155" />
      <stop offset="100%" stop-color="#1e293b" />
      <animateTransform
        attributeName="gradientTransform"
        type="translate"
        from="-1 0"
        to="2 0"
        dur="1.4s"
        repeatCount="indefinite" />
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#shimmer)" rx="4" />
</svg>`.trim();
}

// ─── Encodage base64 universel (SSR + browser) ────────────────────────────────

function toBase64(str: string): string {
  if (typeof window === 'undefined') {
    // Node.js (SSR / build time)
    return Buffer.from(str).toString('base64');
  }
  // Navigateur
  return window.btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
      String.fromCharCode(parseInt(p1, 16)),
    ),
  );
}

// ─── API publique ─────────────────────────────────────────────────────────────

/**
 * Renvoie un data-URI SVG utilisable comme `blurDataURL` dans next/image.
 *
 * @param width  Largeur cible du placeholder (défaut : 8 — très basse résolution)
 * @param height Hauteur cible du placeholder (défaut : 5)
 */
export function getShimmerDataURL(width = 8, height = 5): string {
  return `data:image/svg+xml;base64,${toBase64(shimmerSVG(width, height))}`;
}

/**
 * Sélectionne le `blurDataURL` à utiliser :
 * - celui de l'API s'il est fourni
 * - sinon un shimmer généré aux dimensions de l'image
 */
export function resolveBlurDataURL(
  blurDataURL?: string,
  width?: number,
  height?: number,
): string {
  return blurDataURL ?? getShimmerDataURL(width, height);
}
