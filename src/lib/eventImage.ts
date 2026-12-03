import { makeAvatar } from '@/lib/thumbnail'

// Affiche d'événement : réduite à 1600 px avant l'envoi (certaines pesaient plus de 1 Mo pour un affichage de 760 px au plus).
// Les GIF animés et les fichiers que la réduction n'allège pas sont envoyés tels quels.
export async function shrinkEventImage(file: File): Promise<File> {
  if (file.type === 'image/gif') return file
  const small = await makeAvatar(file, 1600)
  if (!small || small.size >= file.size) return file
  return new File([small], `${file.name.replace(/\.[^.]*$/, '')}.${small.type === 'image/png' ? 'png' : 'jpg'}`, { type: small.type })
}
