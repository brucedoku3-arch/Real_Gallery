import {
  ARTWORKS_BUCKET,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  extractArtworksStoragePath,
  getSupabaseClient,
  isAdminUser,
  isSupabaseConfigured,
} from './supabase';
import type {
  Artwork,
  ArtworkSaveInput,
  AvailabilityStatus,
  Collection,
  CollectionSaveInput,
  Enquiry,
  EnquirySubmitInput,
  SchemaInspectionResult,
  TableSchemaInfo,
} from '../types/gallery';

const emptySchema = (): TableSchemaInfo => ({
  columns: [],
  required: [],
  enums: {},
  source: 'uninspected',
});

let cachedSchema: SchemaInspectionResult | null = null;

export async function inspectDatabaseSchema(forceRefresh = false): Promise<SchemaInspectionResult> {
  if (cachedSchema && !forceRefresh) {
    return cachedSchema;
  }

  const result: SchemaInspectionResult = {
    artworks: emptySchema(),
    collections: emptySchema(),
    enquiries: emptySchema(),
  };

  if (!isSupabaseConfigured) {
    return result;
  }

  const client = getSupabaseClient();
  let authToken = SUPABASE_PUBLISHABLE_KEY;
  if (client) {
    const { data } = await client.auth.getSession();
    if (data.session?.access_token) {
      authToken = data.session.access_token;
    }
  }

  try {
    const response = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${authToken}`,
        Accept: 'application/openapi+json, application/json',
      },
    });

    if (response.ok) {
      const openApi = (await response.json()) as {
        definitions?: Record<
          string,
          {
            required?: string[];
            properties?: Record<string, { enum?: string[]; type?: string; format?: string }>;
          }
        >;
      };

      const defs = openApi?.definitions ?? {};
      (['artworks', 'collections', 'enquiries'] as const).forEach((table) => {
        const def = defs[table];
        if (def?.properties) {
          const enums: Record<string, string[]> = {};
          for (const [col, prop] of Object.entries(def.properties)) {
            if (Array.isArray(prop.enum) && prop.enum.length > 0) {
              enums[col] = prop.enum;
            }
          }
          result[table] = {
            columns: Object.keys(def.properties),
            required: Array.isArray(def.required) ? def.required : [],
            enums,
            source: 'openapi',
          };
        }
      });
    }
  } catch {
    // OpenAPI introspection may be disabled; row inspection below records live columns when rows exist.
  }

  cachedSchema = result;
  return result;
}

function recordRowColumns(table: keyof SchemaInspectionResult, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  if (!cachedSchema) {
    cachedSchema = {
      artworks: emptySchema(),
      collections: emptySchema(),
      enquiries: emptySchema(),
    };
  }
  const current = cachedSchema[table];
  if (current.columns.length === 0) {
    current.columns = Object.keys(rows[0]);
    current.source = 'rows';
  }
}

export function normalizeAvailability(rawVal: unknown): AvailabilityStatus {
  const val = String(rawVal ?? 'available').trim().toLowerCase();
  if (val === 'sold') return 'sold';
  if (val === 'reserved') return 'reserved';
  if (val === 'not_for_sale' || val === 'not for sale' || val === 'nfs') return 'not_for_sale';
  return 'available';
}

function resolveStorageImageUrl(pathOrUrl: unknown): string | null {
  if (typeof pathOrUrl !== 'string' || !pathOrUrl.trim()) return null;
  const trimmed = pathOrUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  const client = getSupabaseClient();
  if (!client) return trimmed;
  const { data } = client.storage.from(ARTWORKS_BUCKET).getPublicUrl(trimmed);
  return data?.publicUrl || trimmed;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveColumn(
  schema: TableSchemaInfo,
  canonical: string,
  alternates: string[] = []
): string | null {
  if (schema.columns.length === 0) {
    return canonical;
  }
  if (schema.columns.includes(canonical)) {
    return canonical;
  }
  for (const alt of alternates) {
    if (schema.columns.includes(alt)) {
      return alt;
    }
  }
  return null;
}

function resolveDbAvailabilityValue(
  status: AvailabilityStatus,
  schema: TableSchemaInfo,
  preferSpaceForNfs = false
): string {
  const availCol = resolveColumn(schema, 'availability', ['status']);
  const enumVals = availCol ? schema.enums[availCol] : undefined;

  if (enumVals && enumVals.length > 0) {
    if (status === 'not_for_sale') {
      const match = enumVals.find((v) => {
        const lower = v.toLowerCase();
        return lower === 'not_for_sale' || lower === 'not for sale';
      });
      if (match) return match;
    } else {
      const match = enumVals.find((v) => v.toLowerCase() === status);
      if (match) return match;
    }
  }

  if (status === 'not_for_sale') {
    return preferSpaceForNfs ? 'not for sale' : 'not_for_sale';
  }
  return status;
}

export function mapCollectionRow(row: Record<string, unknown>): Collection {
  const title = typeof row.title === 'string' && row.title.trim() ? row.title : 'Untitled Collection';
  const id = String(row.id ?? '');
  const slug = typeof row.slug === 'string' && row.slug.trim() ? row.slug : slugify(title) || id;
  const rawOrder = row.sort_order;
  const sortOrder =
    typeof rawOrder === 'number'
      ? rawOrder
      : typeof rawOrder === 'string' && rawOrder.trim() !== '' && Number.isFinite(Number(rawOrder))
        ? Number(rawOrder)
        : null;

  return {
    id,
    title,
    slug,
    description: typeof row.description === 'string' ? row.description : null,
    cover_image_url: resolveStorageImageUrl(row.cover_image_url),
    is_featured: Boolean(row.is_featured ?? false),
    sort_order: sortOrder,
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
    raw: row,
  };
}

export function mapArtworkRow(
  row: Record<string, unknown>,
  collectionsMap?: Map<string, Collection>
): Artwork {
  const title = typeof row.title === 'string' && row.title.trim() ? row.title : 'Untitled Work';
  const id = String(row.id ?? '');
  const slug = typeof row.slug === 'string' && row.slug.trim() ? row.slug : slugify(title) || id;
  const collectionId = typeof row.collection_id === 'string' && row.collection_id ? row.collection_id : null;
  const rawImage = row.image_url;

  const rawAdditional = row.additional_images;
  const additional_images = Array.isArray(rawAdditional)
    ? rawAdditional
        .map((item) => resolveStorageImageUrl(item))
        .filter((u): u is string => Boolean(u))
    : [];

  const availabilityRaw = row.availability ?? row.status;
  const collectionObj = collectionId && collectionsMap ? collectionsMap.get(collectionId) : undefined;
  const featuredValue =
    'is_featured' in row ? Boolean(row.is_featured) : 'featured' in row ? Boolean(row.featured) : false;

  return {
    id,
    title,
    slug,
    collection_id: collectionId,
    collection_title: collectionObj?.title ?? null,
    image_url: resolveStorageImageUrl(rawImage),
    additional_images,
    medium: typeof row.medium === 'string' ? row.medium : null,
    dimensions: typeof row.dimensions === 'string' ? row.dimensions : null,
    year:
      typeof row.year === 'number' || typeof row.year === 'string'
        ? row.year
        : null,
    price:
      typeof row.price === 'number' || typeof row.price === 'string'
        ? row.price
        : null,
    currency: typeof row.currency === 'string' ? row.currency : null,
    description: typeof row.description === 'string' ? row.description : null,
    artist_note: typeof row.artist_note === 'string' ? row.artist_note : null,
    availability: normalizeAvailability(availabilityRaw),
    is_published: 'is_published' in row ? Boolean(row.is_published) : true,
    featured: featuredValue,
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
    raw: row,
  };
}

export function mapEnquiryRow(row: Record<string, unknown>): Enquiry {
  return {
    id: String(row.id ?? ''),
    name: typeof row.name === 'string' ? row.name : '',
    email: typeof row.email === 'string' ? row.email : '',
    phone: typeof row.phone === 'string' ? row.phone : null,
    enquiry_type: typeof row.enquiry_type === 'string' ? row.enquiry_type : 'general',
    artwork_id: typeof row.artwork_id === 'string' ? row.artwork_id : null,
    artwork_title: typeof row.artwork_title === 'string' ? row.artwork_title : null,
    message: typeof row.message === 'string' ? row.message : '',
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
    raw: row,
  };
}

export async function fetchPublicGalleryData(): Promise<{
  artworks: Artwork[];
  collections: Collection[];
  connected: boolean;
  error: string | null;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { artworks: [], collections: [], connected: false, error: null };
  }

  try {
    const schema = await inspectDatabaseSchema();
    const publishedCol = resolveColumn(schema.artworks, 'is_published');

    let artQuery = client.from('artworks').select('*');
    if (publishedCol === 'is_published') {
      artQuery = artQuery.eq('is_published', true);
    }

    const [colRes, artRes] = await Promise.all([
      client.from('collections').select('*'),
      artQuery,
    ]);

    if (colRes.error) throw colRes.error;
    if (artRes.error) throw artRes.error;

    const colRows = (colRes.data ?? []) as Record<string, unknown>[];
    const artRows = (artRes.data ?? []) as Record<string, unknown>[];

    recordRowColumns('collections', colRows);
    recordRowColumns('artworks', artRows);

    const collections = colRows
      .map(mapCollectionRow)
      .sort((a, b) => {
        if (a.sort_order !== null && b.sort_order !== null && a.sort_order !== b.sort_order) {
          return a.sort_order - b.sort_order;
        }
        if (a.sort_order !== null && b.sort_order === null) return -1;
        if (a.sort_order === null && b.sort_order !== null) return 1;
        if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
        return (b.created_at ?? '').localeCompare(a.created_at ?? '');
      });

    const collectionsMap = new Map<string, Collection>(collections.map((c) => [c.id, c]));

    const artworks = artRows
      .map((r) => mapArtworkRow(r, collectionsMap))
      .filter((a) => a.is_published)
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));

    return { artworks, collections, connected: true, error: null };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to load gallery catalog from Supabase.';
    return { artworks: [], collections: [], connected: true, error: message };
  }
}

export async function submitPublicEnquiry(
  input: EnquirySubmitInput
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error:
        'Gallery backend connection is not yet configured. Please supply VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();
  const trimmedPhone = input.phone?.trim() || null;
  const trimmedMessage = input.message.trim();

  if (trimmedName.length < 2 || trimmedName.length > 120) {
    return { ok: false, error: 'Please provide your full name (2–120 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 254) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }
  if (trimmedPhone && trimmedPhone.length > 40) {
    return { ok: false, error: 'Telephone number must be 40 characters or fewer.' };
  }
  if (trimmedMessage.length < 10 || trimmedMessage.length > 4000) {
    return { ok: false, error: 'Please include a message between 10 and 4,000 characters.' };
  }
  if (!['artwork', 'commission', 'general'].includes(input.enquiry_type)) {
    return { ok: false, error: 'Invalid enquiry type selected.' };
  }

  const schema = await inspectDatabaseSchema();
  const hasRealArtwork =
    input.enquiry_type === 'artwork' &&
    Boolean(input.artwork_id) &&
    !String(input.artwork_id).startsWith('placeholder-');

  const candidatePayload: Record<string, unknown> = {
    name: trimmedName,
    email: trimmedEmail,
    phone: trimmedPhone,
    enquiry_type: input.enquiry_type,
    artwork_id: hasRealArtwork ? input.artwork_id : null,
    artwork_title: hasRealArtwork && input.artwork_title ? input.artwork_title.trim() : null,
    message: trimmedMessage,
  };

  const cols = schema.enquiries.columns;
  const payload: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(candidatePayload)) {
    if (cols.length === 0 || cols.includes(key)) {
      payload[key] = val;
    }
  }

  const { error } = await client.from('enquiries').insert(payload);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

async function requireAdminSession() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase connection is not configured.');
  }
  const { data, error } = await client.auth.getUser();
  if (error || !data.user || !isAdminUser(data.user)) {
    throw new Error('Administrator authorization required (app_metadata.role === "admin").');
  }
  return client;
}

export async function fetchAdminWorkspaceData(): Promise<{
  artworks: Artwork[];
  collections: Collection[];
  enquiries: Enquiry[];
  schema: SchemaInspectionResult;
}> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema(true);

  const [artRes, colRes, enqRes] = await Promise.all([
    client.from('artworks').select('*'),
    client.from('collections').select('*'),
    client.from('enquiries').select('*'),
  ]);

  if (artRes.error) throw artRes.error;
  if (colRes.error) throw colRes.error;
  if (enqRes.error) throw enqRes.error;

  const colRows = (colRes.data ?? []) as Record<string, unknown>[];
  const artRows = (artRes.data ?? []) as Record<string, unknown>[];
  const enqRows = (enqRes.data ?? []) as Record<string, unknown>[];

  recordRowColumns('collections', colRows);
  recordRowColumns('artworks', artRows);
  recordRowColumns('enquiries', enqRows);

  const collections = colRows
    .map(mapCollectionRow)
    .sort((a, b) => {
      if (a.sort_order !== null && b.sort_order !== null && a.sort_order !== b.sort_order) {
        return a.sort_order - b.sort_order;
      }
      if (a.sort_order !== null && b.sort_order === null) return -1;
      if (a.sort_order === null && b.sort_order !== null) return 1;
      return (b.created_at ?? '').localeCompare(a.created_at ?? '');
    });
  const collectionsMap = new Map<string, Collection>(collections.map((c) => [c.id, c]));

  const artworks = artRows
    .map((r) => mapArtworkRow(r, collectionsMap))
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));

  const enquiries = enqRows
    .map(mapEnquiryRow)
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));

  return { artworks, collections, enquiries, schema: cachedSchema ?? schema };
}

export async function uploadArtworkImageAdmin(file: File): Promise<string> {
  const client = await requireAdminSession();
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
  const allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'avif'];

  if (file.size <= 0) {
    throw new Error('Selected file is empty.');
  }
  if (!allowedTypes.includes(file.type) && !(file.type === '' && allowedExts.includes(ext))) {
    throw new Error('Please upload a JPG, PNG, WebP, or AVIF image.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image size must be 15 MB or smaller.');
  }

  const safeExt = allowedExts.includes(ext) ? ext : 'jpg';
  const baseName = file.name
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const randomSuffix = Math.random().toString(36).slice(2, 7);
  const objectPath = `${Date.now()}-${randomSuffix}-${baseName || 'artwork'}.${safeExt}`;

  const { error } = await client.storage.from(ARTWORKS_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`,
  });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data } = client.storage.from(ARTWORKS_BUCKET).getPublicUrl(objectPath);
  return data.publicUrl;
}

