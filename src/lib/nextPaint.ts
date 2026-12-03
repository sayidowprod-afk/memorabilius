// Laisse le navigateur AFFICHER la réaction à un appui avant un calcul lourd (recadrage, encodage d'une photo) : sans ça, l'écran restait figé
// tant que le calcul n'était pas fini. Filet de 120 ms si l'écran n'est pas dessiné (onglet masqué).
export const nextPaint = () => new Promise<void>(resolve => {
  const t = setTimeout(resolve, 120)
  requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); resolve() }, 0))
})
