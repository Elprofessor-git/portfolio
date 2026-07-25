'use client';

import Image from 'next/image';
import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconX } from '@tabler/icons-react';
import type { ProjectImage } from '@/types/project';
import { resolveBlurDataURL } from '@/lib/image';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ImageGalleryProps {
  images: ProjectImage[];
}

// ─── Vignette cliquable ───────────────────────────────────────────────────────

interface ThumbProps {
  image: ProjectImage;
  index: number;
  onOpen: (i: number) => void;
  sizes?: string;
  extraCount?: number;
}

function Thumb({
  image,
  index,
  onOpen,
  sizes = '(max-width: 768px) 100vw, 50vw',
  extraCount,
}: ThumbProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      aria-label={`Agrandir : ${image.alt}`}
      className="group relative h-full w-full cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
    >
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        placeholder="blur"
        blurDataURL={resolveBlurDataURL(image.blurDataURL, image.width, image.height)}
      />

      {/* Overlay "+N autres" */}
      {extraCount !== undefined && extraCount > 0 ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <span className="text-lg font-bold text-white">+{extraCount} autres</span>
        </div>
      ) : (
        <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20" />
      )}
    </button>
  );
}

// ─── Grille 1 image ───────────────────────────────────────────────────────────

function SingleLayout({
  image,
  onOpen,
}: {
  image: ProjectImage;
  onOpen: (i: number) => void;
}) {
  return (
    <figure>
      <div className="relative aspect-video w-full overflow-hidden rounded-xl">
        <Thumb
          image={image}
          index={0}
          onOpen={onOpen}
          sizes="(max-width: 1200px) 100vw, 896px"
        />
      </div>
      {image.caption && (
        <figcaption className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
          {image.caption}
        </figcaption>
      )}
    </figure>
  );
}

// ─── Grille 2 images ──────────────────────────────────────────────────────────

function DualLayout({
  images,
  onOpen,
}: {
  images: ProjectImage[];
  onOpen: (i: number) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {images.map((img, i) => (
        <figure key={`${img.src}-${i}`}>
          <div className="relative aspect-video w-full overflow-hidden rounded-xl">
            <Thumb
              image={img}
              index={i}
              onOpen={onOpen}
              sizes="(max-width: 768px) 50vw, 448px"
            />
          </div>
          {img.caption && (
            <figcaption className="mt-1.5 text-center text-xs text-gray-500 dark:text-gray-400">
              {img.caption}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

// ─── Grille 3+ images (hero) ──────────────────────────────────────────────────

function HeroLayout({
  images,
  onOpen,
}: {
  images: ProjectImage[];
  onOpen: (i: number) => void;
}) {
  const extraCount = images.length - 3;

  return (
    <div className="flex h-72 gap-2 sm:h-96">
      {/* Grande image gauche : 2/3 */}
      <div className="relative w-2/3 overflow-hidden rounded-xl">
        <Thumb
          image={images[0]}
          index={0}
          onOpen={onOpen}
          sizes="(max-width: 768px) 66vw, 600px"
        />
      </div>

      {/* Colonne droite : 1/3, deux vignettes empilées */}
      <div className="flex w-1/3 flex-col gap-2">
        <div className="relative flex-1 overflow-hidden rounded-xl">
          <Thumb
            image={images[1]}
            index={1}
            onOpen={onOpen}
            sizes="(max-width: 768px) 33vw, 300px"
          />
        </div>
        <div className="relative flex-1 overflow-hidden rounded-xl">
          <Thumb
            image={images[2]}
            index={2}
            onOpen={onOpen}
            sizes="(max-width: 768px) 33vw, 300px"
            extraCount={extraCount > 0 ? extraCount : undefined}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Lightbox (portée dans document.body via createPortal) ────────────────────

interface LightboxProps {
  images: ProjectImage[];
  activeIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  closeRef: React.RefObject<HTMLButtonElement>;
}

function Lightbox({
  images,
  activeIndex,
  onClose,
  onPrev,
  onNext,
  closeRef,
}: LightboxProps) {
  const image       = images[activeIndex];
  const hasSiblings = images.length > 1;

  return (
    <div
      role="dialog"
      aria-modal
      aria-label={image.alt || 'Image en plein écran'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Bouton fermer */}
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Fermer (Échap)"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <IconX size={20} />
      </button>

      {/* Image principale */}
      <div
        className="flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <Image
          key={image.src}
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          className="max-h-[80vh] w-auto max-w-[90vw] rounded-lg object-contain shadow-2xl"
          placeholder="blur"
          blurDataURL={resolveBlurDataURL(image.blurDataURL, image.width, image.height)}
          priority
        />
      </div>

      {/* Flèche gauche */}
      {hasSiblings && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onPrev(); }}
          aria-label="Image précédente (←)"
          className="absolute left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-5"
        >
          <IconChevronLeft size={24} />
        </button>
      )}

      {/* Flèche droite */}
      {hasSiblings && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onNext(); }}
          aria-label="Image suivante (→)"
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-5"
        >
          <IconChevronRight size={24} />
        </button>
      )}

      {/* Bas : caption + indicateur */}
      <div
        className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 pb-6 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        {image.caption && (
          <p className="text-sm text-white/80">{image.caption}</p>
        )}
        {hasSiblings && (
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-sm">
            {activeIndex + 1} / {images.length}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────

export default function ImageGallery({ images }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex]       = useState(-1);
  const closeButtonRef                       = useRef<HTMLButtonElement>(null);
  const previouslyFocused                    = useRef<Element | null>(null);

  const isOpen = activeIndex !== -1;

  const close = useCallback(() => setActiveIndex(-1), []);
  const prev  = useCallback(
    () => setActiveIndex((i) => (i - 1 + images.length) % images.length),
    [images.length],
  );
  const next  = useCallback(
    () => setActiveIndex((i) => (i + 1) % images.length),
    [images.length],
  );
  const openAt = useCallback((index: number) => {
    previouslyFocused.current = document.activeElement;
    setActiveIndex(index);
  }, []);

  // Scroll lock + navigation clavier
  useEffect(() => {
    if (!isOpen) return;

    closeButtonRef.current?.focus();
    const saved = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape')     { close(); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); prev(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    }
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = saved;
      if (previouslyFocused.current instanceof HTMLElement) {
        previouslyFocused.current.focus();
      }
    };
  }, [isOpen, close, prev, next]);

  if (images.length === 0) return null;

  const grid =
    images.length === 1 ? <SingleLayout image={images[0]} onOpen={openAt} />
    : images.length === 2 ? <DualLayout images={images} onOpen={openAt} />
    : <HeroLayout images={images} onOpen={openAt} />;

  return (
    <section aria-label="Galerie du projet" className="mt-12">
      <h2 className="mb-5 text-xl font-semibold text-gray-900 dark:text-white">
        Galerie
      </h2>

      {grid}

      {isOpen && createPortal(
        <Lightbox
          images={images}
          activeIndex={activeIndex}
          onClose={close}
          onPrev={prev}
          onNext={next}
          closeRef={closeButtonRef}
        />,
        document.body,
      )}
    </section>
  );
}