function buildArtworkPayload(
  input: ArtworkSaveInput,
  schema: TableSchemaInfo,
  preferSpaceForNfs = false
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  const assignIfSupported = (canonical: string, value: unknown, alternates: string[] = []) => {
    const col = resolveColumn(schema, canonical, alternates);
    if (col) {
      payload[col] = value;
    }
  };

  assignIfSupported('title', input.title.trim());

  const desiredSlug = slugify(input.slug?.trim() || input.title) || `work-${Date.now()}`;
  assignIfSupported('slug', desiredSlug);

  assignIfSupported('collection_id', input.collection_id || null);
  assignIfSupported('image_url', input.image_url || null);

  if (Array.isArray(input.additional_images)) {
    const cleanedAdditional = Array.from(
      new Set(
        input.additional_images
          .map((u) => u.trim())
          .filter((u) => Boolean(u) && u !== input.image_url)
      )
    );
    assignIfSupported('additional_images', cleanedAdditional);
  }

  assignIfSupported('medium', input.medium.trim() || null);
  assignIfSupported('dimensions', input.dimensions.trim() || null);

  const trimmedYear = input.year.trim();
  const numericYear = Number(trimmedYear);
  const yearVal =
    trimmedYear === ''
      ? null
      : Number.isInteger(numericYear) && /^\d{4}$/.test(trimmedYear)
        ? numericYear
        : trimmedYear;
  assignIfSupported('year', yearVal);

  const trimmedPrice = input.price.trim();
  let priceVal: number | string | null = null;
  if (trimmedPrice) {
    const numeric = Number(trimmedPrice.replace(/[^0-9.-]/g, ''));
    priceVal = Number.isFinite(numeric) ? numeric : trimmedPrice;
  }
  assignIfSupported('price', priceVal);

  assignIfSupported('currency', input.currency?.trim().toUpperCase() || null);
  assignIfSupported('description', input.description.trim() || null);
  assignIfSupported('artist_note', input.artist_note.trim() || null);

  const availCol = resolveColumn(schema, 'availability', ['status']);
  if (availCol) {
    payload[availCol] = resolveDbAvailabilityValue(input.availability, schema, preferSpaceForNfs);
  }

  assignIfSupported('is_published', input.is_published);
  assignIfSupported('is_featured', input.featured, ['featured']);

  return payload;
}

