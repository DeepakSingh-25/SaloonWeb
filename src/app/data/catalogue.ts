export interface BeautyService {
  id: string;
  name: string;
  category: string;
  group: string;
  price: number;
  duration: number;
  /** Ready-to-use image address. */
  image: string;
  alt: string;
  description: string;
  detail: string;
  benefits: string[];
  steps: string[];
  featured: boolean;
}

export interface BeautyProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  size: string;
  /** Ready-to-use image address. */
  image: string;
  description: string;
}

export interface GalleryPhotograph {
  id: string;
  title: string;
  category: string;
  source: string;
  alt: string;
  tall: boolean;
}

/** Uploaded photos live in the database and start with "u-"; the rest ship with the website. */
export function imageUrl(key: string): string {
  return key.startsWith('u-') ? `/api/images/${key}` : `assets/images/${key}`;
}

export function uniqueValues(values: string[]): string[] {
  return [...new Set(values)];
}
