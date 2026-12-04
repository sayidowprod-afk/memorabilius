// Copies RÉDUITES des têtes de bobbleheads (240 px de haut), faites sur ce PC à partir des images existantes : rien n'est redessiné.
// Les originaux ne sont pas touchés. À relancer après de nouvelles têtes : node scripts/bobble-mini.mjs (seules les nouvelles sont traitées).
import fs from 'fs'
import sharp from 'sharp'

const HAUT = 240
let faites = 0, avant = 0, apres = 0
for (const dir of ['public/bobbleheads', 'public/bobbleheads/mlb', 'public/bobbleheads/nfl']) {
  const { players } = JSON.parse(fs.readFileSync(`${dir}/live.json`, 'utf8'))
  fs.mkdirSync(`${dir}/mini`, { recursive: true })
  const liste = `${dir}/mini/index.json`
  const ancien = fs.existsSync(liste) ? JSON.parse(fs.readFileSync(liste, 'utf8')) : {}
  const index = {}   // identifiant -> [version de l'original, largeur de la copie, largeur de l'original]
  for (const [id, p] of Object.entries(players)) {
    const source = `${dir}/${id}-head.webp`, copie = `${dir}/mini/${id}-head.webp`
    if (!fs.existsSync(source)) continue
    if (ancien[id]?.[0] !== p.v || !fs.existsSync(copie)) {
      const { width } = await sharp(source).metadata()
      const r = await sharp(source).resize({ height: HAUT, withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(copie)
      index[id] = [p.v, r.width, width]; faites++
    } else index[id] = ancien[id]
    avant += fs.statSync(source).size; apres += fs.statSync(copie).size
  }
  fs.writeFileSync(liste, JSON.stringify(index))
}
console.log(`${faites} copies faites · originaux ${(avant / 1048576).toFixed(1)} Mo · copies ${(apres / 1048576).toFixed(1)} Mo`)
