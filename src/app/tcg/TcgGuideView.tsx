'use client'
import Link from 'next/link'
import { TCG_GAMES, TCG_CONDITIONS } from '@/lib/tcgGames'
import { makeUseT } from '@/lib/i18nFeature'

const useT = makeUseT({
  title: ['🎴 Guide des cartes à jouer (TCG)', '🎴 Trading card game (TCG) guide', '🎴 Leitfaden für Sammelkartenspiele (TCG)', '🎴 Guía de juegos de cartas (TCG)', '🎴 Guida ai giochi di carte (TCG)'],
  intro: ['Memorabilius accueille les cartes à jouer à côté des cartes de sport. Dans « Paramètres », règle « Je collectionne » sur TCG ou Les deux, puis ajoute tes cartes : chaque jeu a ses propres champs.', 'Memorabilius hosts trading card games alongside sports cards. In “Settings”, set “I collect” to TCG or Both, then add your cards: each game has its own fields.', 'Memorabilius bietet Sammelkartenspiele neben Sportkarten. Stelle in den „Einstellungen“ „Ich sammle“ auf TCG oder Beides und füge dann deine Karten hinzu: Jedes Spiel hat eigene Felder.', 'Memorabilius acoge los juegos de cartas junto a las cartas deportivas. En «Ajustes», pon «Colecciono» en TCG o Ambos y añade tus cartas: cada juego tiene sus propios campos.', 'Memorabilius ospita i giochi di carte accanto alle carte sportive. In «Impostazioni», imposta «Colleziono» su TCG o Entrambi, poi aggiungi le tue carte: ogni gioco ha i suoi campi.'],
  games: ['Les jeux pris en charge', 'Supported games', 'Unterstützte Spiele', 'Juegos compatibles', 'Giochi supportati'],
  gameLine: [': numéro du type « {hint} », raretés : {rar}…', ': number like “{hint}”, rarities: {rar}…', ': Nummer im Format „{hint}“, Seltenheiten: {rar}…', ': número del tipo «{hint}», rarezas: {rar}…', ': numero del tipo «{hint}», rarità: {rar}…'],
  autoSearch: [' Recherche automatique de la carte et prix en euros.', ' Automatic card search and prices in euros.', ' Automatische Kartensuche und Preise in Euro.', ' Búsqueda automática de la carta y precios en euros.', ' Ricerca automatica della carta e prezzi in euro.'],
  add30: ['Ajouter une carte en 30 secondes', 'Add a card in 30 seconds', 'Eine Karte in 30 Sekunden hinzufügen', 'Añadir una carta en 30 segundos', 'Aggiungere una carta in 30 secondi'],
  step1: ['Choisis le type de carte (Pokémon, Magic…).', 'Choose the card type (Pokémon, Magic…).', 'Wähle den Kartentyp (Pokémon, Magic…).', 'Elige el tipo de carta (Pokémon, Magic…).', 'Scegli il tipo di carta (Pokémon, Magic…).'],
  step2: ['Tape le nom puis « Rechercher la carte » : l’extension, le numéro, la rareté, l’année et le prix se remplissent tout seuls. Pour Yu-Gi-Oh!, Lorcana et One Piece, remplis les champs à la main ou prends la carte en photo avec le scan IA.', 'Type the name then “Search the card”: the set, number, rarity, year and price fill in on their own. For Yu-Gi-Oh!, Lorcana and One Piece, fill in the fields by hand or photograph the card with the AI scan.', 'Gib den Namen ein und tippe auf „Karte suchen“: Erweiterung, Nummer, Seltenheit, Jahr und Preis werden automatisch ausgefüllt. Bei Yu-Gi-Oh!, Lorcana und One Piece füllst du die Felder von Hand aus oder fotografierst die Karte mit dem KI-Scan.', 'Escribe el nombre y pulsa «Buscar la carta»: la expansión, el número, la rareza, el año y el precio se rellenan solos. Para Yu-Gi-Oh!, Lorcana y One Piece, rellena los campos a mano o fotografía la carta con el escáner IA.', 'Digita il nome e premi «Cerca la carta»: espansione, numero, rarità, anno e prezzo si compilano da soli. Per Yu-Gi-Oh!, Lorcana e One Piece, compila i campi a mano o fotografa la carta con la scansione IA.'],
  step3: ['Indique la langue, la finition (Normale, Reverse, Holo, Foil…), l’édition et l’état.', 'Enter the language, finish (Normal, Reverse, Holo, Foil…), edition and condition.', 'Gib Sprache, Ausführung (Normal, Reverse, Holo, Foil…), Edition und Zustand an.', 'Indica el idioma, el acabado (Normal, Reverse, Holo, Foil…), la edición y el estado.', 'Indica la lingua, la finitura (Normale, Reverse, Holo, Foil…), l’edizione e le condizioni.'],
  conditions: ['Les états (échelle Cardmarket)', 'Conditions (Cardmarket scale)', 'Zustände (Cardmarket-Skala)', 'Estados (escala Cardmarket)', 'Condizioni (scala Cardmarket)'],
  MT: ['Mint : état parfait, comme sortie du booster.', 'Mint: perfect condition, as if fresh from the booster.', 'Mint: perfekter Zustand, wie frisch aus dem Booster.', 'Mint: estado perfecto, como recién salida del sobre.', 'Mint: condizioni perfette, come appena uscita dalla bustina.'],
  NM: ['Near Mint : quasi neuve, défauts à peine visibles.', 'Near Mint: almost new, barely visible flaws.', 'Near Mint: fast neu, kaum sichtbare Mängel.', 'Near Mint: casi nueva, defectos apenas visibles.', 'Near Mint: quasi nuova, difetti appena visibili.'],
  EX: ['Excellent : légères marques sur les bords ou la surface.', 'Excellent: light marks on the edges or surface.', 'Excellent: leichte Spuren an den Rändern oder der Oberfläche.', 'Excellent: ligeras marcas en los bordes o la superficie.', 'Excellent: lievi segni sui bordi o sulla superficie.'],
  GD: ['Good : usure visible mais carte propre.', 'Good: visible wear but a clean card.', 'Good: sichtbare Abnutzung, aber saubere Karte.', 'Good: desgaste visible pero carta limpia.', 'Good: usura visibile ma carta pulita.'],
  LP: ['Light Played : usure nette, pliures légères.', 'Light Played: clear wear, light creases.', 'Light Played: deutliche Abnutzung, leichte Knicke.', 'Light Played: desgaste claro, ligeras arrugas.', 'Light Played: usura netta, lievi piegature.'],
  PL: ['Played : très joueuse, marques importantes.', 'Played: heavily played, significant marks.', 'Played: stark bespielt, deutliche Spuren.', 'Played: muy jugada, marcas importantes.', 'Played: molto giocata, segni importanti.'],
  PO: ['Poor : abîmée, pliée ou tachée.', 'Poor: damaged, bent or stained.', 'Poor: beschädigt, geknickt oder fleckig.', 'Poor: dañada, doblada o manchada.', 'Poor: rovinata, piegata o macchiata.'],
  grading: ['Gradation', 'Grading', 'Gradierung', 'Gradación', 'Gradazione'],
  gradingText: ['Une carte expertisée (PSA, PCA, CGC, BGS…) se déclare dans le champ « Gradation » avec sa note, par exemple « PSA 10 », et le numéro de certificat. Une carte non expertisée reste « Raw ».', 'A graded card (PSA, PCA, CGC, BGS…) is declared in the “Grading” field with its grade, for example “PSA 10”, and the certificate number. An ungraded card stays “Raw”.', 'Eine bewertete Karte (PSA, PCA, CGC, BGS…) wird im Feld „Gradierung“ mit ihrer Note angegeben, zum Beispiel „PSA 10“, sowie mit der Zertifikatsnummer. Eine nicht bewertete Karte bleibt „Raw“.', 'Una carta gradada (PSA, PCA, CGC, BGS…) se declara en el campo «Gradación» con su nota, por ejemplo «PSA 10», y el número de certificado. Una carta sin gradar sigue siendo «Raw».', 'Una carta gradata (PSA, PCA, CGC, BGS…) si dichiara nel campo «Gradazione» con il suo voto, ad esempio «PSA 10», e il numero di certificato. Una carta non gradata resta «Raw».'],
  prices: ['Prix', 'Prices', 'Preise', 'Precios', 'Prezzi'],
  pricesText: ['Les prix affichés viennent de Cardmarket pour Pokémon (via TCGdex) et de Scryfall pour Magic. Ils sont indicatifs et mis à jour une fois par jour. Une version Holo ou Foil utilise le prix correspondant.', 'Prices shown come from Cardmarket for Pokémon (via TCGdex) and Scryfall for Magic. They are indicative and updated once a day. A Holo or Foil version uses the matching price.', 'Die angezeigten Preise stammen von Cardmarket für Pokémon (über TCGdex) und von Scryfall für Magic. Sie sind unverbindlich und werden einmal täglich aktualisiert. Eine Holo- oder Foil-Version verwendet den entsprechenden Preis.', 'Los precios mostrados proceden de Cardmarket para Pokémon (vía TCGdex) y de Scryfall para Magic. Son orientativos y se actualizan una vez al día. Una versión Holo o Foil usa el precio correspondiente.', 'I prezzi mostrati provengono da Cardmarket per Pokémon (tramite TCGdex) e da Scryfall per Magic. Sono indicativi e aggiornati una volta al giorno. Una versione Holo o Foil usa il prezzo corrispondente.'],
  decks: ['Mes decks', 'My decks', 'Meine Decks', 'Mis mazos', 'I miei mazzi'],
  decksBefore: ['Colle la liste d’un deck sur la page', 'Paste a deck list on the', 'Füge die Liste eines Decks auf der Seite', 'Pega la lista de un mazo en la página', 'Incolla la lista di un mazzo nella pagina'],
  decksAfter: [' : le site la compare avec les cartes de ta galerie et indique combien de cartes il te manque, avec la liste à copier pour la chercher ou l’échanger.', ' page: the site compares it with the cards in your gallery and tells you how many cards you are missing, with a list to copy to look for or trade them.', ' ein: Die Seite vergleicht sie mit den Karten deiner Galerie und zeigt, wie viele Karten dir fehlen, mit einer Liste zum Kopieren, um sie zu suchen oder zu tauschen.', ': el sitio la compara con las cartas de tu galería e indica cuántas cartas te faltan, con la lista para copiar y buscarlas o intercambiarlas.', ': il sito la confronta con le carte della tua galleria e indica quante carte ti mancano, con la lista da copiare per cercarle o scambiarle.'],
  progress: ['Progression par extension', 'Progress by set', 'Fortschritt pro Erweiterung', 'Progreso por expansión', 'Progresso per espansione'],
  progressText: ['Dans ta galerie, le filtre TCG affiche, pour chaque extension Pokémon, combien de cartes tu possèdes sur le total officiel.', 'In your gallery, the TCG filter shows, for each Pokémon set, how many cards you own out of the official total.', 'In deiner Galerie zeigt der TCG-Filter für jede Pokémon-Erweiterung, wie viele Karten du vom offiziellen Gesamtumfang besitzt.', 'En tu galería, el filtro TCG muestra, para cada expansión de Pokémon, cuántas cartas tienes del total oficial.', 'Nella tua galleria, il filtro TCG mostra, per ogni espansione Pokémon, quante carte possiedi sul totale ufficiale.'],
  settings: ['→ Régler « Je collectionne »', '→ Set “I collect”', '→ „Ich sammle“ einstellen', '→ Ajustar «Colecciono»', '→ Imposta «Colleziono»'],
})

