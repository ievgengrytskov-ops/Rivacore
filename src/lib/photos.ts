import type { ImageMetadata } from 'astro';
const strip = (m: Record<string, { default: ImageMetadata }>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.split('/').pop()!.replace(/\.\w+$/, ''), v.default]));
const photos = strip(import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.{jpg,png}', { eager: true }));
const logos = strip(import.meta.glob<{ default: ImageMetadata }>('../assets/logos/*.png', { eager: true }));
const get = (set: Record<string, ImageMetadata>, id: string) => { const f = set[id]; if (!f) throw new Error(`Image not found: ${id}`); return f; };
export const photo = (id: string) => get(photos, id);
export const logo = (id: string) => get(logos, id);
