import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { submitPublicEnquiry } from '../lib/galleryService';
import type { Artwork, EnquiryType } from '../types/gallery';

interface EnquirePageProps {
  artworks: Artwork[];
  preselectedArtworkId?: string | null;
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

export function EnquirePage({
  artworks,
  preselectedArtworkId,
  onNavigate,
}: EnquirePageProps) {
  const [enquiryType, setEnquiryType] = useState<EnquiryType>(
    preselectedArtworkId ? 'artwork' : 'artwork'
  );
  const [artworkId, setArtworkId] = useState<string>(preselectedArtworkId || '');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (preselectedArtworkId) {
      setEnquiryType('artwork');
      setArtworkId(preselectedArtworkId);
    }
  }, [preselectedArtworkId]);

  const selectedArtwork = artworks.find((a) => a.id === artworkId) || null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!message.trim()) {
      setError('Please enter your enquiry message.');
      return;
    }

    setSubmitting(true);
    const result = await submitPublicEnquiry({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      enquiry_type: enquiryType,
      artwork_id: enquiryType === 'artwork' && artworkId ? artworkId : null,
      artwork_title:
        enquiryType === 'artwork' && selectedArtwork ? selectedArtwork.title : null,
      message: message.trim(),
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || 'Unable to submit enquiry. Please try again.');
      return;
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
            Thank you, {name}. Your correspondence regarding{' '}
            {selectedArtwork ? `"${selectedArtwork.title}"` : 'THE LIVING GALLERY'} has been recorded for Kojo Appiah Oppong&apos;s studio.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setMessage('');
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

      <form onSubmit={handleSubmit} className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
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
                  onClick={() => setEnquiryType(item.value)}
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
                onChange={(e) => setArtworkId(e.target.value)}
                className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
              >
                <option value="">Select an artwork (optional)</option>
                {artworks.map((art) => (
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
