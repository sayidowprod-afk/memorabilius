// Cadres du Grail Wall (choisis dans « Personnaliser ma galerie », enregistrés dans profiles.galerie_cadre ; null = cadre doré d'origine).
export const GALLERY_FRAMES = ['bois', 'noir', 'neon', 'chrome', 'musee', 'boitier'] as const
export type GalleryFrameId = typeof GALLERY_FRAMES[number]
export const isGalleryFrame = (v: unknown): v is GalleryFrameId => typeof v === 'string' && (GALLERY_FRAMES as readonly string[]).includes(v)

// Fond des cartes de la galerie (choisi dans « Personnaliser ma galerie », enregistré dans profiles.galerie_fond_cartes ; null = fond d'origine).
export const GALLERY_CARDBGS = ['minuit', 'carbone', 'velours', 'accent', 'bois', 'cuir', 'holo', 'pain_epice'] as const
export type GalleryCardBgId = typeof GALLERY_CARDBGS[number]
export const isGalleryCardBg = (v: unknown): v is GalleryCardBgId => typeof v === 'string' && (GALLERY_CARDBGS as readonly string[]).includes(v)
