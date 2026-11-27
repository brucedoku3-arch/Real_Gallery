import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Check,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { ArtworkImage } from '../components/ArtworkImage';
import { AvailabilityText } from '../components/AvailabilityText';
import {
  deleteArtworkAdmin,
  deleteCollectionAdmin,
  fetchAdminWorkspaceData,
  saveArtworkAdmin,
  saveCollectionAdmin,
  toggleArtworkPublishedAdmin,
  updateArtworkAvailabilityAdmin,
  uploadArtworkImageAdmin,
} from '../lib/galleryService';
import { getSupabaseClient, isAdminUser, isSupabaseConfigured } from '../lib/supabase';
import type {
  Artwork,
  ArtworkSaveInput,
  AvailabilityStatus,
  Collection,
  CollectionSaveInput,
  Enquiry,
} from '../types/gallery';

interface ArtistDashboardPageProps {
  onDataMutated: () => Promise<void>;
}

type AdminTab = 'artworks' | 'collections' | 'enquiries';

const AVAILABILITY_OPTIONS: { value: AvailabilityStatus; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'sold', label: 'Sold' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'not_for_sale', label: 'Not for sale' },
];

const EMPTY_ARTWORK_FORM: ArtworkSaveInput = {
  title: '',
  collection_id: null,
  image_url: null,
  additional_images: [],
  medium: '',
  dimensions: '',
  year: '',
  price: '',
  currency: '',
  description: '',
  artist_note: '',
  availability: 'available',
  is_published: false,
  featured: false,
};

const EMPTY_COLLECTION_FORM: CollectionSaveInput = {
  title: '',
  description: '',
  cover_image_url: null,
  is_featured: false,
  sort_order: null,
};

