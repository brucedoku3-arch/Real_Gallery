import { ArrowRight, RefreshCw } from 'lucide-react';
import { ArtworkCard } from '../components/ArtworkCard';
import { ArtworkImage } from '../components/ArtworkImage';
import { AvailabilityText } from '../components/AvailabilityText';
import type { Artwork, Collection } from '../types/gallery';

interface HomePageProps {
  artworks: Artwork[];
  collections: Collection[];
  loading: boolean;
  error: string | null;
  isDatabaseEmpty: boolean;
  usingPlaceholders: boolean;
  publicConnected: boolean;
  onRetry: () => void;
  onToggleSamplePreview: () => void;
  onNavigate: (path: string) => void;
  onSelectArtwork: (artwork: Artwork) => void;
}

export function HomePage({
  artworks,
  collections,
  loading,
  error,
  isDatabaseEmpty,
  usingPlaceholders,
  publicConnected,
  onRetry,
  onToggleSamplePreview,
  onNavigate,
  onSelectArtwork,
}: HomePageProps) {
  const heroArtwork = artworks.find((a) => a.featured) || artworks[0] || null;
  const remainingWorks = artworks.filter((a) => a.id !== heroArtwork?.id);
  const leadSelected = remainingWorks[0] || heroArtwork;
  const companionSelected = remainingWorks.slice(1, 3);

  return (
    <div>
      {/* Editorial First Screen — Artwork First */}
      <section className="mx-auto max-w-7xl px-4 pt-4 pb-14 sm:px-6 lg:px-10 lg:pt-10 lg:pb-24">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-14">
          {/* Primary Visual Anchor: Featured Artwork (First in DOM & Left on Desktop) */}
          <div className="lg:col-span-7">
            {loading ? (
              <div className="aspect-[4/3] lg:h-full lg:min-h-[520px] w-full animate-pulse bg-[#EAE5DA]" />
            ) : error ? (
              <div className="aspect-[4/3] lg:h-full lg:min-h-[520px] w-full border border-[#D9B6AF] bg-[#FDF5F3] p-8 flex flex-col items-center justify-center text-center">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#733A2D]">
                  Catalog Unavailable
                </p>
                <h2 className="mt-2 font-editorial text-3xl text-[#161513]">
                  Unable to load the gallery catalog
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#5D574F]">{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-6 inline-flex min-h-[44px] items-center gap-2 border border-[#161513] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#161513] hover:bg-[#161513] hover:text-[#F9F7F2] transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Connection</span>
                </button>
              </div>
            ) : heroArtwork ? (
              <button
                type="button"
                onClick={() => onSelectArtwork(heroArtwork)}
                className="block w-full h-full text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F9F7F2]"
              >
                <ArtworkImage
                  src={heroArtwork.image_url}
                  alt={heroArtwork.title}
                  aspectClass="aspect-[4/3] lg:h-full lg:min-h-[520px]"
                  imgClassName="object-cover group-hover:scale-[1.01]"
                  isPlaceholder={heroArtwork.isPlaceholder}
                  placeholderNote={
                    heroArtwork.placeholderLabel ||
                    'Sample placeholder plate — not a verified work by Kojo Appiah Oppong'
                  }
                  priority
                />
              </button>
            ) : (
              <div className="aspect-[4/3] lg:h-full lg:min-h-[520px] w-full border border-[#E3DDD2] bg-[#F2EEE6] p-8 flex flex-col items-center justify-center text-center">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#706A60]">
                  Studio Archive
                </p>
                <h2 className="mt-2 font-editorial text-3xl text-[#161513]">
                  Catalogue Pending Publication
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#5D574F]">
                  No artworks have been published to the public gallery yet. Approved works by Kojo Appiah Oppong will appear here once published from the studio.
                </p>
                {isDatabaseEmpty && (
                  <button
                    type="button"
                    onClick={onToggleSamplePreview}
                    className="mt-6 min-h-[44px] border border-[#161513] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#161513] hover:bg-[#161513] hover:text-[#F9F7F2] transition-colors"
                  >
                    Preview Sample Layout
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Curatorial Introduction & Artwork Plaque */}
          <div className="lg:col-span-5 flex flex-col justify-between py-1">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#706A60]">
                Kojo Appiah Oppong · Contemporary Visual Art
              </p>
              <h1 className="mt-3 font-editorial text-4xl font-normal leading-[0.98] tracking-tight text-[#161513] sm:text-5xl lg:text-[3.75rem] text-balance">
                THE LIVING GALLERY
              </h1>
              <p className="mt-4 font-editorial text-xl italic leading-snug text-[#5D574F] sm:text-2xl">
                A living catalogue of material inquiry, form, and quiet permanence.
              </p>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-[#4C4842] sm:text-base">
                Presenting works, curated exhibitions, and direct studio enquiries for visual artist Kojo Appiah Oppong.
              </p>
            </div>

            <div className="mt-8 lg:mt-10">
              {loading ? (
                <div className="border-t border-[#E3DDD2] pt-5 pb-6 space-y-2 animate-pulse">
                  <div className="h-3 w-24 bg-[#EAE5DA]" />
                  <div className="h-7 w-48 bg-[#EAE5DA]" />
                  <div className="h-3 w-40 bg-[#EAE5DA]" />
                </div>
              ) : (
                heroArtwork && (
                  <div className="border-t border-[#E3DDD2] pt-5 pb-6">
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#706A60]">
                        {heroArtwork.isPlaceholder ? 'Sample Lead Plate' : 'Lead Plate'}
                      </p>
                      <AvailabilityText availability={heroArtwork.availability} />
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectArtwork(heroArtwork)}
                      className="mt-1.5 block text-left font-editorial text-2xl text-[#161513] hover:text-[#7C5C3E] transition-colors"
                    >
                      {heroArtwork.title}
                    </button>
                    <p className="mt-1 text-xs text-[#5D574F] tabular-nums">
                      {[heroArtwork.medium, heroArtwork.dimensions, heroArtwork.year]
                        .filter(Boolean)
                        .join(' · ') || 'Catalogue details pending'}
                    </p>
                  </div>
                )
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/gallery')}
                  className="inline-flex min-h-[48px] items-center gap-3 bg-[#161513] px-7 py-3 text-xs font-medium tracking-[0.16em] uppercase text-[#F9F7F2] transition-colors hover:bg-[#33302B] whitespace-nowrap"
                >
                  <span>Enter the Gallery</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="inline-flex min-h-[48px] items-center px-2 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#161513] underline decoration-[#C7BFAE] underline-offset-8 transition-colors hover:decoration-[#161513] whitespace-nowrap"
                >
                  About the Artist
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {usingPlaceholders && !error && (
        <div className="border-t border-[#E3DDD2] bg-[#F2EEE6]">
          <div className="mx-auto flex flex-wrap items-center justify-between gap-3 max-w-7xl px-4 py-2.5 sm:px-6 lg:px-10">
            <p className="text-xs text-[#5D574F]">
              {publicConnected
                ? 'Sample exhibition preview: Displaying clearly labelled sample plates because no works are published in the database yet.'
                : 'Sample preview mode (database not connected): Displaying clearly labelled placeholder plates until live Supabase credentials are configured.'}
            </p>
            {isDatabaseEmpty && (
              <button
                type="button"
                onClick={onToggleSamplePreview}
                className="text-xs font-medium underline underline-offset-4 text-[#161513] hover:text-[#7C5C3E]"
              >
                Exit Sample Preview
              </button>
            )}
          </div>
        </div>
      )}

      {/* Curated Exhibition Wall — Asymmetric Rhythm */}
      {!loading && !error && leadSelected && (
        <section className="border-t border-[#E3DDD2] py-14 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#706A60]">
                  Catalogue Selection
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-normal text-[#161513] sm:text-4xl lg:text-[2.75rem]">
                  Selected Works
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/gallery')}
                className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#161513] underline decoration-[#C7BFAE] underline-offset-8 hover:decoration-[#161513] self-start sm:self-auto"
              >
                <span>View Full Gallery</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
              <div className={companionSelected.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <ArtworkCard
                  artwork={leadSelected}
                  onSelect={onSelectArtwork}
                  aspectClass="aspect-[4/3]"
                  plateNumber="Plate 01"
                  showExcerpt
                />
              </div>

              {companionSelected.length > 0 && (
                <div className="lg:col-span-5 grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-1">
                  {companionSelected.map((artwork, index) => (
                    <ArtworkCard
                      key={artwork.id}
                      artwork={artwork}
                      onSelect={onSelectArtwork}
                      aspectClass={index === 0 ? 'aspect-[4/3]' : 'aspect-[4/5]'}
                      plateNumber={`Plate 0${index + 2}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Curated Exhibitions (Collections) */}
      {!loading && !error && collections.length > 0 && (
        <section className="border-t border-[#E3DDD2] bg-[#F2EEE6] py-14 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#706A60]">
                  Curatorial Exhibitions
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-normal text-[#161513] sm:text-4xl lg:text-[2.75rem]">
                  Collections
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/collections')}
                className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#161513] underline decoration-[#C7BFAE] underline-offset-8 hover:decoration-[#161513] self-start sm:self-auto"
              >
                <span>Explore Exhibitions</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-10 divide-y divide-[#DED8CC]">
              {(collections.some((c) => c.is_featured)
                ? collections.filter((c) => c.is_featured)
                : collections
              )
                .slice(0, 3)
                .map((collection, idx) => {
                  const count = artworks.filter((a) => a.collection_id === collection.id).length;
                  return (
                    <button
                      key={collection.id}
                      type="button"
                      onClick={() =>
                        onNavigate(`/collections/${encodeURIComponent(collection.slug || collection.id)}`)
                      }
                      className="group grid w-full grid-cols-1 gap-6 py-8 text-left lg:grid-cols-12 lg:items-center lg:gap-12 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161513]"
                    >
                      <div className="lg:col-span-5">
                        <ArtworkImage
                          src={collection.cover_image_url}
                          alt={collection.title}
                          aspectClass="aspect-[16/10]"
                          imgClassName="object-cover group-hover:scale-[1.015]"
                          isPlaceholder={collection.isPlaceholder}
                          placeholderNote="Sample placeholder exhibition image"
                        />
                      </div>
                      <div className="lg:col-span-7">
                        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#7C5C3E] tabular-nums">
                          Exhibition 0{idx + 1} · {count} {count === 1 ? 'work' : 'works'}
                        </p>
                        <h3 className="mt-2 font-editorial text-3xl font-normal text-[#161513] group-hover:text-[#7C5C3E] transition-colors sm:text-4xl">
                          {collection.title}
                        </h3>
                        {collection.description && (
                          <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#4C4842] sm:text-base">
                            {collection.description}
                          </p>
                        )}
                        <span className="mt-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#161513]">
                          <span>View Exhibition</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </section>
      )}

      {/* Enquiries & Studio Practice Invitation */}
      <section className="border-t border-[#E3DDD2] py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#706A60]">
                Collector &amp; Curatorial Correspondence
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-normal text-[#161513] sm:text-4xl text-balance">
                Private viewing, acquisitions, and site-specific commissions
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5D574F] sm:text-base">
                Collectors, museums, and architectural advisors may enquire directly with Kojo Appiah Oppong&apos;s studio regarding available works or commissioned projects.
              </p>
            </div>
            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <button
                type="button"
                onClick={() => onNavigate('/enquire')}
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-3 border border-[#161513] px-7 py-3 text-xs font-medium tracking-[0.16em] uppercase text-[#161513] transition-colors hover:bg-[#161513] hover:text-[#F9F7F2] whitespace-nowrap"
              >
                <span>Submit an Enquiry</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