export async function saveArtworkAdmin(input: ArtworkSaveInput): Promise<void> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema();
  const payload = buildArtworkPayload(input, schema.artworks, false);

  const execute = async (body: Record<string, unknown>) => {
    if (input.id) {
      return client.from('artworks').update(body).eq('id', input.id);
    }
    return client.from('artworks').insert(body);
  };

  let { error } = await execute(payload);

  if (error && input.availability === 'not_for_sale') {
    const retryPayload = buildArtworkPayload(input, schema.artworks, true);
    const retry = await execute(retryPayload);
    error = retry.error;
  }

  if (error) {
    if (error.code === '23505' || error.message.toLowerCase().includes('slug')) {
      throw new Error('Another artwork already uses this slug. Please adjust the URL slug and try again.');
    }
    throw new Error(error.message);
  }
}

export async function updateArtworkAvailabilityAdmin(
  id: string,
  availability: AvailabilityStatus
): Promise<void> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema();
  const availCol = resolveColumn(schema.artworks, 'availability', ['status']);
  if (!availCol) {
    throw new Error('No availability column found on artworks table.');
  }

  const val = resolveDbAvailabilityValue(availability, schema.artworks, false);
  let { error } = await client
    .from('artworks')
    .update({ [availCol]: val })
    .eq('id', id);

  if (error && availability === 'not_for_sale') {
    const altVal = resolveDbAvailabilityValue(availability, schema.artworks, true);
    const retry = await client
      .from('artworks')
      .update({ [availCol]: altVal })
      .eq('id', id);
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message);
  }
}

