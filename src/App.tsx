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
import type { Artwork, Collection } from './types/gallery';

function readLocationState() {
  const path = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);
  return {
    path,
    artworkParam: params.get('artwork'),
  };
}

export default function App() {
  const initialLoc = readLocationState();
  const [currentPath, setCurrentPath] = useState<string>(initialLoc.path);
  const [preselectedArtworkId, setPreselectedArtworkId] = useState<string | null>(
    initialLoc.artworkParam
  );

  const [liveArtworks, setLiveArtworks] = useState<Artwork[]>([]);
  const [liveCollections, setLiveCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPublicData = useCallback(async () => {
    setLoading(true);
    const result = await fetchPublicGalleryData();
    setLiveArtworks(result.artworks);
    setLiveCollections(result.collections);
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
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((target: string) => {
    const [rawPath, rawSearch] = target.split('?');
    const cleanPath = rawPath || '/';
    const params = new URLSearchParams(rawSearch || '');
    setPreselectedArtworkId(params.get('artwork'));
    setCurrentPath(cleanPath);
    window.history.pushState({}, '', target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const usingPlaceholders = !loading && liveArtworks.length === 0;
  const displayedArtworks = usingPlaceholders ? PLACEHOLDER_ARTWORKS : liveArtworks;
  const displayedCollections =
    !loading && liveCollections.length === 0 && usingPlaceholders
      ? PLACEHOLDER_COLLECTIONS
      : liveCollections;

  const handleSelectArtwork = (artwork: Artwork) => {
    navigate(`/artwork/${artwork.slug || artwork.id}`);
  };

  const handleEnquireAboutWork = (artwork: Artwork) => {
    navigate(`/enquire?artwork=${encodeURIComponent(artwork.id)}`);
  };

  const renderPage = () => {
    if (currentPath === '/' || currentPath === '') {
      return (
        <HomePage
          artworks={displayedArtworks}
          collections={displayedCollections}
          usingPlaceholders={usingPlaceholders}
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
          usingPlaceholders={usingPlaceholders}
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
          usingPlaceholders={usingPlaceholders}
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
          artworks={displayedArtworks}
          preselectedArtworkId={preselectedArtworkId}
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
        usingPlaceholders={usingPlaceholders}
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
