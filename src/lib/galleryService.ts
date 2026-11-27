import {
  ARTWORKS_BUCKET,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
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
    // OpenAPI introspection fallback handled via row inspection below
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

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function pickFirst<T = unknown>(row: Record<string, unknown>, keys: string[]): T | undefined {
  for (const key of keys) {
    if (key in row && row[key] !== undefined && row[key] !== null) {
      return row[key] as T;
    }
  }
  return undefined;
}

function hasBooleanPublished(row: Record<string, unknown>): boolean {
  if ('is_published' in row) return Boolean(row.is_published);
  if ('published' in row) return Boolean(row.published);
  if ('visibility' in row) return String(row.visibility).toLowerCase() !== 'draft';
  if ('status' in row && typeof row.status === 'string') {
    const s = row.status.toLowerCase();
    if (s === 'draft' || s === 'archived' || s === 'hidden') return false;
  }
  return true;
}

export function mapCollectionRow(row: Record<string, unknown>): Collection {
  const title = String(pickFirst(row, ['title', 'name']) ?? 'Untitled Collection');
  const id = String(row.id ?? '');
  const slug = String(pickFirst(row, ['slug']) ?? (slugify(title) || id));
  const rawImg = pickFirst<string>(row, [
    'cover_image_url',
    'image_url',
    'cover_image',
    'image_path',
    'cover_path',
  ]);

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
    description: pickFirst<string>(row, ['description', 'curatorial_note', 'subtitle', 'summary']) ?? null,
    cover_image_url: resolveStorageImageUrl(rawImg),
    is_featured: Boolean(pickFirst(row, ['is_featured', 'featured']) ?? false),
    sort_order: sortOrder,
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
    raw: row,
  };
}

export function mapArtworkRow(
  row: Record<string, unknown>,
  collectionsMap?: Map<string, Collection>
): Artwork {
  const title = String(pickFirst(row, ['title', 'name']) ?? 'Untitled Work');
  const id = String(row.id ?? '');
  const slug = String(pickFirst(row, ['slug']) ?? (slugify(title) || id));
  const collectionId = pickFirst<string>(row, ['collection_id', 'collection']) ?? null;
  const rawImage = pickFirst<string>(row, [
    'image_url',
    'primary_image_url',
    'image_path',
    'storage_path',
    'image',
    'photo_url',
  ]);

  const rawAdditional = pickFirst<unknown>(row, ['additional_images', 'gallery_images', 'images']);
  const additional_images = Array.isArray(rawAdditional)
    ? rawAdditional
        .map((item) => resolveStorageImageUrl(item))
        .filter((u): u is string => Boolean(u))
    : [];

  const availabilityRaw = pickFirst(row, ['availability', 'availability_status', 'status']);
  const collectionObj = collectionId && collectionsMap ? collectionsMap.get(collectionId) : undefined;

  return {
    id,
    title,
    slug,
    collection_id: collectionId,
    collection_title: collectionObj?.title ?? (typeof row.collection_title === 'string' ? row.collection_title : null),
    image_url: resolveStorageImageUrl(rawImage),
    additional_images,
    medium: pickFirst<string>(row, ['medium', 'materials', 'technique']) ?? null,
    dimensions: pickFirst<string>(row, ['dimensions', 'size']) ?? null,
    year: pickFirst<string | number>(row, ['year', 'year_created', 'created_year']) ?? null,
    price: pickFirst<number | string>(row, ['price', 'price_amount']) ?? null,
    currency: pickFirst<string>(row, ['currency']) ?? null,
    description: pickFirst<string>(row, ['description', 'curatorial_note', 'notes', 'story']) ?? null,
    artist_note: pickFirst<string>(row, ['artist_note']) ?? null,
    availability: normalizeAvailability(availabilityRaw),
    is_published: hasBooleanPublished(row),
    featured: Boolean(pickFirst(row, ['is_featured', 'featured']) ?? false),
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
    raw: row,
  };
}