export async function toggleArtworkPublishedAdmin(id: string, isPublished: boolean): Promise<void> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema();
  const pubCol = resolveColumn(schema.artworks, 'is_published');
  if (!pubCol) {
    throw new Error('No is_published column found on artworks table.');
  }
  const { error } = await client
    .from('artworks')
    .update({ [pubCol]: isPublished })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

async function collectUnsharedStoragePaths(
  client: NonNullable<ReturnType<typeof getSupabaseClient>>,
  candidateUrls: (string | null | undefined)[],
  excludeArtworkId?: string,
  excludeCollectionId?: string
): Promise<string[]> {
  const candidatePaths = Array.from(
    new Set(
      candidateUrls
        .map((url) => extractArtworksStoragePath(url))
        .filter((p): p is string => Boolean(p))
    )
  );
  if (candidatePaths.length === 0) return [];

  const [artRes, colRes] = await Promise.all([
    client.from('artworks').select('*'),
    client.from('collections').select('*'),
  ]);

  if (artRes.error || colRes.error) {
    return [];
  }

  const referencedPaths = new Set<string>();

  for (const row of (artRes.data ?? []) as Record<string, unknown>[]) {
    if (excludeArtworkId && String(row.id) === excludeArtworkId) continue;
    const primaryPath = extractArtworksStoragePath(
      typeof row.image_url === 'string' ? row.image_url : null
    );
    if (primaryPath) referencedPaths.add(primaryPath);

    if (Array.isArray(row.additional_images)) {
      for (const item of row.additional_images) {
        const p = extractArtworksStoragePath(typeof item === 'string' ? item : null);
        if (p) referencedPaths.add(p);
      }
    }
  }

  for (const row of (colRes.data ?? []) as Record<string, unknown>[]) {
    if (excludeCollectionId && String(row.id) === excludeCollectionId) continue;
    const coverPath = extractArtworksStoragePath(
      typeof row.cover_image_url === 'string' ? row.cover_image_url : null
    );
    if (coverPath) referencedPaths.add(coverPath);
  }

  return candidatePaths.filter((p) => !referencedPaths.has(p));
}

