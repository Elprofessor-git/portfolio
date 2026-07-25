import GithubSlugger from 'github-slugger';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Supprime les marqueurs Markdown courants du texte d'un titre
 * (gras, italique, code inline, liens) pour obtenir du texte brut.
 */
function stripMarkdown(raw: string): string {
  return raw
    .replace(/\*\*(.+?)\*\*/g, '$1')    // **gras**
    .replace(/\*(.+?)\*/g, '$1')         // *italique*
    .replace(/__(.+?)__/g, '$1')         // __gras__
    .replace(/_(.+?)_/g, '$1')           // _italique_
    .replace(/`(.+?)`/g, '$1')           // `code`
    .replace(/\[(.+?)\]\(.+?\)/g, '$1') // [texte](url)
    .trim();
}

// ─── Extraction principale ────────────────────────────────────────────────────

/**
 * Extrait les titres H2 et H3 d'une chaîne MDX/Markdown et génère les IDs
 * **identiques** à ceux produits par `rehype-slug` (même bibliothèque
 * `github-slugger`), garantissant que les ancres du TOC correspondent aux
 * IDs des éléments rendus dans la page.
 *
 * @param mdxSource - Contenu MDX brut (non compilé)
 * @returns Liste ordonnée de titres avec id, texte et niveau
 */
export function extractTocHeadings(mdxSource: string | null | undefined): TocHeading[] {
  if (!mdxSource) return [];
  // rehype-slug utilise une instance GithubSlugger par document ;
  // on fait pareil pour que les doublons soient dédupliqués de la même façon.
  const slugger = new GithubSlugger();
  const headings: TocHeading[] = [];

  // On ignore les blocs de code fenced (``` … ```) pour éviter
  // de capturer des "#" dans les commentaires.
  const withoutCodeBlocks = mdxSource.replace(/```[\s\S]*?```/g, '');

  const LINE_RE = /^(#{2,3})\s+(.+)$/gm;
  let match: RegExpExecArray | null;

  while ((match = LINE_RE.exec(withoutCodeBlocks)) !== null) {
    const level = match[1].length as 2 | 3;
    const rawText = match[2];
    const text = stripMarkdown(rawText);
    const id = slugger.slug(text);

    headings.push({ id, text, level });
  }

  return headings;
}
