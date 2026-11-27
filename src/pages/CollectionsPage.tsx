import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { ArtworkCard } from '../components/ArtworkCard';
import { ArtworkImage } from '../components/ArtworkImage';
import { isSafeMediaUrl } from '../lib/supabase';
import type { Artwork, Collection } from '../types/gallery';

interface CollectionsPageProps {
  collections: Collection[];
  artworks: Artwork[];
  selectedSlug?: string | null;
  loading: boolean;
  error: string | null;
  usingPlaceholders: boolean;
  onRetry: () => void;
  onNavigate: (path: string) => void;
  onSelectArtwork: (artwork: Artwork) => void;
}

export function CollectionsPage({
  collections,
  artworks,
  selectedSlug,
  loading,
  error,
  usingPlaceholders,
  onRetry,
  onNavigate,
  onSelectArtwork,
}: CollectionsPageProps) {
  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
        <div className="border-b border-[#E3DDD2] pb-8 animate-pulse">
          <div className="h-3 w-36 bg-[#EAE5DA]" />
          <div className="mt-3 h-12 w-72 bg-[#EAE5DA]" />
        </div>
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 animate-pulse">
          <div className="lg:col-span-7 aspect-[16/10] bg-[#EAE5DA]" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 bg-[#EAE5DA]" />
            <div className="h-9 w-3/4 bg-[#EAE5DA]" />
            <div className="h-20 w-full bg-[#EAE5DA]" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 text-center">
        <div className="border border-[#D9B6AF] bg-[#FDF5F3] p-10">
          <h1 className="font-editorial text-3xl text-[#161513]">Unable to load collections</h1>
          <p className="mt-3 text-sm text-[#5D574F]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 border border-[#161513] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#161513] hover:bg-[#161513] hover:text-[#F9F7F2] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const activeCollection = selectedSlug
    ? collections.find((c) => c.slug === selectedSlug || c.id === selectedSlug) || null
    : null;

  if (selectedSlug && !activeCollection) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-editorial text-3xl text-[#161513]">Collection not found</h1>
        <p className="mt-3 text-sm text-[#5D574F]">
          The requested exhibition could not be found in the current catalogue.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/collections')}
          className="mt-6 min-h-[44px] bg-[#161513] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#F9F7F2]"
        >
          View All Collections
        </button>
      </div>
    );
  }

  if (activeCollection) {
    const collectionArtworks = artworks.filter((a) => a.collection_id === activeCollection.id);
    const leadArtwork = collectionArtworks[0] || null;
    const leadImage = activeCollection.cover_image_url || leadArtwork?.image_url;

    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
        <button
          type="button"
          onClick={() => onNavigate('/collections')}
          className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#5D574F] hover:text-[#161513] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All Exhibitions</span>
        </button>

        {/* Exhibition Monograph Header */}
        <header className="mt-6 grid grid-cols-1 gap-10 border-b border-[#E3DDD2] pb-12 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#7C5C3E]">
              Curated Exhibition · {collectionArtworks.length}{' '}
              {collectionArtworks.length === 1 ? 'work' : 'works'}
            </p>
            <h1 className="mt-3 font-editorial text-4xl font-normal leading-tight text-[#161513] sm:text-5xl text-balance">
              {activeCollection.title}
            </h1>
            {activeCollection.description && (
              <p className="mt-6 flow-root max-w-prose text-base leading-relaxed text-[#4C4842] first-letter:font-editorial first-letter:text-5xl first-letter:font-normal first-letter:float-left first-letter:mr-3 first-letter:leading-none first-letter:text-[#161513]">
                {activeCollection.description}
              </p>
            )}
            <div className="mt-8 clear-both">
              <button
                type="button"
                onClick={() => onNavigate('/enquire?type=general')}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#161513] px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#161513] hover:bg-[#161513] hover:text-[#F9F7F2] transition-colors"
              >
                <span>Enquire About This Exhibition</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {leadImage && (
            <div className="lg:col-span-6">
              <ArtworkImage
                src={leadImage}
                alt={activeCollection.title}
                aspectClass="aspect-[16/10]"
                isPlaceholder={activeCollection.isPlaceholder}
                placeholderNote="Sample placeholder exhibition plate"
                priority
              />
            </div>
          )}
        </header>

        {collectionArtworks.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-editorial text-2xl text-[#161513]">
              No published works in this exhibition yet.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-12">
            {collectionArtworks.map((artwork, idx) => (
              <div
                key={artwork.id}
                className={idx === 0 && collectionArtworks.length > 2 ? 'lg:col-span-7' : 'lg:col-span-5'}
              >
                <ArtworkCard
                  artwork={artwork}
                  onSelect={onSelectArtwork}
                  aspectClass={idx === 0 ? 'aspect-[4/3]' : 'aspect-[4/5]'}
                  plateNumber={`Plate ${String(idx + 1).padStart(2, '0')}`}
                  showExcerpt={idx === 0}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
      <header className="border-b border-[#E3DDD2] pb-8">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#706A60]">
          Curated Bodies of Work
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-normal text-[#161513] sm:text-5xl lg:text-6xl">
          Collections &amp; Exhibitions
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5D574F] sm:text-base">
          Cohesive thematic series and exhibition rooms bringing together related works by Kojo Appiah Oppong.
        </p>
        {usingPlaceholders && (
          <p className="mt-3 text-xs text-[#7C5C3E]">
            Displaying clearly labelled sample placeholder exhibitions until curated series are published.
          </p>
        )}
      </header>

      {collections.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-editorial text-2xl text-[#161513]">
            No collections published yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E3DDD2]">
          {collections.map((collection, idx) => {
            const worksInCollection = artworks.filter((a) => a.collection_id === collection.id);
            const fallbackCover = collection.cover_image_url || worksInCollection[0]?.image_url;
            const imageFirst = idx % 2 === 0;
            const colHref = `/collections/${encodeURIComponent(collection.slug || collection.id)}`;

            return (
              <article key={collection.id} className="py-12 lg:py-16">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-14">
                  <div className={imageFirst ? 'lg:col-span-7' : 'lg:col-span-7 lg:order-2'}>
                    <button
                      type="button"
                      onClick={() => onNavigate(colHref)}
                      className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] focus-visible:ring-offset-4"
                    >
                      <ArtworkImage
                        src={fallbackCover}
                        alt={collection.title}
                        aspectClass="aspect-[16/10]"
                        imgClassName="object-cover group-hover:scale-[1.015]"
                        isPlaceholder={collection.isPlaceholder}
                        placeholderNote="Sample placeholder exhibition image"
                      />
                    </button>
                  </div>

                  <div className={imageFirst ? 'lg:col-span-5' : 'lg:col-span-5 lg:order-1'}>
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#7C5C3E] tabular-nums">
                      Exhibition {String(idx + 1).padStart(2, '0')} · {worksInCollection.length}{' '}
                      {worksInCollection.length === 1 ? 'work' : 'works'}
                      {collection.is_featured ? ' · Featured' : ''}
                    </p>
                    <h2 className="mt-2 font-editorial text-3xl font-normal text-[#161513] sm:text-4xl text-balance">
                      <button
                        type="button"
                        onClick={() => onNavigate(colHref)}
                        className="text-left hover:text-[#7C5C3E] transition-colors"
                      >
                        {collection.title}
                      </button>
                    </h2>

                    {collection.description && (
                      <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#4C4842] sm:text-base">
                        {collection.description}
                      </p>
                    )}

                    {/* Contact-sheet preview thumbnails */}
                    {worksInCollection.length > 0 && (
                      <div className="mt-6 flex flex-wrap items-center gap-2.5">
                        {worksInCollection.slice(0, 4).map((w) =>
                          w.image_url && isSafeMediaUrl(w.image_url) ? (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => onSelectArtwork(w)}
                              title={w.title}
                              className="h-14 w-14 overflow-hidden bg-[#EFEBE2] hover:opacity-80 transition-opacity"
                            >
                              <img
                                src={w.image_url}
                                alt={w.title}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            </button>
                          ) : null
                        )}
                      </div>
                    )}

                    <div className="mt-7">
                      <button
                        type="button"
                        onClick={() => onNavigate(colHref)}
                        className="inline-flex min-h-[44px] items-center gap-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#161513] underline decoration-[#C7BFAE] underline-offset-8 hover:decoration-[#161513]"
                      >
                        <span>Enter Exhibition</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
