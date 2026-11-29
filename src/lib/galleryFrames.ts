// Cadres du Grail Wall (choisis dans « Personnaliser ma galerie », enregistrés dans profiles.galerie_cadre ; null = cadre doré d'origine).
export const GALLERY_FRAMES = ['bois', 'noir', 'neon', 'chrome', 'musee', 'boitier'] as const
export type GalleryFrameId = typeof GALLERY_FRAMES[number]
export const isGalleryFrame = (v: unknown): v is GalleryFrameId => typeof v === 'string' && (GALLERY_FRAMES as readonly string[]).includes(v)