export function ArtistDashboardPage({ onDataMutated }: ArtistDashboardPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('artworks');
  const [loadingData, setLoadingData] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);

  // Artwork Editor State
  const [artworkEditorOpen, setArtworkEditorOpen] = useState(false);
  const [artworkForm, setArtworkForm] = useState<ArtworkSaveInput>(EMPTY_ARTWORK_FORM);
  const [uploadingArtworkImg, setUploadingArtworkImg] = useState(false);
  const [savingArtwork, setSavingArtwork] = useState(false);
  const [confirmDeleteArtworkId, setConfirmDeleteArtworkId] = useState<string | null>(null);

  // Collection Editor State
  const [collectionEditorOpen, setCollectionEditorOpen] = useState(false);
  const [collectionForm, setCollectionForm] = useState<CollectionSaveInput>(EMPTY_COLLECTION_FORM);
  const [uploadingCollectionImg, setUploadingCollectionImg] = useState(false);
  const [savingCollection, setSavingCollection] = useState(false);
  const [confirmDeleteCollectionId, setConfirmDeleteCollectionId] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoadingData(true);
    setWorkspaceError(null);
    try {
      const data = await fetchAdminWorkspaceData();
      setArtworks(data.artworks);
      setCollections(data.collections);
      setEnquiries(data.enquiries);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    client.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      if (data.user && isAdminUser(data.user)) {
        setUser(data.user);
        loadWorkspace();
      } else {
        setUser(null);
      }
      setAuthChecking(false);
    });

    const { data: subscription } = client.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      if (nextUser && isAdminUser(nextUser)) {
        setUser(nextUser);
      } else {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadWorkspace]);

  const showToast = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback((curr) => (curr === msg ? null : curr)), 4000);
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const client = getSupabaseClient();
    if (!client) {
      setAuthError('Supabase client is not configured.');
      return;
    }

    setSigningIn(true);
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSigningIn(false);

    if (error) {
      setAuthError(error.message);
      return;
    }

    if (!isAdminUser(data.user)) {
      await client.auth.signOut();
      setUser(null);
      setAuthError('Access denied: this account does not have artist admin permissions.');
      return;
    }

    setUser(data.user);
    setPassword('');
    await loadWorkspace();
  };

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
    setArtworks([]);
    setCollections([]);
    setEnquiries([]);
  };

  // Artwork Handlers
  const openNewArtwork = () => {
    setArtworkForm(EMPTY_ARTWORK_FORM);
    setArtworkEditorOpen(true);
  };

  const openEditArtwork = (art: Artwork) => {
    setArtworkForm({
      id: art.id,
      title: art.title,
      slug: art.slug,
      collection_id: art.collection_id,
      image_url: art.image_url,
      additional_images: art.additional_images,
      medium: art.medium || '',
      dimensions: art.dimensions || '',
      year: art.year ? String(art.year) : '',
      price: art.price !== null && art.price !== undefined ? String(art.price) : '',
      currency: art.currency || '',
      description: art.description || '',
      artist_note: art.artist_note || '',
      availability: art.availability,
      is_published: art.is_published,
      featured: art.featured,
    });
    setArtworkEditorOpen(true);
  };

  const handleArtworkImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWorkspaceError(null);
    setUploadingArtworkImg(true);
    try {
      const publicUrl = await uploadArtworkImageAdmin(file);
      setArtworkForm((prev) => ({ ...prev, image_url: publicUrl }));
      showToast('Artwork image uploaded.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingArtworkImg(false);
      e.target.value = '';
    }
  };

  const handleSaveArtwork = async (e: FormEvent) => {
    e.preventDefault();
    if (!artworkForm.title.trim()) {
      setWorkspaceError('Artwork title is required.');
      return;
    }
    setSavingArtwork(true);
    setWorkspaceError(null);
    try {
      await saveArtworkAdmin(artworkForm);
      setArtworkEditorOpen(false);
      await loadWorkspace();
      await onDataMutated();
      showToast(artworkForm.id ? 'Artwork updated.' : 'Artwork added.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to save artwork.');
    } finally {
      setSavingArtwork(false);
    }
  };

  const handleQuickAvailability = async (id: string, nextStatus: AvailabilityStatus) => {
    setWorkspaceError(null);
    try {
      await updateArtworkAvailabilityAdmin(id, nextStatus);
      setArtworks((prev) =>
        prev.map((a) => (a.id === id ? { ...a, availability: nextStatus } : a))
      );
      await onDataMutated();
      showToast('Availability updated.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to update availability.');
    }
  };

  const handleQuickPublish = async (id: string, nextPublished: boolean) => {
    setWorkspaceError(null);
    try {
      await toggleArtworkPublishedAdmin(id, nextPublished);
      setArtworks((prev) =>
        prev.map((a) => (a.id === id ? { ...a, is_published: nextPublished } : a))
      );
      await onDataMutated();
      showToast(nextPublished ? 'Artwork published.' : 'Artwork moved to draft.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to update publish state.');
    }
  };

  const handleDeleteArtwork = async (id: string) => {
    setWorkspaceError(null);
    try {
      await deleteArtworkAdmin(id);
      setConfirmDeleteArtworkId(null);
      await loadWorkspace();
      await onDataMutated();
      showToast('Artwork deleted.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to delete artwork.');
    }
  };

  // Collection Handlers
  const openNewCollection = () => {
    setCollectionForm(EMPTY_COLLECTION_FORM);
    setCollectionEditorOpen(true);
  };

  const openEditCollection = (col: Collection) => {
    setCollectionForm({
      id: col.id,
      title: col.title,
      slug: col.slug,
      description: col.description || '',
      cover_image_url: col.cover_image_url,
      is_featured: col.is_featured,
      sort_order: col.sort_order,
    });
    setCollectionEditorOpen(true);
  };

  const handleCollectionImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWorkspaceError(null);
    setUploadingCollectionImg(true);
    try {
      const publicUrl = await uploadArtworkImageAdmin(file);
      setCollectionForm((prev) => ({ ...prev, cover_image_url: publicUrl }));
      showToast('Collection cover uploaded.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingCollectionImg(false);
      e.target.value = '';
    }
  };

  const handleSaveCollection = async (e: FormEvent) => {
    e.preventDefault();
    if (!collectionForm.title.trim()) {
      setWorkspaceError('Collection title is required.');
      return;
    }
    setSavingCollection(true);
    setWorkspaceError(null);
    try {
      await saveCollectionAdmin(collectionForm);
      setCollectionEditorOpen(false);
      await loadWorkspace();
      await onDataMutated();
      showToast(collectionForm.id ? 'Collection updated.' : 'Collection created.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to save collection.');
    } finally {
      setSavingCollection(false);
    }
  };

  const handleDeleteCollection = async (id: string) => {
    setWorkspaceError(null);
    try {
      await deleteCollectionAdmin(id);
      setConfirmDeleteCollectionId(null);
      await loadWorkspace();
      await onDataMutated();
      showToast('Collection deleted.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to delete collection.');
    }
  };

  if (authChecking) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-sm text-[#5E5952]">Verifying artist session...</p>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-8">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#6F6A62]">
            Artist Dashboard
          </p>
          <h1 className="mt-2 font-editorial text-3xl text-[#181715]">
            Supabase Connection Required
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5E5952]">
            Add <code className="bg-[#F1EDE4] px-1.5 py-0.5 text-xs">VITE_SUPABASE_URL</code> and{' '}
            <code className="bg-[#F1EDE4] px-1.5 py-0.5 text-xs">VITE_SUPABASE_PUBLISHABLE_KEY</code>{' '}
            in your environment Secrets panel and reload to enable artist sign-in, storage uploads, and live database management.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-20">
        <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-6 sm:p-10">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#6F6A62]">
            Studio Administration
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-normal text-[#181715]">
            Artist Sign In
          </h1>
          <p className="mt-2 text-sm text-[#5E5952]">
            Restricted to authorized studio administrators for Kojo Appiah Oppong.
          </p>

          <form onSubmit={handleSignIn} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="artist-email"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
              >
                Email Address
              </label>
              <input
                id="artist-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="artist-password"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
              >
                Password
              </label>
              <input
                id="artist-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
              />
            </div>

            {authError && (
              <p role="alert" className="border border-[#D9B6AF] bg-[#FDF5F3] px-3.5 py-2.5 text-xs text-[#733A2D]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="min-h-[48px] w-full bg-[#181715] px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#F8F6F1] hover:bg-[#33302B] transition-colors disabled:opacity-50"
            >
              {signingIn ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {/* Dashboard Header */}
      <header className="flex flex-col gap-4 border-b border-[#E4DFD5] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#6F6A62]">
            Artist Dashboard
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-normal text-[#181715] sm:text-4xl">
            Studio Archive Management
          </h1>
          <p className="mt-1 text-xs text-[#6F6A62]">Signed in as {user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadWorkspace}
            disabled={loadingData}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#D8D1C4] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#181715] hover:border-[#181715] transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#D8D1C4] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#5E5952] hover:border-[#181715] hover:text-[#181715] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DFD5] pb-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Dashboard sections">
          {(
            [
              { id: 'artworks', label: `Artworks (${artworks.length})` },
              { id: 'collections', label: `Collections (${collections.length})` },
              { id: 'enquiries', label: `Enquiries (${enquiries.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 py-2 text-xs font-medium tracking-wide transition-colors tabular-nums whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#181715] text-[#F8F6F1]'
                  : 'border border-[#D8D1C4] bg-[#FFFFFF] text-[#4B4741] hover:border-[#181715]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'artworks' && (
          <button
            type="button"
            onClick={openNewArtwork}
            className="inline-flex min-h-[44px] items-center gap-2 bg-[#7A5C3E] px-5 py-2 text-xs font-medium tracking-[0.12em] uppercase text-[#F8F6F1] hover:bg-[#61472E] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Artwork</span>
          </button>
        )}

        {activeTab === 'collections' && (
          <button
            type="button"
            onClick={openNewCollection}
            className="inline-flex min-h-[44px] items-center gap-2 bg-[#7A5C3E] px-5 py-2 text-xs font-medium tracking-[0.12em] uppercase text-[#F8F6F1] hover:bg-[#61472E] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Collection</span>
          </button>
        )}
      </div>

      {/* Feedback / Error Banners */}
      {actionFeedback && (
        <div className="mt-4 flex items-center gap-2 border border-[#BBD0C4] bg-[#EFF6F2] px-4 py-3 text-xs text-[#1F4E3D]">
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {workspaceError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-4 border border-[#D9B6AF] bg-[#FDF5F3] px-4 py-3 text-xs text-[#733A2D]"
        >
          <span>{workspaceError}</span>
          <button
            type="button"
            onClick={() => setWorkspaceError(null)}
            aria-label="Dismiss error"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ARTWORKS TAB */}
      {activeTab === 'artworks' && (
        <section className="mt-6">
          {artworks.length === 0 ? (
            <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-12 text-center">
              <p className="font-editorial text-2xl text-[#181715]">No artworks in archive yet</p>
              <p className="mt-2 text-sm text-[#5E5952]">
                Add your first work, upload its image to the artworks bucket, and publish when ready.
              </p>
              <button
                type="button"
                onClick={openNewArtwork}
                className="mt-6 min-h-[44px] bg-[#181715] px-6 py-2.5 text-xs font-medium tracking-[0.12em] uppercase text-[#F8F6F1]"
              >
                Add First Artwork
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E4DFD5] border border-[#E4DFD5] bg-[#FFFFFF]">
              {artworks.map((artwork) => (
                <div
                  key={artwork.id}
                  className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-20 shrink-0">
                      <ArtworkImage
                        src={artwork.image_url}
                        alt={artwork.title}
                        aspectClass="aspect-square"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h2 className="font-editorial text-2xl text-[#181715] truncate">
                          {artwork.title}
                        </h2>
                        <span className="text-xs text-[#6F6A62]">
                          {artwork.is_published ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5E5952] tabular-nums">
                        {[
                          artwork.collection_title,
                          artwork.medium,
                          artwork.dimensions,
                          artwork.year,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'No catalog metadata'}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs text-[#6F6A62]">Status:</span>
                        <AvailabilityText availability={artwork.availability} />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <label className="sr-only" htmlFor={`avail-${artwork.id}`}>
                      Availability for {artwork.title}
                    </label>
                    <select
                      id={`avail-${artwork.id}`}
                      value={artwork.availability}
                      onChange={(e) =>
                        handleQuickAvailability(artwork.id, e.target.value as AvailabilityStatus)
                      }
                      className="min-h-[44px] border border-[#D8D1C4] bg-[#F8F6F1] px-3 py-2 text-xs font-medium text-[#181715] focus:border-[#181715] focus:outline-none"
                    >
                      {AVAILABILITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleQuickPublish(artwork.id, !artwork.is_published)}
                      className={`min-h-[44px] border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        artwork.is_published
                          ? 'border-[#1F4E3D] text-[#1F4E3D] hover:bg-[#1F4E3D] hover:text-[#F8F6F1]'
                          : 'border-[#D8D1C4] text-[#4B4741] hover:border-[#181715]'
                      }`}
                    >
                      {artwork.is_published ? 'Unpublish' : 'Publish'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditArtwork(artwork)}
                      aria-label={`Edit ${artwork.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D8D1C4] text-[#181715] hover:border-[#181715]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {confirmDeleteArtworkId === artwork.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteArtwork(artwork.id)}
                          className="min-h-[44px] bg-[#733A2D] px-3 text-xs font-medium text-[#F8F6F1]"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteArtworkId(null)}
                          className="min-h-[44px] border border-[#D8D1C4] px-3 text-xs text-[#5E5952]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteArtworkId(artwork.id)}
                        aria-label={`Delete ${artwork.title}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D8D1C4] text-[#733A2D] hover:border-[#733A2D]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* COLLECTIONS TAB */}
      {activeTab === 'collections' && (
        <section className="mt-6">
          {collections.length === 0 ? (
            <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-12 text-center">
              <p className="font-editorial text-2xl text-[#181715]">No collections yet</p>
              <p className="mt-2 text-sm text-[#5E5952]">
                Group related works into curated collections or exhibition series.
              </p>
              <button
                type="button"
                onClick={openNewCollection}
                className="mt-6 min-h-[44px] bg-[#181715] px-6 py-2.5 text-xs font-medium tracking-[0.12em] uppercase text-[#F8F6F1]"
              >
                Create Collection
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E4DFD5] border border-[#E4DFD5] bg-[#FFFFFF]">
              {collections.map((col) => {
                const count = artworks.filter((a) => a.collection_id === col.id).length;
                return (
                  <div
                    key={col.id}
                    className="flex flex-col gap-4 p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-24 shrink-0">
                        <ArtworkImage
                          src={col.cover_image_url}
                          alt={col.title}
                          aspectClass="aspect-[16/10]"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-3">
                          <h2 className="font-editorial text-2xl text-[#181715]">{col.title}</h2>
                          <span className="text-xs text-[#6F6A62] tabular-nums">
                            {count} {count === 1 ? 'work' : 'works'}
                            {col.sort_order !== null ? ` · Order ${col.sort_order}` : ''}
                            {col.is_featured ? ' · Featured' : ''}
                          </span>
                        </div>
                        {col.description && (
                          <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#5E5952] line-clamp-2">
                            {col.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditCollection(col)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#D8D1C4] px-3.5 text-xs font-medium text-[#181715] hover:border-[#181715]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteCollectionId === col.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteCollection(col.id)}
                            className="min-h-[44px] bg-[#733A2D] px-3 text-xs font-medium text-[#F8F6F1]"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCollectionId(null)}
                            className="min-h-[44px] border border-[#D8D1C4] px-3 text-xs text-[#5E5952]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCollectionId(col.id)}
                          aria-label={`Delete ${col.title}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D8D1C4] text-[#733A2D] hover:border-[#733A2D]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ENQUIRIES TAB */}
      {activeTab === 'enquiries' && (
        <section className="mt-6">
          {enquiries.length === 0 ? (
            <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-12 text-center">
              <p className="font-editorial text-2xl text-[#181715]">No enquiries received yet</p>
              <p className="mt-2 text-sm text-[#5E5952]">
                Collector and commission enquiries submitted through the public site will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E4DFD5] border border-[#E4DFD5] bg-[#FFFFFF]">
              {enquiries.map((enq) => {
                const linkedArt = enq.artwork_id
                  ? artworks.find((a) => a.id === enq.artwork_id)
                  : null;
                const safeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enq.email) ? enq.email : '';

                return (
                  <div key={enq.id} className="p-5 sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#7A5C3E]">
                          {enq.enquiry_type} enquiry
                          {enq.created_at
                            ? ` · ${new Date(enq.created_at).toLocaleDateString()}`
                            : ''}
                        </p>
                        <h2 className="mt-1 font-editorial text-2xl text-[#181715]">
                          {enq.name || 'Unnamed Sender'}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#5E5952]">
                          {[enq.email, enq.phone].filter(Boolean).join(' · ')}
                        </p>
                        {(linkedArt || enq.artwork_title) && (
                          <p className="mt-2 text-xs font-medium text-[#181715]">
                            Regarding: {linkedArt?.title || enq.artwork_title}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {safeEmail && (
                          <a
                            href={`mailto:${safeEmail}`}
                            className="inline-flex min-h-[44px] items-center border border-[#181715] px-4 py-2 text-xs font-medium text-[#181715] hover:bg-[#181715] hover:text-[#F8F6F1] transition-colors"
                          >
                            Reply by Email
                          </a>
                        )}
                      </div>
                    </div>

                    <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#3A3732] whitespace-pre-line">
                      {enq.message}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ARTWORK EDITOR MODAL */}
      {artworkEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={artworkForm.id ? 'Edit Artwork' : 'Add Artwork'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-6"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-[#F8F6F1] border border-[#D8D1C4] p-5 sm:p-8">
            <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-4">
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#181715]">
                {artworkForm.id ? 'Edit Artwork' : 'Add New Artwork'}
              </h2>
              <button
                type="button"
                onClick={() => setArtworkEditorOpen(false)}
                aria-label="Close artwork editor"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[#5E5952] hover:text-[#181715]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveArtwork} className="mt-6 space-y-5">
              {/* Image Upload */}
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]">
                  Artwork Image (artworks bucket)
                </p>
                <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="w-28 shrink-0">
                    <ArtworkImage
                      src={artworkForm.image_url}
                      alt={artworkForm.title || 'Preview'}
                      aspectClass="aspect-square"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#181715] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#181715] hover:bg-[#181715] hover:text-[#F8F6F1] transition-colors">
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      <span>{uploadingArtworkImg ? 'Uploading...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={uploadingArtworkImg}
                        onChange={handleArtworkImageUpload}
                        className="sr-only"
                      />
                    </label>
                    <p className="text-xs text-[#6F6A62]">
                      JPG, PNG, WebP, or AVIF up to 15 MB.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="art-title"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Title *
                  </label>
                  <input
                    id="art-title"
                    type="text"
                    required
                    value={artworkForm.title}
                    onChange={(e) => setArtworkForm({ ...artworkForm, title: e.target.value })}
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="art-collection"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Collection
                  </label>
                  <select
                    id="art-collection"
                    value={artworkForm.collection_id || ''}
                    onChange={(e) =>
                      setArtworkForm({
                        ...artworkForm,
                        collection_id: e.target.value || null,
                      })
                    }
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  >
                    <option value="">Unassigned</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="art-medium"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Medium
                  </label>
                  <input
                    id="art-medium"
                    type="text"
                    value={artworkForm.medium}
                    onChange={(e) => setArtworkForm({ ...artworkForm, medium: e.target.value })}
                    placeholder="Oil on linen"
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="art-dimensions"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Dimensions
                  </label>
                  <input
                    id="art-dimensions"
                    type="text"
                    value={artworkForm.dimensions}
                    onChange={(e) =>
                      setArtworkForm({ ...artworkForm, dimensions: e.target.value })
                    }
                    placeholder="120 x 90 cm"
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="art-year"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Year
                  </label>
                  <input
                    id="art-year"
                    type="text"
                    value={artworkForm.year}
                    onChange={(e) => setArtworkForm({ ...artworkForm, year: e.target.value })}
                    placeholder="2026"
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="art-availability"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Availability
                  </label>
                  <select
                    id="art-availability"
                    value={artworkForm.availability}
                    onChange={(e) =>
                      setArtworkForm({
                        ...artworkForm,
                        availability: e.target.value as AvailabilityStatus,
                      })
                    }
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  >
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="art-price"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Price (Optional)
                  </label>
                  <input
                    id="art-price"
                    type="text"
                    value={artworkForm.price}
                    onChange={(e) => setArtworkForm({ ...artworkForm, price: e.target.value })}
                    placeholder="Leave blank if price on enquiry"
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="art-desc"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Curatorial Description
                </label>
                <textarea
                  id="art-desc"
                  rows={3}
                  value={artworkForm.description}
                  onChange={(e) =>
                    setArtworkForm({ ...artworkForm, description: e.target.value })
                  }
                  className="mt-1.5 w-full border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#181715]"
                />
              </div>

              <div>
                <label
                  htmlFor="art-artist-note"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Artist Note
                </label>
                <textarea
                  id="art-artist-note"
                  rows={3}
                  value={artworkForm.artist_note}
                  onChange={(e) =>
                    setArtworkForm({ ...artworkForm, artist_note: e.target.value })
                  }
                  placeholder="Optional reflections or studio notes from Kojo Appiah Oppong..."
                  className="mt-1.5 w-full border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#181715]"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[#181715]">
                  <input
                    type="checkbox"
                    checked={artworkForm.is_published}
                    onChange={(e) =>
                      setArtworkForm({ ...artworkForm, is_published: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#181715]"
                  />
                  <span>Publish to public gallery</span>
                </label>

                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-[#181715]">
                  <input
                    type="checkbox"
                    checked={artworkForm.featured}
                    onChange={(e) =>
                      setArtworkForm({ ...artworkForm, featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#181715]"
                  />
                  <span>Feature on Home page</span>
                </label>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E4DFD5] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setArtworkEditorOpen(false)}
                  className="min-h-[46px] border border-[#D8D1C4] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingArtwork || uploadingArtworkImg}
                  className="min-h-[46px] bg-[#181715] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#F8F6F1] disabled:opacity-50"
                >
                  {savingArtwork ? 'Saving...' : 'Save Artwork'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COLLECTION EDITOR MODAL */}
      {collectionEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={collectionForm.id ? 'Edit Collection' : 'New Collection'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-6"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto bg-[#F8F6F1] border border-[#D8D1C4] p-5 sm:p-8">
            <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-4">
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#181715]">
                {collectionForm.id ? 'Edit Collection' : 'New Collection'}
              </h2>
              <button
                type="button"
                onClick={() => setCollectionEditorOpen(false)}
                aria-label="Close collection editor"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[#5E5952] hover:text-[#181715]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCollection} className="mt-6 space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]">
                  Cover Image
                </p>
                <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="w-32 shrink-0">
                    <ArtworkImage
                      src={collectionForm.cover_image_url}
                      alt={collectionForm.title || 'Collection Cover'}
                      aspectClass="aspect-[16/10]"
                    />
                  </div>
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#181715] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#181715] hover:bg-[#181715] hover:text-[#F8F6F1] transition-colors self-start">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>{uploadingCollectionImg ? 'Uploading...' : 'Upload Cover Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploadingCollectionImg}
                      onChange={handleCollectionImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label
                  htmlFor="col-title"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Collection Title *
                </label>
                <input
                  id="col-title"
                  type="text"
                  required
                  value={collectionForm.title}
                  onChange={(e) =>
                    setCollectionForm({ ...collectionForm, title: e.target.value })
                  }
                  className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                />
              </div>

              <div>
                <label
                  htmlFor="col-desc"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Description
                </label>
                <textarea
                  id="col-desc"
                  rows={4}
                  value={collectionForm.description}
                  onChange={(e) =>
                    setCollectionForm({ ...collectionForm, description: e.target.value })
                  }
                  className="mt-1.5 w-full border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#181715]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
                <div>
                  <label
                    htmlFor="col-sort-order"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Sort Order
                  </label>
                  <input
                    id="col-sort-order"
                    type="number"
                    value={collectionForm.sort_order ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCollectionForm({
                        ...collectionForm,
                        sort_order: raw === '' ? null : Number(raw),
                      });
                    }}
                    placeholder="e.g. 1"
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715] tabular-nums"
                  />
                </div>

                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 pt-5 text-sm text-[#181715]">
                  <input
                    type="checkbox"
                    checked={collectionForm.is_featured}
                    onChange={(e) =>
                      setCollectionForm({ ...collectionForm, is_featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#181715]"
                  />
                  <span>Feature collection</span>
                </label>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E4DFD5] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setCollectionEditorOpen(false)}
                  className="min-h-[46px] border border-[#D8D1C4] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCollection || uploadingCollectionImg}
                  className="min-h-[46px] bg-[#181715] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#F8F6F1] disabled:opacity-50"
                >
                  {savingCollection ? 'Saving...' : 'Save Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
