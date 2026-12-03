// Un même composant est souvent présent plusieurs fois sur une page (versions mobile et ordinateur) : sans partage, chacun
// refait la même demande. `shared` ne lance la demande qu'une fois et redonne le même résultat pendant quelques secondes.
const cache = new Map<string, Promise<unknown>>()

export function shared<T>(key: string, run: () => PromiseLike<T>, keepMs = 5000): Promise<T> {
  const hit = cache.get(key) as Promise<T> | undefined
  if (hit) return hit
  const p = Promise.resolve(run())
  cache.set(key, p)
  const drop = () => { if (cache.get(key) === p) cache.delete(key) }
  p.then(() => setTimeout(drop, keepMs), drop) // un échec n'est pas gardé
  return p
}

export const forgetShared = (key: string) => { cache.delete(key) }
