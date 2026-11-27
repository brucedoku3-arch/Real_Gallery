import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL?.trim() || 'https://clgtrenvuumqqwiznztu.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || '';

export const ARTWORKS_BUCKET = 'artworks';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    return null;
  }
  if (!clientInstance) {
    clientInstance = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return clientInstance;
}

export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;
  const role = user.app_metadata?.role;
  return role === 'admin';
}

export function isSafeMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractArtworksStoragePath(urlOrPath: string | null | undefined): string | null {
  if (!urlOrPath) return null;
  const trimmed = urlOrPath.trim();
  if (!trimmed || trimmed.startsWith('/')) return null;

  try {
    const parsed = new URL(trimmed);
    const supabaseHost = new URL(SUPABASE_URL).host;
    if (parsed.host !== supabaseHost) return null;

    const publicPrefix = `/storage/v1/object/public/${ARTWORKS_BUCKET}/`;
    if (parsed.pathname.startsWith(publicPrefix)) {
      return decodeURIComponent(parsed.pathname.slice(publicPrefix.length));
    }
    return null;
  } catch {
    if (!trimmed.includes('://')) {
      return trimmed.replace(/^\/+/, '');
    }
    return null;
  }
}

export function formatAvailabilityLabel(availability: string): string {
  switch (availability) {
    case 'available':
      return 'Available';
    case 'sold':
      return 'Sold';
    case 'reserved':
      return 'Reserved';
    case 'not_for_sale':
    case 'not for sale':
      return 'Not for sale';
    default:
      return 'Available';
  }
}
