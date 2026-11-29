// Pastille numérotée sur l'icône de l'app (PWA installée : Android, Windows, macOS, iOS 16.4+).
// Navigateur sans cette fonction, ou refus : on ne fait rien, sans erreur.
type BadgeNav = Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> }

export function setAppBadge(count: number) {
  if (typeof navigator === 'undefined') return
  const nav = navigator as BadgeNav
  try {
    if (count > 0 && nav.setAppBadge) void nav.setAppBadge(count).catch(() => {})
    else if (nav.clearAppBadge) void nav.clearAppBadge().catch(() => {})
  } catch { /* ignoré */ }
}
