import { ArrowRight } from 'lucide-react';
import { ArtworkImage } from '../components/ArtworkImage';
import { PLACEHOLDER_BIOGRAPHY, PLACEHOLDER_STUDIO_IMAGE } from '../data/placeholders';

interface AboutPageProps {
  onNavigate: (path: string) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
      <header className="border-b border-[#E3DDD2] pb-8">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#706A60]">
          Artist Monograph
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-normal text-[#161513] sm:text-5xl lg:text-6xl">
          Kojo Appiah Oppong
        </h1>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 lg:items-start">
        <div className="lg:col-span-5">
          <ArtworkImage
            src={PLACEHOLDER_STUDIO_IMAGE}
            alt="Illustrative placeholder studio interior"
            aspectClass="aspect-[3/4]"
            isPlaceholder
            placeholderNote="Illustrative placeholder studio photograph — pending supplied artist photography"
            priority
          />
        </div>

        <div className="lg:col-span-7">
          <div className="border-b border-[#E3DDD2] pb-6">
            <p className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#7C5C3E]">
              {PLACEHOLDER_BIOGRAPHY.notice}
            </p>
            <h2 className="mt-3 font-editorial text-3xl font-normal text-[#161513]">
              Biography
            </h2>
          </div>

          <div className="mt-6 space-y-5 max-w-prose text-base leading-relaxed text-[#3A3732]">
            {PLACEHOLDER_BIOGRAPHY.paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          {/* Artistic Philosophy & Studio Practice */}
          <div className="mt-12 grid grid-cols-1 gap-8 border-t border-[#E3DDD2] pt-8 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#7C5C3E]">
                Placeholder Section
              </p>
              <h3 className="mt-1.5 font-editorial text-2xl font-normal text-[#161513]">
                Artistic Philosophy
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5D574F]">
                {PLACEHOLDER_BIOGRAPHY.philosophyPlaceholder}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#7C5C3E]">
                Placeholder Section
              </p>
              <h3 className="mt-1.5 font-editorial text-2xl font-normal text-[#161513]">
                Studio Practice
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5D574F]">
                {PLACEHOLDER_BIOGRAPHY.practicePlaceholder}
              </p>
            </div>
          </div>

          {/* Exhibitions & Collections Ledger */}
          <div className="mt-12 border-t border-[#E3DDD2] pt-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#7C5C3E]">
              Placeholder Section
            </p>
            <h3 className="mt-1.5 font-editorial text-2xl font-normal text-[#161513]">
              Selected Exhibitions &amp; Institutional Records
            </h3>
            <div className="mt-4 divide-y divide-[#E3DDD2] border-t border-[#E3DDD2] text-sm">
              <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:justify-between">
                <span className="text-[#706A60]">Solo Exhibitions</span>
                <span className="text-[#4C4842]">Awaiting verified exhibition chronology</span>
              </div>
              <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:justify-between">
                <span className="text-[#706A60]">Group Exhibitions</span>
                <span className="text-[#4C4842]">Awaiting verified exhibition chronology</span>
              </div>
              <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:justify-between">
                <span className="text-[#706A60]">Residencies &amp; Collections</span>
                <span className="text-[#4C4842]">Awaiting verified artist credentials</span>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-[#E3DDD2] pt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#4C4842]">
              For curatorial dossiers, press enquiries, or private studio visits:
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/enquire')}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#161513] px-6 py-3 text-xs font-medium tracking-[0.16em] uppercase text-[#F9F7F2] hover:bg-[#33302B] transition-colors whitespace-nowrap"
            >
              <span>Contact Studio</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
