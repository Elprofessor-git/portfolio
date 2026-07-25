'use client';

import Image from 'next/image';
import { useState, useEffect, useCallback } from 'react';
import { IconX } from '@tabler/icons-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface MDXImageProps {
  src: string;
  alt?: string;
  /** Rempli par la syntaxe Markdown ![alt](src "title") */
  title?: string;
}

// ─── Composant ────────────────────────────────────────────────────────────────

export default function MDXImage({ src, alt = '', title }: MDXImageProps) {
  const [open, setOpen] = useState(false);
  const caption = title || alt;

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  // Empêche le scroll du body quand la lightbox est ouverte
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      <figure className="my-8">
        <div
          className="relative aspect-video w-full cursor-zoom-in overflow-hidden rounded-lg shadow-md"
          onClick={() => setOpen(true)}
          role="button"
          tabIndex={0}
          aria-label={`Agrandir : ${alt}`}
          onKeyDown={(e) => e.key === 'Enter' && setOpen(true)}
        >
          <Image
            src={src}
            alt={alt}
            fill
            className="object-cover transition-transform duration-300 hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 896px"
          />
        </div>
        {caption && (
          <figcaption className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
            {caption}
          </figcaption>
        )}
      </figure>

      {/* ── Lightbox ────────────────────────────────────────────────────── */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-black/90 p-4"
          onClick={close}
          role="dialog"
          aria-modal
          aria-label={alt}
        >
          {/* Bouton fermer */}
          <button
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
            onClick={close}
            aria-label="Fermer"
          >
            <IconX size={20} />
          </button>

          {/* Image plein écran */}
          <div
            className="relative max-h-[90vh] max-w-[90vw]"
            style={{ aspectRatio: '16 / 9' }}
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={src}
              alt={alt}
              fill
              className="object-contain"
              sizes="90vw"
            />
          </div>

          {caption && (
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-white/70">
              {caption}
            </p>
          )}
        </div>
      )}
    </>
  );
}
