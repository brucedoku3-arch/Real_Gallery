import { useEffect, useState } from 'react';
import { ArrowLeft, Maximize2, X } from 'lucide-react';
import { ArtworkCard } from '../components/ArtworkCard';
import { ArtworkImage } from '../components/ArtworkImage';
import { AvailabilityText } from '../components/AvailabilityText';
import { isSafeMediaUrl } from '../lib/supabase';
import type { Artwork } from '../types/gallery';

interface ArtworkDetailPageProps {
  artwork: Artwork | null;
  allArtworks: Artwork[];
  onNavigate: (path: string) => void;
  onSelectArtwork: (artwork: Artwork) => void;
  onEnquireAboutWork: (artwork: Artwork) => void;
}

export function ArtworkDetailPage({
  artwork,
  allArtworks,
  onNavigate,
  onSelectArtwork,
  onEnquireAboutWork,
}: ArtworkDetailPageProps) {
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setActiveImage(artwork?.image_url ?? null);
    setLightboxOpen(false);
  }, [artwork?.id, artwork?.image_url]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (!artwork) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-editorial text-3xl text-[#161513]">Artwork not found</h1>
        <p className="mt-3 text-sm text-[#5D574F]">
          The requested work may be unpublished or unavailable.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/gallery')}
          className="mt-6 min-h-[44px] bg-[#161513] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#F9F7F2]"
        >
          Return to Gallery
        </button>
      </div>
    );
  }

  const allImages = [artwork.image_url, ...artwork.additional_images].filter(
    (img): img is string => Boolean(img && isSafeMediaUrl(img))
  );
  const currentImg = activeImage || artwork.image_url;

  const formattedPrice =
    artwork.price !== null && artwork.price !== undefined && artwork.price !== ''
      ? typeof artwork.price === 'number'
        ? `${artwork.currency ? `${artwork.currency} ` : ''}${artwork.price.toLocaleString()}`
        : `${artwork.currency ? `${artwork.currency} ` : ''}${artwork.price}`
      : null;

  const relatedWorks = allArtworks
    .filter((a) => a.id !== artwork.id)
    .sort((a, b) => {
      const aSame = a.collection_id && a.collection_id === artwork.collection_id ? 1 : 0;
      const bSame = b.collection_id && b.collection_id === artwork.collection_id ? 1 : 0;
      return bSame - aSame;
    })
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-14">
      <button
        type="button"
        onClick={() => onNavigate('/gallery')}
        className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#5D574F] hover:text-[#161513] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Gallery</span>
      </button>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16 lg:items-start">
        {/* Viewing Room Plate */}
        <div className="lg:col-span-7">
          <div className="bg-[#F2EEE6] p-4 sm:p-8 lg:p-10">
            <ArtworkImage
              src={currentImg}
              alt={artwork.title}
              aspectClass="aspect-[4/4] sm:aspect-[5/4]"
              imgClassName="object-contain bg-[#F2EEE6]"
              isPlaceholder={artwork.isPlaceholder}
              showCaptionBelow={false}
              priority
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs italic text-[#706A60]">
              {artwork.isPlaceholder
                ? artwork.placeholderLabel ||
                  'Illustrative placeholder plate — not a verified artwork by Kojo Appiah Oppong'
                : `${artwork.title} — Kojo Appiah Oppong`}
            </div>

            {currentImg && isSafeMediaUrl(currentImg) && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[#161513] hover:text-[#7C5C3E] transition-colors whitespace-nowrap"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Full-Screen View</span>
              </button>
            )}
          </div>

          {allImages.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {allImages.map((imgUrl, idx) => (
                <button
                  key={imgUrl + idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`h-16 w-16 overflow-hidden border transition-opacity ${
                    currentImg === imgUrl
                      ? 'border-[#161513] opacity-100'
                      : 'border-[#E3DDD2] opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${artwork.title} view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Accession Ledger */}
        <div className="lg:col-span-5">
          <div className="border-b border-[#E3DDD2] pb-6">
            <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#706A60]">
              Kojo Appiah Oppong
            </p>
            <h1 className="mt-2 font-editorial text-4xl font-normal leading-tight text-[#161513] sm:text-5xl text-balance">
              {artwork.title}
            </h1>
          </div>

          <dl className="divide-y divide-[#E3DDD2] text-sm">
            <div className="flex items-baseline justify-between gap-4 py-4">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#706A60]">
                Availability
              </dt>
              <dd>
                <AvailabilityText availability={artwork.availability} />
              </dd>
            </div>

            {artwork.collection_title && (
              <div className="flex items-baseline justify-between gap-4 py-4">
                <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#706A60]">
                  Exhibition / Series
                </dt>
                <dd className="text-right text-[#161513]">{artwork.collection_title}</dd>
              </div>
            )}

            <div className="flex items-baseline justify-between gap-4 py-4">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#706A60]">
                Medium
              </dt>
              <dd className="text-right text-[#161513]">
                {artwork.medium || 'Pending cataloguing'}
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-4 py-4">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#706A60]">
                Dimensions
              </dt>
              <dd className="text-right text-[#161513] tabular-nums">
                {artwork.dimensions || 'Pending cataloguing'}
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-4 py-4">
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#706A60]">
                Year
              </dt>
              <dd className="text-right text-[#161513] tabular-nums">
                {artwork.year || 'Pending'}
              </dd>
            </div>

            {formattedPrice && (
              <div className="flex items-baseline justify-between gap-4 py-4">
                <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#706A60]">
                  Price
                </dt>
                <dd className="text-right font-medium text-[#161513] tabular-nums">
                  {formattedPrice}
                </dd>
              </div>
            )}
          </dl>

          {artwork.description && (
            <div className="mt-6 border-t border-[#E3DDD2] pt-6">
              <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#706A60]">
                Curatorial Notes
              </h2>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#4C4842] sm:text-base whitespace-pre-line">
                {artwork.description}
              </p>
            </div>
          )}

          {artwork.artist_note && (
            <div className="mt-6 border-t border-[#E3DDD2] pt-6">
              <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#706A60]">
                Artist Notes
              </h2>
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#4C4842] sm:text-base whitespace-pre-line">
                {artwork.artist_note}
              </p>
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              onClick={() => onEnquireAboutWork(artwork)}
              className="min-h-[50px] w-full bg-[#161513] px-6 py-3.5 text-xs font-medium tracking-[0.16em] uppercase text-[#F9F7F2] transition-colors hover:bg-[#33302B]"
            >
              Enquire About This Work
            </button>
            <p className="mt-3 text-center text-xs text-[#706A60]">
              Direct studio correspondence regarding acquisition, provenance, or viewing appointments.
            </p>
          </div>
        </div>
      </div>

      {/* Further Works */}
      {relatedWorks.length > 0 && (
        <section className="mt-20 border-t border-[#E3DDD2] pt-14">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-editorial text-3xl font-normal text-[#161513]">
              Further Works in the Gallery
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/gallery')}
              className="min-h-[44px] text-xs font-medium uppercase tracking-[0.14em] text-[#5D574F] hover:text-[#161513]"
            >
              View All
            </button>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
            {relatedWorks.map((rel) => (
              <ArtworkCard key={rel.id} artwork={rel} onSelect={onSelectArtwork} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && currentImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={artwork.title}
          className="fixed inset-0 z-50 flex flex-col bg-[#141311]/95 p-4 sm:p-8"
        >
          <div className="flex items-center justify-between text-[#F9F7F2]">
            <div>
              <p className="font-editorial text-xl">{artwork.title}</p>
              <p className="text-xs text-[#B5AEA3]">Kojo Appiah Oppong</p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close full-screen view"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#3E3A34] text-[#F9F7F2] hover:bg-[#F9F7F2] hover:text-[#161513] transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-hidden py-4">
            <img
              src={currentImg}
              alt={artwork.title}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
