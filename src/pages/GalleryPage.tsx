import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ArtworkCard } from '../components/ArtworkCard';
import type { Artwork, AvailabilityStatus, Collection } from '../types/gallery';

interface GalleryPageProps {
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

const AVAILABILITY_FILTERS: { value: 'all' | AvailabilityStatus; label: string }[] = [
  { value: 'all', label: 'All Works' },
  { value: 'available', label: 'Available' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'sold', label: 'Sold' },
  { value: 'not_for_sale', label: 'Not for sale' },
];

function getExhibitionSlotLayout(index: number): { spanClass: string; aspectClass: string } {
  const pos = index % 5;
  if (pos === 0) {
    return { spanClass: 'lg:col-span-7', aspectClass: 'aspect-[4/3]' };
  }
  if (pos === 1) {
    return { spanClass: 'lg:col-span-5', aspectClass: 'aspect-[4/5]' };
  }
  if (pos === 2) {
    return { spanClass: 'lg:col-span-4', aspectClass: 'aspect-[4/5]' };
  }
  if (pos === 3) {
    return { spanClass: 'lg:col-span-4', aspectClass: 'aspect-square' };
  }
  return { spanClass: 'lg:col-span-4', aspectClass: 'aspect-[4/5]' };
}

export function GalleryPage({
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
}: GalleryPageProps) {
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [selectedAvailability, setSelectedAvailability] = useState<'all' | AvailabilityStatus>('all');

  const filteredArtworks = useMemo(() => {
    return artworks.filter((artwork) => {
      if (selectedCollectionId !== 'all' && artwork.collection_id !== selectedCollectionId) {
        return false;
      }
      if (selectedAvailability !== 'all' && artwork.availability !== selectedAvailability) {
        return false;
      }
      return true;
    });
  }, [artworks, selectedCollectionId, selectedAvailability]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
      <header className="border-b border-[#E3DDD2] pb-8">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#706A60]">
          Catalogue Raisonné · Kojo Appiah Oppong
        </p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
          <h1 className="font-editorial text-4xl font-normal text-[#161513] sm:text-5xl lg:text-6xl">
            Gallery
          </h1>
          <p className="text-xs text-[#706A60] tabular-nums">
            {loading
              ? 'Loading catalogue...'
              : `${filteredArtworks.length} ${filteredArtworks.length === 1 ? 'work' : 'works'} presented`}
          </p>
        </div>
        {usingPlaceholders && !error && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#5D574F]">
              {publicConnected
                ? 'Sample exhibition layout shown below; no works have been published to the live database yet.'
                : 'Sample placeholder plates are displayed below (database not connected) and are not verified works by Kojo Appiah Oppong.'}
            </p>
            {isDatabaseEmpty && (
              <button
                type="button"
                onClick={onToggleSamplePreview}
                className="text-xs font-medium underline underline-offset-4 text-[#161513] hover:text-[#7C5C3E]"
              >
                Hide Sample Preview
              </button>
            )}
          </div>
        )}
      </header>

      {/* Filters */}
      {!error && (
        <div className="mt-6 flex flex-col gap-4 border-b border-[#E3DDD2] pb-6 lg:flex-row lg:items-center lg:justify-between">
          {collections.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by collection">
              <button
                type="button"
                onClick={() => setSelectedCollectionId('all')}
                className={`min-h-[44px] px-4 py-2 text-xs font-medium tracking-wide transition-colors whitespace-nowrap ${
                  selectedCollectionId === 'all'
                    ? 'bg-[#161513] text-[#F9F7F2]'
                    : 'border border-[#DDD6C8] bg-transparent text-[#4C4842] hover:border-[#161513] hover:text-[#161513]'
                }`}
              >
                All Collections
              </button>
              {collections.map((collection) => (
                <button
                  key={collection.id}
                  type="button"
                  onClick={() => setSelectedCollectionId(collection.id)}
                  className={`min-h-[44px] px-4 py-2 text-xs font-medium tracking-wide transition-colors whitespace-nowrap ${
                    selectedCollectionId === collection.id
                      ? 'bg-[#161513] text-[#F9F7F2]'
                      : 'border border-[#DDD6C8] bg-transparent text-[#4C4842] hover:border-[#161513] hover:text-[#161513]'
                  }`}
                >
                  {collection.title}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by availability">
            {AVAILABILITY_FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setSelectedAvailability(item.value)}
                className={`min-h-[44px] px-3.5 py-2 text-xs font-medium tracking-wide transition-colors whitespace-nowrap ${
                  selectedAvailability === item.value
                    ? 'border-b-2 border-[#7C5C3E] text-[#161513]'
                    : 'text-[#706A60] hover:text-[#161513]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Exhibition Wall */}
      {loading ? (
        <div className="mt-12 grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-7 animate-pulse">
            <div className="aspect-[4/3] bg-[#EAE5DA]" />
            <div className="mt-4 h-6 w-2/3 bg-[#EAE5DA]" />
          </div>
          <div className="lg:col-span-5 animate-pulse">
            <div className="aspect-[4/5] bg-[#EAE5DA]" />
            <div className="mt-4 h-6 w-2/3 bg-[#EAE5DA]" />
          </div>
        </div>
      ) : error ? (
        <div className="mt-12 border border-[#D9B6AF] bg-[#FDF5F3] p-10 text-center">
          <p className="font-editorial text-2xl text-[#161513]">Unable to load published artworks</p>
          <p className="mt-2 text-sm text-[#5D574F]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 border border-[#161513] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#161513] hover:bg-[#161513] hover:text-[#F9F7F2] transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : artworks.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-editorial text-3xl text-[#161513]">
            Catalogue Pending Publication
          </p>
          <p className="mt-3 mx-auto max-w-lg text-sm leading-relaxed text-[#5D574F]">
            The live database is connected, and no artworks are published yet. Approved works will appear here once published from the studio dashboard.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            {isDatabaseEmpty && (
              <button
                type="button"
                onClick={onToggleSamplePreview}
                className="min-h-[44px] border border-[#161513] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#161513] hover:bg-[#161513] hover:text-[#F9F7F2] transition-colors"
              >
                Preview Sample Layout
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/enquire?type=general')}
              className="min-h-[44px] bg-[#161513] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#F9F7F2] hover:bg-[#33302B] transition-colors"
            >
              Contact Studio
            </button>
          </div>
        </div>
      ) : filteredArtworks.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-editorial text-2xl text-[#161513]">
            No artworks match the selected filters.
          </p>
          <p className="mt-2 text-sm text-[#5D574F]">
            Clear the active collection or availability filter to view all published works.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCollectionId('all');
              setSelectedAvailability('all');
            }}
            className="mt-6 min-h-[44px] border border-[#161513] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#161513] hover:bg-[#161513] hover:text-[#F9F7F2] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-16">
          {filteredArtworks.map((artwork, idx) => {
            const slot = getExhibitionSlotLayout(idx);
            const plateNum = `Plate ${String(idx + 1).padStart(2, '0')}`;
            return (
              <div key={artwork.id} className={slot.spanClass}>
                <ArtworkCard
                  artwork={artwork}
                  onSelect={onSelectArtwork}
                  aspectClass={slot.aspectClass}
                  plateNumber={plateNum}
                  showExcerpt={idx % 5 === 0}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