export async function deleteArtworkAdmin(id: string): Promise<{ storageWarning?: string }> {
  const client = await requireAdminSession();

  const { data: targetRow } = await client
    .from('artworks')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  const candidateUrls: (string | null | undefined)[] = [];
  if (targetRow && typeof targetRow === 'object') {
    const r = targetRow as Record<string, unknown>;
    if (typeof r.image_url === 'string') candidateUrls.push(r.image_url);
    if (Array.isArray(r.additional_images)) {
      for (const item of r.additional_images) {
        if (typeof item === 'string') candidateUrls.push(item);
      }
    }
  }

  const pathsToRemove = await collectUnsharedStoragePaths(client, candidateUrls, id, undefined);

  const { error } = await client.from('artworks').delete().eq('id', id);
  if (error) throw new Error(error.message);

  if (pathsToRemove.length > 0) {
    const { error: storageErr } = await client.storage
      .from(ARTWORKS_BUCKET)
      .remove(pathsToRemove);
    if (storageErr) {
      return {
        storageWarning: `Artwork deleted, but storage file cleanup reported: ${storageErr.message}`,
      };
    }
  }

  return {};
}

export async function saveCollectionAdmin(input: CollectionSaveInput): Promise<string | null> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema();
  const payload: Record<string, unknown> = {};

  const assignIfSupported = (canonical: string, value: unknown, alternates: string[] = []) => {
    const col = resolveColumn(schema.collections, canonical, alternates);
    if (col) payload[col] = value;
  };

  assignIfSupported('title', input.title.trim());
  assignIfSupported('slug', slugify(input.slug?.trim() || input.title) || `collection-${Date.now()}`);
  assignIfSupported('description', input.description.trim() || null);
  assignIfSupported('cover_image_url', input.cover_image_url || null);
  assignIfSupported('is_featured', input.is_featured, ['featured']);
  assignIfSupported('sort_order', input.sort_order ?? null);

  if (input.id) {
    const { error } = await client.from('collections').update(payload).eq('id', input.id);
    if (error) {
      if (error.code === '23505' || error.message.toLowerCase().includes('slug')) {
        throw new Error('Another collection already uses this slug. Please adjust the URL slug.');
      }
      throw new Error(error.message);
    }
    return input.id;
  }

  const { data, error } = await client
    .from('collections')
    .insert(payload)
    .select('id')
    .single();
  if (error) {
    if (error.code === '23505' || error.message.toLowerCase().includes('slug')) {
      throw new Error('Another collection already uses this slug. Please adjust the URL slug.');
    }
    throw new Error(error.message);
  }
  return data?.id ? String(data.id) : null;
}

