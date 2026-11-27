/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { PLACEHOLDER_ARTWORKS, PLACEHOLDER_COLLECTIONS } from './data/placeholders';
import { fetchPublicGalleryData } from './lib/galleryService';
import { AboutPage } from './pages/AboutPage';
import { ArtistDashboardPage } from './pages/ArtistDashboardPage';
import { ArtworkDetailPage } from './pages/ArtworkDetailPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { EnquirePage } from './pages/EnquirePage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import type { Artwork, Collection, EnquiryType } from './types/gallery';

function normalizePathname(rawPath: string): string {
  const cleaned = (rawPath || '/').replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

function parseEnquiryTypeParam(raw: string | null): EnquiryType | null {
  if (raw === 'artwork' || raw === 'commission' || raw === 'general') {
    return raw;
  }
  return null;
}

function readLocationState() {
  const path = normalizePathname(window.location.pathname);
  const params = new URLSearchParams(window.location.search);
  return {
    path,
    artworkParam: params.get('artwork'),
    enquiryTypeParam: parseEnquiryTypeParam(params.get('type')),
  };
}

export default function App() {
  const initialLoc = readLocationState();
  const [currentPath, setCurrentPath] = useState<string>(initialLoc.path);
  const [preselectedArtworkId, setPreselectedArtworkId] = useState<string | null>(
    initialLoc.artworkParam
  );
  const [preselectedEnquiryType, setPreselectedEnquiryType] = useState<EnquiryType | null>(
    initialLoc.enquiryTypeParam
  );

  const [liveArtworks, setLiveArtworks] = useState<Artwork[]>([]);
  const [liveCollections, setLiveCollections] = useState<Collection[]>([]);
  const [publicConnected, setPublicConnected] = useState<boolean>(true);
  const [publicError, setPublicError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [samplePreviewEnabled, setSamplePreviewEnabled] = useState(false);

  const loadPublicData = useCallback(async () => {
    setLoading(true);
    setPublicError(null);
    const result = await fetchPublicGalleryData();
    setLiveArtworks(result.artworks);
    setLiveCollections(result.collections);
    setPublicConnected(result.connected);
    setPublicError(result.error);
    if (result.artworks.length > 0) {
      setSamplePreviewEnabled(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const handlePopState = () => {
      const next = readLocationState();
      setCurrentPath(next.path);
      setPreselectedArtworkId(next.artworkParam);
      setPreselectedEnquiryType(next.enquiryTypeParam);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((target: string) => {
    const [rawPath, rawSearch] = target.split('?');
    const cleanPath = normalizePathname(rawPath || '/');
    const params = new URLSearchParams(rawSearch || '');
    setPreselectedArtworkId(params.get('artwork'));
    setPreselectedEnquiryType(parseEnquiryTypeParam(params.get('type')));
    setCurrentPath(cleanPath);
    window.history.pushState({}, '', target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const isDatabaseEmpty =
    !loading && publicConnected && !publicError && liveArtworks.length === 0;
  const usingPlaceholders =
    !loading &&
    !publicError &&
    liveArtworks.length === 0 &&
    (!publicConnected || samplePreviewEnabled);

  const displayedArtworks = publicError
    ? []
    : usingPlaceholders
      ? PLACEHOLDER_ARTWORKS
      : liveArtworks;

  const displayedCollections = publicError
    ? []
    : usingPlaceholders && liveCollections.length === 0
      ? PLACEHOLDER_COLLECTIONS
      : liveCollections;

  const handleSelectArtwork = (artwork: Artwork) => {
    navigate(`/artwork/${encodeURIComponent(artwork.slug || artwork.id)}`);
  };

  const handleEnquireAboutWork = (artwork: Artwork) => {
    if (artwork.isPlaceholder || artwork.id.startsWith('placeholder-')) {
      navigate('/enquire?type=general');
      return;
    }
    navigate(`/enquire?artwork=${encodeURIComponent(artwork.id)}`);
  };

  const renderPage = () => {
    if (currentPath === '/') {
      return (
        <HomePage
          artworks={displayedArtworks}
          collections={displayedCollections}
          loading={loading}
          error={publicError}
          isDatabaseEmpty={isDatabaseEmpty}
          usingPlaceholders={usingPlaceholders}
          publicConnected={publicConnected}
          onRetry={loadPublicData}
          onToggleSamplePreview={() => setSamplePreviewEnabled((v) => !v)}
          onNavigate={navigate}
          onSelectArtwork={handleSelectArtwork}
        />
      );
    }

    if (currentPath === '/gallery') {
      return (
        <GalleryPage
          artworks={displayedArtworks}
          collections={displayedCollections}
          loading={loading}
          error={publicError}
          isDatabaseEmpty={isDatabaseEmpty}
          usingPlaceholders={usingPlaceholders}
          publicConnected={publicConnected}
          onRetry={loadPublicData}
          onToggleSamplePreview={() => setSamplePreviewEnabled((v) => !v)}
          onNavigate={navigate}
          onSelectArtwork={handleSelectArtwork}
        />
      );
    }

    if (currentPath === '/collections' || currentPath.startsWith('/collections/')) {
      const slug = currentPath.startsWith('/collections/')
        ? decodeURIComponent(currentPath.slice('/collections/'.length))
        : null;
      return (
        <CollectionsPage
          collections={displayedCollections}
          artworks={displayedArtworks}
          selectedSlug={slug}
          loading={loading}
          error={publicError}
          usingPlaceholders={usingPlaceholders}
          onRetry={loadPublicData}
          onNavigate={navigate}
          onSelectArtwork={handleSelectArtwork}
        />
      );
    }

    if (currentPath.startsWith('/artwork/')) {
      const key = decodeURIComponent(currentPath.slice('/artwork/'.length));
      const matched =
        displayedArtworks.find((a) => a.slug === key || a.id === key) || null;
      return (
        <ArtworkDetailPage
          artwork={matched}
          allArtworks={displayedArtworks}
          collections={displayedCollections}
          loading={loading}
          error={publicError}
          onRetry={loadPublicData}
          onNavigate={navigate}
          onSelectArtwork={handleSelectArtwork}
          onEnquireAboutWork={handleEnquireAboutWork}
        />
      );
    }

    if (currentPath === '/about') {
      return <AboutPage onNavigate={navigate} />;
    }

    if (currentPath === '/enquire') {
      return (
        <EnquirePage
          artworks={liveArtworks}
          loading={loading}
          publicConnected={publicConnected}
          preselectedArtworkId={preselectedArtworkId}
          preselectedType={preselectedEnquiryType}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/artist' || currentPath === '/admin') {
      return <ArtistDashboardPage onDataMutated={loadPublicData} />;
    }

    return (
      <HomePage
        artworks={displayedArtworks}
        collections={displayedCollections}
        loading={loading}
        error={publicError}
        isDatabaseEmpty={isDatabaseEmpty}
        usingPlaceholders={usingPlaceholders}
        publicConnected={publicConnected}
        onRetry={loadPublicData}
        onToggleSamplePreview={() => setSamplePreviewEnabled((v) => !v)}
        onNavigate={navigate}
        onSelectArtwork={handleSelectArtwork}
      />
    );
  };

  return (
    <Layout currentPath={currentPath} onNavigate={navigate}>
      {renderPage()}
    </Layout>
  );
}
