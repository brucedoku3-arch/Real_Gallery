import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { isSafeMediaUrl } from '../lib/supabase';

interface ArtworkImageProps {
  src: string | null | undefined;
  alt: string;
  aspectClass?: string;
  className?: string;
  imgClassName?: string;
  isPlaceholder?: boolean;
  placeholderNote?: string;
  priority?: boolean;
  showCaptionBelow?: boolean;
}

export function ArtworkImage({
  src,
  alt,
  aspectClass = 'aspect-[4/5]',
  className = '',
  imgClassName = 'object-cover',
  isPlaceholder = false,
  placeholderNote = 'Illustrative placeholder — not a verified artwork by Kojo Appiah Oppong',
  priority = false,
  showCaptionBelow = true,
}: ArtworkImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const validSrc = isSafeMediaUrl(src) ? src!.trim() : null;
  const showFallback = !validSrc || hasError;

  return (
    <div className={className}>
      <div className={`relative overflow-hidden bg-[#EFEBE2] ${aspectClass}`}>
        {showFallback ? (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-[#706A60]">
            <ImageOff className="mb-3 h-5 w-5 stroke-[1.25] opacity-65" aria-hidden="true" />
            <p className="font-editorial text-lg text-[#161513]">{alt}</p>
            <p className="mt-1 text-xs tracking-wide text-[#706A60]">
              {isPlaceholder ? placeholderNote : 'Artwork image pending upload'}
            </p>
          </div>
        ) : (
          <img
            src={validSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            onError={() => setHasError(true)}
            className={`h-full w-full transition-transform duration-500 ease-out ${imgClassName}`}
          />
        )}
      </div>

      {isPlaceholder && showCaptionBelow && !showFallback && (
        <p className="mt-2 text-[11px] italic tracking-wide text-[#706A60]">
          {placeholderNote}
        </p>
      )}
    </div>
  );
}
