import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { submitPublicEnquiry } from '../lib/galleryService';
import type { Artwork, EnquiryType } from '../types/gallery';

interface EnquirePageProps {
  artworks: Artwork[];
  loading: boolean;
  publicConnected: boolean;
  preselectedArtworkId?: string | null;
  preselectedType?: EnquiryType | null;
  onNavigate: (path: string) => void;
}

const ENQUIRY_TYPES: { value: EnquiryType; label: string; description: string }[] = [
  {
    value: 'artwork',
    label: 'Artwork Enquiry',
    description: 'Availability, pricing, framing, or viewing requests for a specific work.',
  },
  {
    value: 'commission',
    label: 'Commission',
    description: 'Site-specific paintings, architectural reliefs, or bespoke collector works.',
  },
  {
    value: 'general',
    label: 'General Enquiry',
    description: 'Exhibitions, curatorial loans, press materials, or studio visits.',
  },
];

const COOLDOWN_MS = 15_000;
const COOLDOWN_STORAGE_KEY = 'tlg_last_enquiry_ts';

export function EnquirePage({
  artworks,
  loading,
  publicConnected,
  preselectedArtworkId,
  preselectedType,
  onNavigate,
}: EnquirePageProps) {
  const realArtworks = artworks.filter(
    (a) => !a.isPlaceholder && !a.id.startsWith('placeholder-')
  );
  const safeInitialArtworkId =
    preselectedArtworkId && !preselectedArtworkId.startsWith('placeholder-')
      ? preselectedArtworkId
      : '';

  const [enquiryType, setEnquiryType] = useState<EnquiryType>(
    preselectedType || (safeInitialArtworkId ? 'artwork' : realArtworks.length > 0 ? 'artwork' : 'general')
  );
  const [artworkId, setArtworkId] = useState<string>(safeInitialArtworkId);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const mountedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (preselectedType) {
      setEnquiryType(preselectedType);
    }
  }, [preselectedType]);

  useEffect(() => {
    if (!preselectedArtworkId || preselectedArtworkId.startsWith('placeholder-')) {
      setArtworkId('');
      return;
    }
    if (!loading) {
      const exists = realArtworks.some((a) => a.id === preselectedArtworkId);
      if (exists) {
        setEnquiryType('artwork');
        setArtworkId(preselectedArtworkId);
      } else {
        setArtworkId('');
      }
    } else {
      setArtworkId(preselectedArtworkId);
    }
  }, [preselectedArtworkId, loading, realArtworks.length]);

  const selectedArtwork = realArtworks.find((a) => a.id === artworkId) || null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (honeypot.trim() !== '') {
      // Silently ignore automated bot submissions filling the hidden field.
      setSubmitted(true);
      return;
    }

    if (Date.now() - mountedAtRef.current < 1500) {
      setError('Please review your enquiry details before submitting.');
      return;
    }

    try {
      const lastTs = Number(window.sessionStorage.getItem(COOLDOWN_STORAGE_KEY) || '0');
      const remaining = COOLDOWN_MS - (Date.now() - lastTs);
      if (lastTs > 0 && remaining > 0) {
        const secs = Math.ceil(remaining / 1000);
        setError(`Please wait ${secs} second${secs === 1 ? '' : 's'} before sending another enquiry.`);
        return;
      }
    } catch {
      // Ignore storage access restrictions
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setError('Please enter your full name (2–120 characters).');
      return;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmedEmail) || trimmedEmail.length > 254) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedPhone.length > 40) {
      setError('Telephone number must be 40 characters or fewer.');
      return;
    }
    if (trimmedMessage.length < 10 || trimmedMessage.length > 4000) {
      setError('Please enter an enquiry message (at least 10 characters).');
      return;
    }

    const validArtwork =
      enquiryType === 'artwork' && selectedArtwork && !selectedArtwork.isPlaceholder
        ? selectedArtwork
        : null;

    setSubmitting(true);
    const result = await submitPublicEnquiry({
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone || undefined,
      enquiry_type: enquiryType,
      artwork_id: validArtwork ? validArtwork.id : null,
      artwork_title: validArtwork ? validArtwork.title : null,
      message: trimmedMessage,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || 'Unable to submit enquiry. Please try again.');
      return;
    }

    try {
      window.sessionStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage access restrictions
    }

    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-8 sm:p-12 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#1F4E3D] stroke-[1.5]" aria-hidden="true" />
          <h1 className="mt-4 font-editorial text-3xl text-[#181715] sm:text-4xl">
            Enquiry Received
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5E5952]">
            Thank you, {name.trim()}. Your correspondence regarding{' '}
            {selectedArtwork ? `"${selectedArtwork.title}"` : 'THE LIVING GALLERY'} has been recorded for Kojo Appiah Oppong&apos;s studio.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setMessage('');
                setError(null);
              }}
              className="min-h-[44px] border border-[#181715] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#181715] hover:bg-[#181715] hover:text-[#F8F6F1] transition-colors"
            >
              Send Another Enquiry
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/gallery')}
              className="min-h-[44px] bg-[#181715] px-6 py-2.5 text-xs font-medium tracking-[0.14em] uppercase text-[#F8F6F1] hover:bg-[#33302B] transition-colors"
            >
              Return to Gallery
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
      <header className="border-b border-[#E3DDD2] pb-8">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#706A60]">
          Direct Correspondence
        </p>
        <h1 className="mt-2 font-editorial text-4xl font-normal text-[#161513] sm:text-5xl lg:text-6xl">
          Enquire
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5D574F] sm:text-base">
          Submit an enquiry regarding available works, commissioned projects, or exhibition and press requests.
        </p>
      </header>

      {!loading && !publicConnected && (
        <div className="mt-6 border border-[#E3DDD2] bg-[#F2EEE6] px-4 py-3 text-xs text-[#5D574F]">
          Studio correspondence storage requires a live Supabase connection (`VITE_SUPABASE_PUBLISHABLE_KEY`). Submissions will report an error until connected.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12" noValidate>
        <div className="lg:col-span-4 space-y-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#706A60]">
            Enquiry Type
          </p>
          <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Enquiry type">
            {ENQUIRY_TYPES.map((item) => {
              const active = enquiryType === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setEnquiryType(item.value);
                    setError(null);
                  }}
                  className={`min-h-[48px] border p-4 text-left transition-colors ${
                    active
                      ? 'border-[#161513] bg-[#FCFBF8]'
                      : 'border-[#E3DDD2] bg-transparent hover:border-[#B5AEA3]'
                  }`}
                >
                  <p className="text-sm font-medium text-[#161513]">{item.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5D574F]">{item.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6 bg-[#FCFBF8] border border-[#E3DDD2] p-5 sm:p-8">
          {/* Honeypot field for spam bots */}
          <div
            aria-hidden="true"
            className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden"
          >
            <label htmlFor="enquiry-company-website">Company Website</label>
            <input
              id="enquiry-company-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {enquiryType === 'artwork' && (
            <div>
              <label
                htmlFor="enquiry-artwork"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
              >
                Artwork of Interest
              </label>
              <select
                id="enquiry-artwork"
                value={artworkId}
                disabled={loading}
                onChange={(e) => setArtworkId(e.target.value)}
                className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none disabled:opacity-60"
              >
                <option value="">
                  {loading
                    ? 'Loading published artworks...'
                    : realArtworks.length === 0
                      ? 'No published artworks available yet (general artwork enquiry)'
                      : 'Select an artwork (optional)'}
                </option>
                {realArtworks.map((art) => (
                  <option key={art.id} value={art.id}>
                    {art.title} {art.year ? `(${art.year})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="enquiry-name"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
              >
                Full Name *
              </label>
              <input
                id="enquiry-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#8E877C] focus:border-[#181715] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="enquiry-email"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
              >
                Email Address *
              </label>
              <input
                id="enquiry-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#8E877C] focus:border-[#181715] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="enquiry-phone"
              className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
            >
              Telephone (Optional)
            </label>
            <input
              id="enquiry-phone"
              type="tel"
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+233 / +44 / +1..."
              className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] placeholder:text-[#8E877C] focus:border-[#181715] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="enquiry-message"
              className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
            >
              Message *
            </label>
            <textarea
              id="enquiry-message"
              rows={5}
              required
              maxLength={4000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                enquiryType === 'commission'
                  ? 'Describe spatial context, approximate dimensions, and desired timeline...'
                  : 'Share your question, viewing preference, or shipping location...'
              }
              className="mt-2 w-full border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-3 text-sm leading-relaxed text-[#181715] placeholder:text-[#8E877C] focus:border-[#181715] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="border border-[#D9B6AF] bg-[#FDF5F3] px-4 py-3 text-xs text-[#733A2D]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full bg-[#181715] px-6 py-3.5 text-xs font-medium tracking-[0.14em] uppercase text-[#F8F6F1] transition-colors hover:bg-[#33302B] disabled:opacity-50"
          >
            {submitting ? 'Sending Enquiry...' : 'Submit Enquiry'}
          </button>
        </div>
      </form>
    </div>
  );
}
