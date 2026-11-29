'use client'
import { parsePrice } from '@/lib/marketplace'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  prixFacultatif: ['🏷️ Prix (facultatif)', '🏷️ Price (optional)', '🏷️ Preis (optional)', '🏷️ Precio (opcional)', '🏷️ Prezzo (facoltativo)'],
  prive: ['🔒 Privé', '🔒 Private', '🔒 Privat', '🔒 Privado', '🔒 Privato'],
  publicEtiquetteDePrix: ['Public : étiquette de prix sur la carte, la carte est marquée Vente/Trade.', 'Public: price label on the card, the card is marked For sale/Trade.', 'Öffentlich: Preisetikett auf der Karte, die Karte wird als Verkauf/Tausch markiert.', 'Público: etiqueta de precio en la carta, la carta se marca como Venta/Trade.', 'Pubblico: etichetta di prezzo sulla carta, la carta è segnata come Vendita/Trade.'],
  priveValeurEstimeeVisible: ['Privé : valeur estimée visible par toi seul, la carte n’est pas en vente.', 'Private: estimated value visible only to you, the card is not for sale.', 'Privat: geschätzter Wert nur für dich sichtbar, die Karte steht nicht zum Verkauf.', 'Privado: valor estimado visible solo para ti, la carta no está en venta.', 'Privato: valore stimato visibile solo a te, la carta non è in vendita.'],
  prixNonEnregistreEntre: ['Prix non enregistré : entre un nombre supérieur à 0 (ex : 25 ou 24,50).', 'Price not saved: enter a number greater than 0 (e.g. 25 or 24.50).', 'Preis nicht gespeichert: Gib eine Zahl größer als 0 ein (z. B. 25 oder 24,50).', 'Precio no guardado: introduce un número mayor que 0 (p. ej. 25 o 24,50).', 'Prezzo non salvato: inserisci un numero maggiore di 0 (es. 25 o 24,50).'],
})
type TFn = ReturnType<typeof useT>

// Champ « Prix » des formulaires Ajouter / Modifier une carte : toujours affiché, même si la carte n'est pas en vente.
//  - Public : prix affiché en étiquette sur la carte, la carte est marquée « Vente/Trade » ;
//  - Privé  : valeur estimée que toi seul vois (alimente tes statistiques), aucune étiquette.
// Un prix non valide (vide, négatif, zéro, pas un nombre) n'est pas enregistré et est signalé ici.
export default function PriceFormField({ value, onChange, isPublic, onPublicChange }: { value: string; onChange: (v: string) => void; isPublic: boolean; onPublicChange: (v: boolean) => void }) {
  const T = useT()
  const invalid = value.trim() !== '' && parsePrice(value) === null
  return (
    <div style={{ padding: '12px 14px', border: `2px solid ${isPublic ? '#003DA6' : '#d8dde8'}`, borderRadius: 10, background: isPublic ? '#f0f4ff' : 'transparent' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
        <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#003DA6', flex: 1 }}>{T('prixFacultatif')}</label>
        <div role="group" aria-label="Visibilité du prix" style={{ display: 'flex', border: '2px solid #003DA6' }}>
          {([[true, '🌐 Public'], [false, T('prive')]] as const).map(([k, label]) => (
            <button key={String(k)} type="button" aria-pressed={isPublic === k} onClick={() => onPublicChange(k)}
              style={{ padding: '5px 12px', border: 'none', fontWeight: 800, fontSize: 12, cursor: 'pointer', background: isPublic === k ? '#003DA6' : 'transparent', color: isPublic === k ? '#fff' : '#003DA6' }}>{label}</button>
          ))}
        </div>
      </div>
      <div style={{ position: 'relative' }}>
        <input
          type="text" inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} placeholder="ex : 25"
          style={{ width: '100%', padding: '8px 30px 8px 12px', borderRadius: 8, border: `1.5px solid ${invalid ? '#e74c3c' : '#b9c8ee'}`, fontSize: 13, outline: 'none', boxSizing: 'border-box' }}
        />
        <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#777' }}>€</span>
      </div>
      <div style={{ fontSize: 11, color: '#777', marginTop: 5 }}>
        {isPublic ? T('publicEtiquetteDePrix') : T('priveValeurEstimeeVisible')}
      </div>
      {invalid && (
        <div style={{ fontSize: 11, color: '#e74c3c', marginTop: 4 }}>
          {T('prixNonEnregistreEntre')}
        </div>
      )}
    </div>
  )
}
