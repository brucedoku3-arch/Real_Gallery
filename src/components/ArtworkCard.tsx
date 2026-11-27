import { ArtworkImage } from './ArtworkImage';
import { AvailabilityText } from './AvailabilityText';
import type { Artwork } from '../types/gallery';

interface ArtworkCardProps {
  artwork: Artwork;
  onSelect: (artwork: Artwork) => void;
  aspectClass?: string;
  showExcerpt?: boolean;
  plateNumber?: string;
}

export function ArtworkCard({
  artwork,
  onSelect,
  aspectClass = 'aspect-[4/5]',
  showExcerpt = false,
  plateNumber,
}: ArtworkCardProps) {
  const metaParts = [
    artwork.medium,
    artwork.year ? String(artwork.year) : null,
    artwork.dimensions,
  ].filter(Boolean);

  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={() => onSelect(artwork)}
        className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161513] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F9F7F2]"
      >
        <ArtworkImage
          src={artwork.image_url}
          alt={artwork.title}
          aspectClass={aspectClass}
          imgClassName="object-cover group-hover:scale-[1.015]"
          isPlaceholder={artwork.isPlaceholder}
          placeholderNote={
            artwork.placeholderLabel ||
            'Illustrative placeholder — not a verified work by Kojo Appiah Oppong'
          }
        />

        <div className="mt-4 border-b border-[#E3DDD2] pb-3.5">
          {(plateNumber || artwork.collection_title) && (
            <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#706A60] truncate">
              {[plateNumber, artwork.collection_title].filter(Boolean).join(' · ')}
            </p>
          )}
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-editorial text-2xl sm:text-[1.65rem] font-normal leading-snug text-[#161513] transition-colors group-hover:text-[#7C5C3E] truncate">
              {artwork.title}
            </h3>
            <AvailabilityText availability={artwork.availability} className="shrink-0" />
          </div>
        </div>

        {metaParts.length > 0 && (
          <p className="mt-2.5 text-xs leading-relaxed text-[#5D574F] tabular-nums">
            {metaParts.join(' · ')}
          </p>
        )}

        {showExcerpt && artwork.description && (
          <p className="mt-2.5 max-w-prose text-sm leading-relaxed text-[#4C4842] line-clamp-2">
            {artwork.description}
          </p>
        )}
      </button>
    </article>
  );
}
