export type AvailabilityStatus = 'available' | 'sold' | 'reserved' | 'not_for_sale';

export type EnquiryType = 'artwork' | 'commission' | 'general';

export type EnquiryStatus = 'new' | 'in_review' | 'replied' | 'archived';

export interface Collection {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image_url: string | null;
  is_published: boolean;
  display_order: number | null;
  created_at: string | null;
  isPlaceholder?: boolean;
  raw?: Record<string, unknown>;
}

export interface Artwork {
  id: string;
  title: string;
  slug: string;
  collection_id: string | null;
  collection_title?: string | null;
  image_url: string | null;
  additional_images: string[];
  medium: string | null;
  dimensions: string | null;
  year: string | number | null;
  price: number | string | null;
  currency: string | null;
  description: string | null;
  availability: AvailabilityStatus;
  is_published: boolean;
  featured: boolean;
  created_at: string | null;
  isPlaceholder?: boolean;
  placeholderLabel?: string;
  raw?: Record<string, unknown>;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  enquiry_type: string;
  artwork_id: string | null;
  artwork_title: string | null;
  message: string;
  status: string;
  created_at: string | null;
  raw?: Record<string, unknown>;
}

export interface TableSchemaInfo {
  columns: string[];
  required: string[];
  enums: Record<string, string[]>;
  source: 'openapi' | 'rows' | 'uninspected';
}

export interface SchemaInspectionResult {
  artworks: TableSchemaInfo;
  collections: TableSchemaInfo;
  enquiries: TableSchemaInfo;
}

export interface ArtworkSaveInput {
  id?: string;
  title: string;
  slug?: string;
  collection_id: string | null;
  image_url: string | null;
  additional_images?: string[];
  medium: string;
  dimensions: string;
  year: string;
  price: string;
  currency?: string;
  description: string;
  availability: AvailabilityStatus;
  is_published: boolean;
  featured: boolean;
}

export interface CollectionSaveInput {
  id?: string;
  title: string;
  slug?: string;
  description: string;
  cover_image_url: string | null;
  is_published: boolean;
  display_order?: number | null;
}

export interface EnquirySubmitInput {
  name: string;
  email: string;
  phone?: string;
  enquiry_type: EnquiryType;
  artwork_id?: string | null;
  artwork_title?: string | null;
  message: string;
}
