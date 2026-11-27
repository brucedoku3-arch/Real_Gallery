import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Check,
  ImagePlus,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Star,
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
  toggleCollectionFeaturedAdmin,
  updateArtworkAvailabilityAdmin,
  updateCollectionArtworksAdmin,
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
type AuthMode = 'signin' | 'forgot' | 'recovery';

const AVAILABILITY_OPTIONS: { value: AvailabilityStatus; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'sold', label: 'Sold' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'not_for_sale', label: 'Not for sale' },
];

const EMPTY_ARTWORK_FORM: ArtworkSaveInput = {
  title: '',
  slug: '',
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
  slug: '',
  description: '',
  cover_image_url: null,
  is_featured: false,
  sort_order: null,
};

export function ArtistDashboardPage({ onDataMutated }: ArtistDashboardPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [nonAdminEmail, setNonAdminEmail] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('artworks');
  const [loadingData, setLoadingData] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);

  // Filter State
  const [artworkSearch, setArtworkSearch] = useState('');
  const [artworkPublishFilter, setArtworkPublishFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [enquiryTypeFilter, setEnquiryTypeFilter] = useState<'all' | 'artwork' | 'commission' | 'general'>('all');

  // Artwork Editor State
  const [artworkEditorOpen, setArtworkEditorOpen] = useState(false);
  const [artworkForm, setArtworkForm] = useState<ArtworkSaveInput>(EMPTY_ARTWORK_FORM);
  const [artworkModalError, setArtworkModalError] = useState<string | null>(null);
  const [uploadingArtworkImg, setUploadingArtworkImg] = useState(false);
  const [uploadingAdditionalImg, setUploadingAdditionalImg] = useState(false);
  const [savingArtwork, setSavingArtwork] = useState(false);
  const [confirmDeleteArtworkId, setConfirmDeleteArtworkId] = useState<string | null>(null);

  // Collection Editor State
  const [collectionEditorOpen, setCollectionEditorOpen] = useState(false);
  const [collectionForm, setCollectionForm] = useState<CollectionSaveInput>(EMPTY_COLLECTION_FORM);
  const [selectedCollectionArtworkIds, setSelectedCollectionArtworkIds] = useState<string[]>([]);
  const [collectionModalError, setCollectionModalError] = useState<string | null>(null);
  const [uploadingCollectionImg, setUploadingCollectionImg] = useState(false);
  const [savingCollection, setSavingCollection] = useState(false);
  const [confirmDeleteCollectionId, setConfirmDeleteCollectionId] = useState<string | null>(null);

  const clearWorkspaceState = useCallback(() => {
    setArtworks([]);
    setCollections([]);
    setEnquiries([]);
    setArtworkEditorOpen(false);
    setCollectionEditorOpen(false);
  }, []);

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
        setNonAdminEmail(null);
        loadWorkspace();
      } else if (data.user) {
        setUser(null);
        setNonAdminEmail(data.user.email || 'Authenticated user');
      } else {
        setUser(null);
        setNonAdminEmail(null);
      }
      setAuthChecking(false);
    });

    const { data: subscription } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('recovery');
        setAuthError(null);
        setAuthNotice('Verify complete. Enter your new studio password below.');
        return;
      }
      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        setNonAdminEmail(null);
        clearWorkspaceState();
        return;
      }
      const nextUser = session.user;
      if (isAdminUser(nextUser)) {
        setUser(nextUser);
        setNonAdminEmail(null);
      } else {
        setUser(null);
        setNonAdminEmail(nextUser.email || 'Authenticated user');
        clearWorkspaceState();
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadWorkspace, clearWorkspaceState]);

  const showToast = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback((curr) => (curr === msg ? null : curr)), 5000);
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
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
      setNonAdminEmail(null);
      setAuthError('Access denied: this account does not have artist admin permissions.');
      return;
    }

    setNonAdminEmail(null);
    setUser(data.user);
    setPassword('');
    await loadWorkspace();
  };

  const handlePasswordResetRequest = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    const client = getSupabaseClient();
    if (!client) {
      setAuthError('Supabase client is not configured.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    setSigningIn(true);
    const { error } = await client.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: `${window.location.origin}/artist`,
    });
    setSigningIn(false);

    if (error) {
      setAuthError(error.message);
      return;
    }

    setAuthNotice(
      'If an administrator account matches that email, a password recovery link has been sent.'
    );
  };

  const handleCompleteRecovery = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    const client = getSupabaseClient();
    if (!client) {
      setAuthError('Supabase client is not configured.');
      return;
    }

    if (newPassword.length < 8) {
      setAuthError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setSigningIn(true);
    const { data, error } = await client.auth.updateUser({ password: newPassword });
    setSigningIn(false);

    if (error) {
      setAuthError(error.message);
      return;
    }

    setNewPassword('');
    setConfirmNewPassword('');
    setAuthMode('signin');

    if (data.user && isAdminUser(data.user)) {
      setUser(data.user);
      setNonAdminEmail(null);
      await loadWorkspace();
      showToast('Password updated.');
    } else {
      await client.auth.signOut();
      setAuthError('Password updated, but this account does not hold administrator permissions.');
    }
  };

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
    setNonAdminEmail(null);
    setAuthMode('signin');
    clearWorkspaceState();
  };

  // Artwork Handlers
  const openNewArtwork = () => {
    setArtworkModalError(null);
    setArtworkForm(EMPTY_ARTWORK_FORM);
    setArtworkEditorOpen(true);
  };

  const openEditArtwork = (art: Artwork) => {
    setArtworkModalError(null);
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
    setArtworkModalError(null);
    setUploadingArtworkImg(true);
    try {
      const publicUrl = await uploadArtworkImageAdmin(file);
      setArtworkForm((prev) => ({ ...prev, image_url: publicUrl }));
    } catch (err) {
      setArtworkModalError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingArtworkImg(false);
      e.target.value = '';
    }
  };

  const handleAdditionalImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setArtworkModalError(null);
    setUploadingAdditionalImg(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const publicUrl = await uploadArtworkImageAdmin(file);
        uploadedUrls.push(publicUrl);
      }
      setArtworkForm((prev) => ({
        ...prev,
        additional_images: Array.from(
          new Set([...(prev.additional_images ?? []), ...uploadedUrls])
        ),
      }));
    } catch (err) {
      setArtworkModalError(
        err instanceof Error ? err.message : 'Additional image upload failed.'
      );
    } finally {
      setUploadingAdditionalImg(false);
      e.target.value = '';
    }
  };

  const handleRemoveAdditionalImage = (urlToRemove: string) => {
    setArtworkForm((prev) => ({
      ...prev,
      additional_images: (prev.additional_images ?? []).filter((u) => u !== urlToRemove),
    }));
  };

  const handleSaveArtwork = async (e: FormEvent) => {
    e.preventDefault();
    setArtworkModalError(null);
    if (!artworkForm.title.trim()) {
      setArtworkModalError('Artwork title is required.');
      return;
    }
    if (uploadingArtworkImg || uploadingAdditionalImg) {
      setArtworkModalError('Please wait for image uploads to finish before saving.');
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
      setArtworkModalError(err instanceof Error ? err.message : 'Unable to save artwork.');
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
      const result = await deleteArtworkAdmin(id);
      setConfirmDeleteArtworkId(null);
      await loadWorkspace();
      await onDataMutated();
      showToast(result.storageWarning || 'Artwork deleted.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to delete artwork.');
    }
  };

  // Collection Handlers
  const openNewCollection = () => {
    setCollectionModalError(null);
    setCollectionForm(EMPTY_COLLECTION_FORM);
    setSelectedCollectionArtworkIds([]);
    setCollectionEditorOpen(true);
  };

  const openEditCollection = (col: Collection) => {
    setCollectionModalError(null);
    setCollectionForm({
      id: col.id,
      title: col.title,
      slug: col.slug,
      description: col.description || '',
      cover_image_url: col.cover_image_url,
      is_featured: col.is_featured,
      sort_order: col.sort_order,
    });
    setSelectedCollectionArtworkIds(
      artworks.filter((a) => a.collection_id === col.id).map((a) => a.id)
    );
    setCollectionEditorOpen(true);
  };

  const handleCollectionImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCollectionModalError(null);
    setUploadingCollectionImg(true);
    try {
      const publicUrl = await uploadArtworkImageAdmin(file);
      setCollectionForm((prev) => ({ ...prev, cover_image_url: publicUrl }));
    } catch (err) {
      setCollectionModalError(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingCollectionImg(false);
      e.target.value = '';
    }
  };

  const toggleArtworkInCollectionDraft = (artId: string) => {
    setSelectedCollectionArtworkIds((prev) =>
      prev.includes(artId) ? prev.filter((id) => id !== artId) : [...prev, artId]
    );
  };

  const handleSaveCollection = async (e: FormEvent) => {
    e.preventDefault();
    setCollectionModalError(null);
    if (!collectionForm.title.trim()) {
      setCollectionModalError('Collection title is required.');
      return;
    }
    if (uploadingCollectionImg) {
      setCollectionModalError('Please wait for the cover image upload to complete.');
      return;
    }
    setSavingCollection(true);
    setWorkspaceError(null);
    try {
      const savedCollectionId = await saveCollectionAdmin(collectionForm);

      if (savedCollectionId) {
        const previousIds = new Set(
          artworks
            .filter((a) => a.collection_id === savedCollectionId)
            .map((a) => a.id)
        );
        const nextIds = new Set(selectedCollectionArtworkIds);
        const assignIds = selectedCollectionArtworkIds.filter((id) => !previousIds.has(id));
        const unassignIds = Array.from(previousIds).filter((id) => !nextIds.has(id));

        if (assignIds.length > 0 || unassignIds.length > 0) {
          await updateCollectionArtworksAdmin(savedCollectionId, assignIds, unassignIds);
        }
      }

      setCollectionEditorOpen(false);
      await loadWorkspace();
      await onDataMutated();
      showToast(collectionForm.id ? 'Collection updated.' : 'Collection created.');
    } catch (err) {
      setCollectionModalError(err instanceof Error ? err.message : 'Unable to save collection.');
    } finally {
      setSavingCollection(false);
    }
  };

  const handleQuickFeatureCollection = async (col: Collection) => {
    setWorkspaceError(null);
    const nextFeatured = !col.is_featured;
    try {
      await toggleCollectionFeaturedAdmin(col.id, nextFeatured);
      setCollections((prev) =>
        prev.map((c) => (c.id === col.id ? { ...c, is_featured: nextFeatured } : c))
      );
      await onDataMutated();
      showToast(nextFeatured ? 'Collection featured.' : 'Collection unfeatured.');
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Unable to update featured status.'
      );
    }
  };

  const handleDeleteCollection = async (id: string) => {
    setWorkspaceError(null);
    try {
      const result = await deleteCollectionAdmin(id);
      setConfirmDeleteCollectionId(null);
      await loadWorkspace();
      await onDataMutated();
      showToast(result.storageWarning || 'Collection deleted.');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to delete collection.');
    }
  };

  const filteredArtworks = useMemo(() => {
    const query = artworkSearch.trim().toLowerCase();
    return artworks.filter((art) => {
      if (artworkPublishFilter === 'published' && !art.is_published) return false;
      if (artworkPublishFilter === 'draft' && art.is_published) return false;
      if (!query) return true;
      return (
        art.title.toLowerCase().includes(query) ||
        (art.medium && art.medium.toLowerCase().includes(query)) ||
        (art.collection_title && art.collection_title.toLowerCase().includes(query))
      );
    });
  }, [artworks, artworkSearch, artworkPublishFilter]);

  const filteredEnquiries = useMemo(() => {
    if (enquiryTypeFilter === 'all') return enquiries;
    return enquiries.filter((e) => e.enquiry_type.toLowerCase() === enquiryTypeFilter);
  }, [enquiries, enquiryTypeFilter]);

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

  if (nonAdminEmail && authMode !== 'recovery') {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-20">
        <div className="border border-[#D9B6AF] bg-[#FFFFFF] p-6 sm:p-10">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#733A2D]">
            Authorization Required
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-normal text-[#181715]">
            Access Restricted
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5E5952]">
            Signed in as <span className="font-medium text-[#181715]">{nonAdminEmail}</span>, which does not have administrator permissions (<code className="bg-[#F1EDE4] px-1 py-0.5 text-xs">app_metadata.role === &apos;admin&apos;</code>).
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-6 min-h-[46px] w-full bg-[#181715] px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#F8F6F1] hover:bg-[#33302B] transition-colors"
          >
            Sign Out and Switch Account
          </button>
        </div>
      </div>
    );
  }

  if (!user || authMode === 'recovery') {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-20">
        <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-6 sm:p-10">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#6F6A62]">
            Studio Administration
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-normal text-[#181715]">
            {authMode === 'forgot'
              ? 'Reset Password'
              : authMode === 'recovery'
                ? 'Set New Password'
                : 'Artist Sign In'}
          </h1>
          <p className="mt-2 text-sm text-[#5E5952]">
            {authMode === 'forgot'
              ? 'Enter your studio administrator email address to receive a password recovery link.'
              : authMode === 'recovery'
                ? 'Choose a strong password of at least 8 characters.'
                : 'Restricted to authorized studio administrators for Kojo Appiah Oppong.'}
          </p>

          {authMode === 'signin' && (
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
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="artist-password"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    className="text-xs text-[#6F6A62] underline underline-offset-4 hover:text-[#181715]"
                  >
                    Forgot password?
                  </button>
                </div>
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

              {authNotice && (
                <p className="border border-[#BBD0C4] bg-[#EFF6F2] px-3.5 py-2.5 text-xs text-[#1F4E3D]">
                  {authNotice}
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
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handlePasswordResetRequest} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Administrator Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
                />
              </div>

              {authError && (
                <p role="alert" className="border border-[#D9B6AF] bg-[#FDF5F3] px-3.5 py-2.5 text-xs text-[#733A2D]">
                  {authError}
                </p>
              )}

              {authNotice && (
                <p className="border border-[#BBD0C4] bg-[#EFF6F2] px-3.5 py-2.5 text-xs text-[#1F4E3D]">
                  {authNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="min-h-[48px] w-full bg-[#181715] px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#F8F6F1] hover:bg-[#33302B] transition-colors disabled:opacity-50"
              >
                {signingIn ? 'Sending Link...' : 'Send Recovery Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthError(null);
                  setAuthNotice(null);
                }}
                className="min-h-[44px] w-full text-xs text-[#5E5952] underline underline-offset-4 hover:text-[#181715]"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {authMode === 'recovery' && (
            <form onSubmit={handleCompleteRecovery} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-new-password"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-new-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="mt-2 w-full min-h-[46px] border border-[#D8D1C4] bg-[#F8F6F1] px-3.5 py-2.5 text-sm text-[#181715] focus:border-[#181715] focus:outline-none"
                />
              </div>

              {authError && (
                <p role="alert" className="border border-[#D9B6AF] bg-[#FDF5F3] px-3.5 py-2.5 text-xs text-[#733A2D]">
                  {authError}
                </p>
              )}

              {authNotice && (
                <p className="border border-[#BBD0C4] bg-[#EFF6F2] px-3.5 py-2.5 text-xs text-[#1F4E3D]">
                  {authNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="min-h-[48px] w-full bg-[#181715] px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase text-[#F8F6F1] hover:bg-[#33302B] transition-colors disabled:opacity-50"
              >
                {signingIn ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}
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

      {/* Loading Indicator */}
      {loadingData && artworks.length === 0 && collections.length === 0 && enquiries.length === 0 ? (
        <div className="mt-6 border border-[#E4DFD5] bg-[#FFFFFF] p-12 text-center">
          <p className="text-sm text-[#5E5952]">Loading studio records from Supabase...</p>
        </div>
      ) : (
        <>
          {/* ARTWORKS TAB */}
          {activeTab === 'artworks' && (
            <section className="mt-6 space-y-4">
              {artworks.length > 0 && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <input
                    type="search"
                    value={artworkSearch}
                    onChange={(e) => setArtworkSearch(e.target.value)}
                    placeholder="Filter artworks by title, medium, or collection..."
                    aria-label="Filter artworks"
                    className="w-full sm:max-w-sm min-h-[42px] border border-[#D8D1C4] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#181715] placeholder:text-[#8E877C] focus:border-[#181715] focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    {(['all', 'published', 'draft'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setArtworkPublishFilter(mode)}
                        className={`min-h-[40px] px-3.5 text-xs font-medium capitalize transition-colors ${
                          artworkPublishFilter === mode
                            ? 'bg-[#181715] text-[#F8F6F1]'
                            : 'border border-[#D8D1C4] bg-[#FFFFFF] text-[#5E5952] hover:border-[#181715]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
              ) : filteredArtworks.length === 0 ? (
                <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-10 text-center">
                  <p className="text-sm text-[#5E5952]">No artworks match your current filter.</p>
                </div>
              ) : (
                <div className="divide-y divide-[#E4DFD5] border border-[#E4DFD5] bg-[#FFFFFF]">
                  {filteredArtworks.map((artwork) => (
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
                              {artwork.featured ? ' · Featured' : ''}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#5E5952] tabular-nums">
                            {[
                              artwork.collection_title,
                              artwork.medium,
                              artwork.dimensions,
                              artwork.year,
                              artwork.price !== null && artwork.price !== ''
                                ? `${artwork.currency ? `${artwork.currency} ` : ''}${artwork.price}`
                                : null,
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
                            handleQuickAvailability(
                              artwork.id,
                              e.target.value as AvailabilityStatus
                            )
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
                              <h2 className="font-editorial text-2xl text-[#181715]">
                                {col.title}
                              </h2>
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

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleQuickFeatureCollection(col)}
                            className={`inline-flex min-h-[44px] items-center gap-1.5 border px-3.5 text-xs font-medium transition-colors ${
                              col.is_featured
                                ? 'border-[#7A5C3E] bg-[#7A5C3E] text-[#F8F6F1]'
                                : 'border-[#D8D1C4] text-[#4B4741] hover:border-[#181715]'
                            }`}
                          >
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{col.is_featured ? 'Featured' : 'Feature'}</span>
                          </button>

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
                                Confirm{count > 0 ? ` (${count} linked)` : ''}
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
            <section className="mt-6 space-y-4">
              {enquiries.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'artwork', 'commission', 'general'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setEnquiryTypeFilter(type)}
                      className={`min-h-[40px] px-3.5 text-xs font-medium capitalize transition-colors ${
                        enquiryTypeFilter === type
                          ? 'bg-[#181715] text-[#F8F6F1]'
                          : 'border border-[#D8D1C4] bg-[#FFFFFF] text-[#5E5952] hover:border-[#181715]'
                      }`}
                    >
                      {type === 'all' ? 'All Enquiries' : type}
                    </button>
                  ))}
                </div>
              )}

              {enquiries.length === 0 ? (
                <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-12 text-center">
                  <p className="font-editorial text-2xl text-[#181715]">No enquiries received yet</p>
                  <p className="mt-2 text-sm text-[#5E5952]">
                    Collector and commission enquiries submitted through the public site will appear here.
                  </p>
                </div>
              ) : filteredEnquiries.length === 0 ? (
                <div className="border border-[#E4DFD5] bg-[#FFFFFF] p-10 text-center">
                  <p className="text-sm text-[#5E5952]">No enquiries match the selected type.</p>
                </div>
              ) : (
                <div className="divide-y divide-[#E4DFD5] border border-[#E4DFD5] bg-[#FFFFFF]">
                  {filteredEnquiries.map((enq) => {
                    const linkedArt = enq.artwork_id
                      ? artworks.find((a) => a.id === enq.artwork_id)
                      : null;
                    const safeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enq.email)
                      ? enq.email
                      : '';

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
        </>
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
              {artworkModalError && (
                <p
                  role="alert"
                  className="border border-[#D9B6AF] bg-[#FDF5F3] px-3.5 py-2.5 text-xs text-[#733A2D]"
                >
                  {artworkModalError}
                </p>
              )}

              {/* Primary Image Upload */}
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]">
                  Primary Artwork Image (artworks bucket)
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
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#181715] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#181715] hover:bg-[#181715] hover:text-[#F8F6F1] transition-colors">
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        <span>{uploadingArtworkImg ? 'Uploading...' : 'Upload Primary Image'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          disabled={uploadingArtworkImg}
                          onChange={handleArtworkImageUpload}
                          className="sr-only"
                        />
                      </label>
                      {artworkForm.image_url && (
                        <button
                          type="button"
                          onClick={() => setArtworkForm((prev) => ({ ...prev, image_url: null }))}
                          className="min-h-[44px] border border-[#D8D1C4] px-3 text-xs text-[#733A2D] hover:border-[#733A2D]"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#6F6A62]">
                      JPG, PNG, WebP, or AVIF up to 15 MB.
                    </p>
                  </div>
                </div>
              </div>

              {/* Additional Detail Images */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]">
                    Additional Detail Images ({artworkForm.additional_images?.length || 0})
                  </p>
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#181715] hover:border-[#181715]">
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{uploadingAdditionalImg ? 'Uploading...' : 'Add Detail Views'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploadingAdditionalImg}
                      onChange={handleAdditionalImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
                {artworkForm.additional_images && artworkForm.additional_images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {artworkForm.additional_images.map((url, idx) => (
                      <div key={url + idx} className="relative h-16 w-16 border border-[#D8D1C4] bg-[#FFFFFF]">
                        <img
                          src={url}
                          alt={`Detail view ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveAdditionalImage(url)}
                          aria-label={`Remove detail image ${idx + 1}`}
                          className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#181715] text-[#F8F6F1] hover:bg-[#733A2D]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                    placeholder="Leave blank if on enquiry"
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="art-currency"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                  >
                    Currency (Optional)
                  </label>
                  <input
                    id="art-currency"
                    type="text"
                    maxLength={10}
                    list="studio-currencies"
                    value={artworkForm.currency || ''}
                    onChange={(e) => setArtworkForm({ ...artworkForm, currency: e.target.value })}
                    placeholder="GHS / USD / GBP"
                    className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715] uppercase"
                  />
                  <datalist id="studio-currencies">
                    <option value="GHS" />
                    <option value="USD" />
                    <option value="GBP" />
                    <option value="EUR" />
                  </datalist>
                </div>
              </div>

              <div>
                <label
                  htmlFor="art-slug"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Shareable URL Slug (Optional)
                </label>
                <input
                  id="art-slug"
                  type="text"
                  value={artworkForm.slug || ''}
                  onChange={(e) => setArtworkForm({ ...artworkForm, slug: e.target.value })}
                  placeholder="Auto-generated from title if left blank"
                  className="mt-1.5 w-full min-h-[44px] border border-[#D8D1C4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#181715]"
                />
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
                  disabled={savingArtwork || uploadingArtworkImg || uploadingAdditionalImg}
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
              {collectionModalError && (
                <p
                  role="alert"
                  className="border border-[#D9B6AF] bg-[#FDF5F3] px-3.5 py-2.5 text-xs text-[#733A2D]"
                >
                  {collectionModalError}
                </p>
              )}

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
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#181715] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#181715] hover:bg-[#181715] hover:text-[#F8F6F1] transition-colors">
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
                    {collectionForm.cover_image_url && (
                      <button
                        type="button"
                        onClick={() =>
                          setCollectionForm((prev) => ({ ...prev, cover_image_url: null }))
                        }
                        className="min-h-[44px] border border-[#D8D1C4] px-3 text-xs text-[#733A2D] hover:border-[#733A2D]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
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
                  htmlFor="col-slug"
                  className="block text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]"
                >
                  Shareable URL Slug (Optional)
                </label>
                <input
                  id="col-slug"
                  type="text"
                  value={collectionForm.slug || ''}
                  onChange={(e) =>
                    setCollectionForm({ ...collectionForm, slug: e.target.value })
                  }
                  placeholder="Auto-generated from title if left blank"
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

              {artworks.length > 0 && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#5E5952]">
                    Artworks in This Collection ({selectedCollectionArtworkIds.length})
                  </p>
                  <div className="mt-2 max-h-44 overflow-y-auto divide-y divide-[#EFEBE2] border border-[#D8D1C4] bg-[#FFFFFF]">
                    {artworks.map((art) => {
                      const checked = selectedCollectionArtworkIds.includes(art.id);
                      const otherCollection =
                        !checked &&
                        art.collection_id &&
                        art.collection_id !== collectionForm.id &&
                        art.collection_title
                          ? art.collection_title
                          : null;

                      return (
                        <label
                          key={art.id}
                          className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 px-3 py-2 text-xs text-[#181715] hover:bg-[#F8F6F1]"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleArtworkInCollectionDraft(art.id)}
                              className="h-4 w-4 shrink-0 accent-[#181715]"
                            />
                            <span className="truncate font-medium">{art.title}</span>
                          </span>
                          <span className="shrink-0 text-[11px] text-[#6F6A62]">
                            {otherCollection
                              ? `Currently: ${otherCollection}`
                              : art.is_published
                                ? 'Published'
                                : 'Draft'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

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
