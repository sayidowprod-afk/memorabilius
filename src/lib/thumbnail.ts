// Miniature d'une carte pour la grille de la galerie : ~520 px sur le grand côté, JPEG, environ 40 à 60 Ko (la photo complète fait ~150 Ko).
// Créée à l'ajout (ajout d'une carte, ajout en lot, remplacement de photo) et stockée à côté de la photo : la grille charge ces miniatures
// (2 à 4 fois plus légères) pendant que le viewer garde la photo complète. Aucune transformation facturée.
export const THUMB_MAX = 520
export const THUMB_QUALITY = 0.8

export async function makeThumb(source: Blob, max = THUMB_MAX, quality = THUMB_QUALITY): Promise<Blob | null> {
  try {
    const bmp = await createImageBitmap(source)
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k))
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    c.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
    bmp.close?.()
    const blob = await new Promise<Blob | null>(res => c.toBlob(b => res(b), 'image/jpeg', quality))
    c.width = c.height = 0
    return blob
  } catch { return null }
}

// Photo de profil ou d'équipe : réduite à 512 px avant l'envoi (elle s'affiche en petit rond ; certaines pesaient 2 Mo).
// JPEG (lu partout, y compris par les images générées côté serveur) ; PNG seulement si la photo a des zones transparentes.
export async function makeAvatar(file: File, max = 512): Promise<File | null> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
    const x = c.getContext('2d')!
    x.drawImage(bmp, 0, 0, c.width, c.height)
    bmp.close?.()
    const px = x.getImageData(0, 0, c.width, c.height).data
    let alpha = false
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { alpha = true; break }
    const blob = await new Promise<Blob | null>(res => c.toBlob(b => res(b), alpha ? 'image/png' : 'image/jpeg', 0.85))
    c.width = c.height = 0
    if (!blob) return null
    const ext = blob.type === 'image/png' ? 'png' : 'jpg'
    return new File([blob], `avatar.${ext}`, { type: blob.type })
  } catch { return null }
}