export function mapEnquiryRow(row: Record<string, unknown>): Enquiry {
  return {
    id: String(row.id ?? ''),
    name: String(pickFirst(row, ['name', 'full_name', 'sender_name', 'client_name']) ?? ''),
    email: String(pickFirst(row, ['email', 'sender_email', 'client_email']) ?? ''),
    phone: pickFirst<string>(row, ['phone', 'telephone']) ?? null,
    enquiry_type: String(pickFirst(row, ['enquiry_type', 'type', 'category', 'subject']) ?? 'general'),
    artwork_id: pickFirst<string>(row, ['artwork_id']) ?? null,
    artwork_title: pickFirst<string>(row, ['artwork_title']) ?? null,
    message: String(pickFirst(row, ['message', 'notes', 'body', 'content', 'details']) ?? ''),
    created_at: typeof row.created_at === 'string' ? row.created_at : null,
    raw: row,
  };
}

function chooseColumn(columns: string[], candidates: string[]): string | null {
  if (columns.length === 0) return candidates[0];
  for (const c of candidates) {
    if (columns.includes(c)) return c;
  }
  return null;
}

function resolveDbAvailabilityValue(
  status: AvailabilityStatus,
  schema: TableSchemaInfo,
  preferSpaceForNfs = false
): string {
  const availCol = chooseColumn(schema.columns, ['availability', 'availability_status', 'status']);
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
    await inspectDatabaseSchema();

    const [colRes, artRes] = await Promise.all([
      client.from('collections').select('*'),
      client.from('artworks').select('*'),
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
    const message = err instanceof Error ? err.message : 'Unable to load gallery catalog.';
    return { artworks: [], collections: [], connected: true, error: message };
  }
}

export async function submitPublicEnquiry(input: EnquirySubmitInput): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error: 'Gallery backend connection is not yet configured. Please supply VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const schema = await inspectDatabaseSchema();
  const cols = schema.enquiries.columns;

  const payload: Record<string, unknown> = {};

  const nameCol = chooseColumn(cols, ['name', 'full_name', 'sender_name', 'client_name']);
  if (nameCol) payload[nameCol] = input.name.trim();

  const emailCol = chooseColumn(cols, ['email', 'sender_email', 'client_email']);
  if (emailCol) payload[emailCol] = input.email.trim();

  const phoneCol = chooseColumn(cols, ['phone', 'telephone']);
  if (phoneCol && input.phone?.trim()) payload[phoneCol] = input.phone.trim();

  const typeCol = chooseColumn(cols, ['enquiry_type', 'type', 'category', 'subject']);
  if (typeCol) payload[typeCol] = input.enquiry_type;

  const artworkIdCol = chooseColumn(cols, ['artwork_id']);
  if (artworkIdCol && input.artwork_id && !input.artwork_id.startsWith('placeholder-')) {
    payload[artworkIdCol] = input.artwork_id;
  }

  const artworkTitleCol = chooseColumn(cols, ['artwork_title']);
  if (artworkTitleCol && input.artwork_title) {
    payload[artworkTitleCol] = input.artwork_title;
  }

  const messageCol = chooseColumn(cols, ['message', 'notes', 'body', 'content', 'details']);
  if (messageCol) payload[messageCol] = input.message.trim();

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
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or AVIF image.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image size must be 15 MB or smaller.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const baseName = file.name
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const objectPath = `${Date.now()}-${baseName || 'artwork'}.${ext}`;

  const { error } = await client.storage.from(ARTWORKS_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = client.storage.from(ARTWORKS_BUCKET).getPublicUrl(objectPath);
  return data.publicUrl;
}

function buildArtworkPayload(
  input: ArtworkSaveInput,
  schema: TableSchemaInfo,
  preferSpaceForNfs = false
): Record<string, unknown> {
  const cols = schema.columns;
  const payload: Record<string, unknown> = {};

  const setIfCol = (candidates: string[], value: unknown) => {
    const col = chooseColumn(cols, candidates);
    if (col) {
      payload[col] = value;
    }
  };

  setIfCol(['title', 'name'], input.title.trim());

  if (cols.includes('slug')) {
    payload.slug = (input.slug?.trim() || slugify(input.title) || `work-${Date.now()}`);
  }

  setIfCol(['collection_id', 'collection'], input.collection_id || null);
  setIfCol(
    ['image_url', 'primary_image_url', 'image_path', 'storage_path', 'image', 'photo_url'],
    input.image_url || null
  );

  if (input.additional_images) {
    setIfCol(['additional_images', 'gallery_images', 'images'], input.additional_images);
  }

  setIfCol(['medium', 'materials', 'technique'], input.medium.trim() || null);
  setIfCol(['dimensions', 'size'], input.dimensions.trim() || null);

  const yearCol = chooseColumn(cols, ['year', 'year_created', 'created_year']);
  if (yearCol) {
    const trimmedYear = input.year.trim();
    const numericYear = Number(trimmedYear);
    payload[yearCol] =
      trimmedYear === '' ? null : Number.isInteger(numericYear) && /^\d{4}$/.test(trimmedYear) ? numericYear : trimmedYear;
  }

  const priceCol = chooseColumn(cols, ['price', 'price_amount']);
  if (priceCol) {
    const trimmedPrice = input.price.trim();
    if (!trimmedPrice) {
      payload[priceCol] = null;
    } else {
      const numeric = Number(trimmedPrice.replace(/[^0-9.-]/g, ''));
      payload[priceCol] = Number.isFinite(numeric) ? numeric : trimmedPrice;
    }
  }

  if (input.currency?.trim() && cols.includes('currency')) {
    payload.currency = input.currency.trim();
  }

  setIfCol(['description', 'curatorial_note', 'notes', 'story'], input.description.trim() || null);
  setIfCol(['artist_note'], input.artist_note.trim() || null);

  const availCol = chooseColumn(cols, ['availability', 'availability_status', 'status']);
  if (availCol) {
    payload[availCol] = resolveDbAvailabilityValue(input.availability, schema, preferSpaceForNfs);
  }

  setIfCol(['is_published', 'published'], input.is_published);
  setIfCol(['is_featured', 'featured'], input.featured);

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
    throw new Error(error.message);
  }
}

