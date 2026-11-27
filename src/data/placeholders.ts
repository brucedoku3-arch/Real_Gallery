import type { Artwork, Collection } from '../types/gallery';

export const PLACEHOLDER_STUDIO_IMAGE =
  '/src/assets/images/artist_studio_placeholder_1795783719950.jpg';

export const PLACEHOLDER_COLLECTIONS: Collection[] = [
  {
    id: 'placeholder-collection-01',
    title: 'Illustrative Exhibition I — Earth & Matter',
    slug: 'illustrative-exhibition-earth-and-matter',
    description:
      'Illustrative placeholder exhibition description: Curatorial text and verified works for this series will appear once supplied and published by Kojo Appiah Oppong.',
    cover_image_url: '/src/assets/images/hero_gallery_work_1795783718598.jpg',
    is_featured: true,
    sort_order: 1,
    created_at: null,
    isPlaceholder: true,
  },
  {
    id: 'placeholder-collection-02',
    title: 'Illustrative Exhibition II — Horizon & Relief',
    slug: 'illustrative-exhibition-horizon-and-relief',
    description:
      'Illustrative placeholder exhibition description: Curatorial text and verified works for this series will appear once supplied and published by Kojo Appiah Oppong.',
    cover_image_url: '/src/assets/images/placeholder_work_indigo_1795783719426.jpg',
    is_featured: true,
    sort_order: 2,
    created_at: null,
    isPlaceholder: true,
  },
];

export const PLACEHOLDER_ARTWORKS: Artwork[] = [
  {
    id: 'placeholder-plate-01',
    title: 'Illustrative Study I',
    slug: 'illustrative-study-i',
    collection_id: 'placeholder-collection-01',
    collection_title: 'Illustrative Exhibition I — Earth & Matter',
    image_url: '/src/assets/images/hero_gallery_work_1795783718598.jpg',
    additional_images: [],
    medium: 'Illustrative placeholder — medium pending',
    dimensions: 'Dimensions pending',
    year: 'Year pending',
    price: null,
    currency: null,
    description:
      'Illustrative placeholder plate shown for layout preview only. This is not a verified artwork by Kojo Appiah Oppong.',
    artist_note: null,
    availability: 'available',
    is_published: true,
    featured: true,
    created_at: null,
    isPlaceholder: true,
    placeholderLabel: 'Illustrative placeholder plate — not a verified work by Kojo Appiah Oppong',
  },
  {
    id: 'placeholder-plate-02',
    title: 'Illustrative Study II',
    slug: 'illustrative-study-ii',
    collection_id: 'placeholder-collection-01',
    collection_title: 'Illustrative Exhibition I — Earth & Matter',
    image_url: '/src/assets/images/placeholder_work_earth_1795783718586.jpg',
    additional_images: [],
    medium: 'Illustrative placeholder — medium pending',
    dimensions: 'Dimensions pending',
    year: 'Year pending',
    price: null,
    currency: null,
    description:
      'Illustrative placeholder plate shown for layout preview only. This is not a verified artwork by Kojo Appiah Oppong.',
    artist_note: null,
    availability: 'available',
    is_published: true,
    featured: true,
    created_at: null,
    isPlaceholder: true,
    placeholderLabel: 'Illustrative placeholder plate — not a verified work by Kojo Appiah Oppong',
  },
  {
    id: 'placeholder-plate-03',
    title: 'Illustrative Study III',
    slug: 'illustrative-study-iii',
    collection_id: 'placeholder-collection-02',
    collection_title: 'Illustrative Exhibition II — Horizon & Relief',
    image_url: '/src/assets/images/placeholder_work_indigo_1795783719426.jpg',
    additional_images: [],
    medium: 'Illustrative placeholder — medium pending',
    dimensions: 'Dimensions pending',
    year: 'Year pending',
    price: null,
    currency: null,
    description:
      'Illustrative placeholder plate shown for layout preview only. This is not a verified artwork by Kojo Appiah Oppong.',
    artist_note: null,
    availability: 'reserved',
    is_published: true,
    featured: true,
    created_at: null,
    isPlaceholder: true,
    placeholderLabel: 'Illustrative placeholder plate — not a verified work by Kojo Appiah Oppong',
  },
  {
    id: 'placeholder-plate-04',
    title: 'Illustrative Study IV',
    slug: 'illustrative-study-iv',
    collection_id: 'placeholder-collection-02',
    collection_title: 'Illustrative Exhibition II — Horizon & Relief',
    image_url: '/src/assets/images/placeholder_work_relief_1795783720430.jpg',
    additional_images: [],
    medium: 'Illustrative placeholder — medium pending',
    dimensions: 'Dimensions pending',
    year: 'Year pending',
    price: null,
    currency: null,
    description:
      'Illustrative placeholder plate shown for layout preview only. This is not a verified artwork by Kojo Appiah Oppong.',
    artist_note: null,
    availability: 'not_for_sale',
    is_published: true,
    featured: false,
    created_at: null,
    isPlaceholder: true,
    placeholderLabel: 'Illustrative placeholder plate — not a verified work by Kojo Appiah Oppong',
  },
];

export const PLACEHOLDER_BIOGRAPHY = {
  notice: 'Placeholder Biography — Pending Approved Text from Kojo Appiah Oppong',
  paragraphs: [
    'This monograph holds clearly marked placeholder text until Kojo Appiah Oppong supplies his approved artist biography, studio chronology, and curatorial notes.',
    'All published biographical details, artist statements, exhibition records, and institutional credentials will appear here once verified by the artist.',
  ],
  philosophyPlaceholder:
    'Placeholder section reserved for Kojo Appiah Oppong’s approved statement on materiality, visual inquiry, and studio practice.',
  practicePlaceholder:
    'Placeholder section reserved for details on studio processes, pigments, substrates, and ongoing bodies of work.',
};