export default function TcgGuideView() {
  const T = useT()
  const h2: React.CSSProperties = { fontSize: 20, fontWeight: 900, margin: '28px 0 10px' }
  return (
    <main style={{ maxWidth: 820, margin: '0 auto', padding: '24px 16px 60px', lineHeight: 1.6 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>{T('title')}</h1>
      <p>{T('intro')}</p>

      <h2 style={h2}>{T('games')}</h2>
      <ul>
        {TCG_GAMES.map(g => <li key={g.id}><strong>{g.emoji} {g.label}</strong>{T('gameLine', { hint: g.numberHint, rar: g.rarities.slice(0, 6).join(', ') })}{g.source ? T('autoSearch') : ''}</li>)}
      </ul>

      <h2 style={h2}>{T('add30')}</h2>
      <ol>
        <li>{T('step1')}</li>
        <li>{T('step2')}</li>
        <li>{T('step3')}</li>
      </ol>

      <h2 style={h2}>{T('conditions')}</h2>
      <ul>{TCG_CONDITIONS.map(c => <li key={c}><strong>{c}</strong> : {T(c as 'MT' | 'NM' | 'EX' | 'GD' | 'LP' | 'PL' | 'PO')}</li>)}</ul>

      <h2 style={h2}>{T('grading')}</h2>
      <p>{T('gradingText')}</p>

      <h2 style={h2}>{T('prices')}</h2>
      <p>{T('pricesText')}</p>

      <h2 style={h2}>{T('decks')}</h2>
      <p>{T('decksBefore')} <Link href="/decks" style={{ fontWeight: 800 }}>{T('decks')}</Link>{T('decksAfter')}</p>

      <h2 style={h2}>{T('progress')}</h2>
      <p>{T('progressText')}</p>

      <p style={{ marginTop: 28 }}><Link href="/parametres" style={{ fontWeight: 800 }}>{T('settings')}</Link></p>
    </main>
  )
}