export async function updateArtworkAvailabilityAdmin(
  id: string,
  availability: AvailabilityStatus
): Promise<void> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema();
  const availCol = chooseColumn(schema.artworks.columns, ['availability', 'availability_status', 'status']);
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
  const pubCol = chooseColumn(schema.artworks.columns, ['is_published', 'published']);
  if (!pubCol) {
    throw new Error('No publish flag column found on artworks table.');
  }
  const { error } = await client
    .from('artworks')
    .update({ [pubCol]: isPublished })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteArtworkAdmin(id: string): Promise<void> {
  const client = await requireAdminSession();
  const { error } = await client.from('artworks').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function saveCollectionAdmin(input: CollectionSaveInput): Promise<void> {
  const client = await requireAdminSession();
  const schema = await inspectDatabaseSchema();
  const cols = schema.collections.columns;
  const payload: Record<string, unknown> = {};

  const setIfCol = (candidates: string[], value: unknown) => {
    const col = chooseColumn(cols, candidates);
    if (col) payload[col] = value;
  };

  setIfCol(['title', 'name'], input.title.trim());
  if (cols.includes('slug')) {
    payload.slug = input.slug?.trim() || slugify(input.title) || `collection-${Date.now()}`;
  }
  setIfCol(['description', 'curatorial_note', 'subtitle', 'summary'], input.description.trim() || null);
  setIfCol(
    ['cover_image_url', 'image_url', 'cover_image', 'image_path', 'cover_path'],
    input.cover_image_url || null
  );
  setIfCol(['is_featured', 'featured'], input.is_featured);
  setIfCol(['sort_order'], input.sort_order ?? null);

  const { error } = input.id
    ? await client.from('collections').update(payload).eq('id', input.id)
    : await client.from('collections').insert(payload);

  if (error) throw new Error(error.message);
}

export async function deleteCollectionAdmin(id: string): Promise<void> {
  const client = await requireAdminSession();
  const { error } = await client.from('collections').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