export async function toggleCollectionFeaturedAdmin(
  id: string,
  isFeatured: boolean
): Promise<void> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema();
  const featuredCol = resolveColumn(schema.collections, 'is_featured', ['featured']);
  if (!featuredCol) {
    throw new Error('No is_featured column found on collections table.');
  }
  const { error } = await client
    .from('collections')
    .update({ [featuredCol]: isFeatured })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateCollectionArtworksAdmin(
  collectionId: string,
  assignArtworkIds: string[],
  unassignArtworkIds: string[]
): Promise<void> {
  const client = await requireAdminSession();

  if (assignArtworkIds.length > 0) {
    const { error: assignErr } = await client
      .from('artworks')
      .update({ collection_id: collectionId })
      .in('id', assignArtworkIds);
    if (assignErr) throw new Error(assignErr.message);
  }

  if (unassignArtworkIds.length > 0) {
    const { error: unassignErr } = await client
      .from('artworks')
      .update({ collection_id: null })
      .in('id', unassignArtworkIds)
      .eq('collection_id', collectionId);
    if (unassignErr) throw new Error(unassignErr.message);
  }
}

export async function deleteCollectionAdmin(id: string): Promise<{ storageWarning?: string }> {
  const client = await requireAdminSession();

  const { data: targetRow } = await client
    .from('collections')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  const candidateUrls: (string | null | undefined)[] = [];
  if (targetRow && typeof targetRow === 'object') {
    const r = targetRow as Record<string, unknown>;
    if (typeof r.cover_image_url === 'string') candidateUrls.push(r.cover_image_url);
  }

  const pathsToRemove = await collectUnsharedStoragePaths(client, candidateUrls, undefined, id);

  const { error } = await client.from('collections').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      throw new Error(
        'Cannot delete this collection while artworks are still assigned to it. Edit the collection or artworks to unassign them first.'
      );
    }
    throw new Error(error.message);
  }

  if (pathsToRemove.length > 0) {
    const { error: storageErr } = await client.storage
      .from(ARTWORKS_BUCKET)
      .remove(pathsToRemove);
    if (storageErr) {
      return {
        storageWarning: `Collection deleted, but cover image cleanup reported: ${storageErr.message}`,
      };
    }
  }

  return {};
}
