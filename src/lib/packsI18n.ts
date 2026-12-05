'use client'
// Textes des packs (fenêtre d'ouverture, « Mes cartes tirées », échange de doublons, affiche) dans les 5 langues.
import { makeUseT, translate, type Tr, type Vars } from '@/lib/i18nFeature'
import type { Lang } from '@/lib/LangContext'
import type { Rarity } from '@/lib/packs'

const P = {
  // général
  close: ['Fermer', 'Close', 'Schließen', 'Cerrar', 'Chiudi'],
  login: ['Se connecter', 'Log in', 'Anmelden', 'Iniciar sesión', 'Accedi'],
  loginToOpen: ['Connecte-toi pour ouvrir tes packs.', 'Log in to open your packs.', 'Melde dich an, um deine Packs zu öffnen.', 'Inicia sesión para abrir tus sobres.', 'Accedi per aprire i tuoi pacchetti.'],
  loadingDots: ['Chargement…', 'Loading…', 'Wird geladen…', 'Cargando…', 'Caricamento…'],
  anon: ['Un collectionneur', 'A collector', 'Ein Sammler', 'Un coleccionista', 'Un collezionista'],
  posterShareTitle: ['Mon tirage sur Memorabilius', 'My draw on Memorabilius', 'Meine Ziehung auf Memorabilius', 'Mi tirada en Memorabilius', 'La mia estrazione su Memorabilius'],
  loadFail: ['Chargement impossible (erreur {n})', 'Could not load (error {n})', 'Laden nicht möglich (Fehler {n})', 'No se pudo cargar (error {n})', 'Caricamento impossibile (errore {n})'],
  netFail: ['Connexion impossible. Vérifie ton réseau et réessaie.', 'Cannot connect. Check your network and try again.', 'Verbindung nicht möglich. Prüfe dein Netzwerk und versuche es erneut.', 'No se puede conectar. Comprueba tu red e inténtalo de nuevo.', 'Impossibile connettersi. Controlla la rete e riprova.'],
  drawFail: ['Le tirage a échoué', 'The draw failed', 'Die Ziehung ist fehlgeschlagen', 'La tirada ha fallado', 'L’estrazione non è riuscita'],
  // fenêtre d'ouverture
  soundOff: ['Couper le son', 'Mute', 'Ton ausschalten', 'Silenciar', 'Disattiva audio'],
  soundOn: ['Activer le son', 'Turn sound on', 'Ton einschalten', 'Activar el sonido', 'Attiva audio'],
  coming: ['Ton pack arrive…', 'Your pack is coming…', 'Dein Pack kommt…', 'Tu sobre llega…', 'Il tuo pacchetto sta arrivando…'],
  weekend: ['⚡ Week-end bonus : un pack toutes les {n} min', '⚡ Bonus weekend: a pack every {n} min', '⚡ Bonus-Wochenende: alle {n} Min. ein Pack', '⚡ Fin de semana bonus: un sobre cada {n} min', '⚡ Weekend bonus: un pacchetto ogni {n} min'],
  pipsAria: ['{a} packs en réserve sur {b}', '{a} packs in stock out of {b}', '{a} Packs auf Vorrat von {b}', '{a} sobres en reserva de {b}', '{a} pacchetti di scorta su {b}'],
  nextIn: [' · prochain dans {t}', ' · next in {t}', ' · nächstes in {t}', ' · próximo en {t}', ' · prossimo tra {t}'],
  openAria: ['Ouvrir le pack', 'Open the pack', 'Das Pack öffnen', 'Abrir el sobre', 'Apri il pacchetto'],
  slide: ['Glisse pour trancher →', 'Swipe to slice →', 'Wische zum Aufschneiden →', 'Desliza para cortar →', 'Scorri per tagliare →'],
  hourPack: ['Pack de l’heure', 'Hourly pack', 'Stunden-Pack', 'Sobre de la hora', 'Pacchetto dell’ora'],
  captionIdle: ['Glisse sur le haut du pack, ou touche-le', 'Swipe across the top of the pack, or tap it', 'Wische über den oberen Rand des Packs oder tippe darauf', 'Desliza por la parte superior del sobre, o tócalo', 'Scorri sulla parte alta del pacchetto, oppure toccalo'],
  noStock: ['Plus de pack en réserve', 'No pack in stock', 'Kein Pack mehr auf Vorrat', 'No quedan sobres en reserva', 'Nessun pacchetto di scorta'],
  nextArrives: ['Le prochain arrive dans {t}', 'The next one arrives in {t}', 'Das nächste kommt in {t}', 'El próximo llega en {t}', 'Il prossimo arriva tra {t}'],
  devMode: ['Mode test local : packs illimités', 'Local test mode: unlimited packs', 'Lokaler Testmodus: unbegrenzte Packs', 'Modo de prueba local: sobres ilimitados', 'Modalità di test locale: pacchetti illimitati'],
  nextCard: ['Carte suivante', 'Next card', 'Nächste Karte', 'Carta siguiente', 'Carta successiva'],
  flipCard: ['Retourner la carte', 'Flip the card', 'Karte umdrehen', 'Dar la vuelta a la carta', 'Gira la carta'],
  isNew: ['NOUVEAU', 'NEW', 'NEU', 'NUEVA', 'NUOVA'],
  inWish: ['★ En wishlist', '★ In wishlist', '★ In der Wunschliste', '★ En la wishlist', '★ In wishlist'],
  wish: ['☆ Wishlist', '☆ Wishlist', '☆ Wunschliste', '☆ Wishlist', '☆ Wishlist'],
  seeSet: ['Voir le set', 'View the set', 'Set ansehen', 'Ver el set', 'Vedi il set'],
  photoCredit: ['Photo : {c}', 'Photo: {c}', 'Foto: {c}', 'Foto: {c}', 'Foto: {c}'],
  hintSummary: ['Lance la carte pour voir le résumé', 'Throw the card to see the summary', 'Wirf die Karte weg, um die Zusammenfassung zu sehen', 'Lanza la carta para ver el resumen', 'Lancia la carta per vedere il riepilogo'],
  hintNext: ['Lance la carte pour voir la suivante', 'Throw the card to see the next one', 'Wirf die Karte weg, um die nächste zu sehen', 'Lanza la carta para ver la siguiente', 'Lancia la carta per vedere la prossima'],
  hintFlip: ['Touche ou tire la carte pour la retourner', 'Tap or pull the card to flip it', 'Tippe auf die Karte oder ziehe sie, um sie umzudrehen', 'Toca o tira de la carta para darle la vuelta', 'Tocca o trascina la carta per girarla'],
  seeAll: ['Tout voir d’un coup', 'See everything at once', 'Alles auf einmal ansehen', 'Verlo todo de una vez', 'Vedi tutto in una volta'],
  whatDraw: ['Quel tirage !', 'What a draw!', 'Was für eine Ziehung!', '¡Qué tirada!', 'Che estrazione!'],
  yourDraw: ['Ton tirage', 'Your draw', 'Deine Ziehung', 'Tu tirada', 'La tua estrazione'],
  nextPack: ['Pack suivant', 'Next pack', 'Nächstes Pack', 'Siguiente sobre', 'Pacchetto successivo'],
  pity: ['Garantie déclenchée : après {n} packs sans carte épique, celle-ci était assurée.', 'Guarantee triggered: after {n} packs without an epic card, this one was assured.', 'Garantie ausgelöst: Nach {n} Packs ohne epische Karte war diese sicher.', 'Garantía activada: tras {n} sobres sin carta épica, esta estaba asegurada.', 'Garanzia attivata: dopo {n} pacchetti senza carta epica, questa era assicurata.'],
  creating: ['Création…', 'Creating…', 'Wird erstellt…', 'Creando…', 'Creazione…'],
  sharePoster: ['Partager l’affiche', 'Share the poster', 'Poster teilen', 'Compartir el póster', 'Condividi il poster'],
  touchDetail: ['Touche une carte pour voir son détail', 'Tap a card to see its details', 'Tippe auf eine Karte, um ihre Details zu sehen', 'Toca una carta para ver su detalle', 'Tocca una carta per vedere i dettagli'],
  myCards: ['🗂 Mes cartes', '🗂 My cards', '🗂 Meine Karten', '🗂 Mis cartas', '🗂 Le mie carte'],
  dupes: ['⇄ Doublons', '⇄ Duplicates', '⇄ Dubletten', '⇄ Duplicados', '⇄ Doppioni'],
  oddsBtn: ['% Probas', '% Odds', '% Chancen', '% Probabilidades', '% Probabilità'],
  oddsTitle: ['Les probabilités', 'The odds', 'Die Wahrscheinlichkeiten', 'Las probabilidades', 'Le probabilità'],
  oddsIntro: ['Chance d’avoir au moins une carte de cette rareté dans un pack. Un tirage est toujours au hasard, sans influence de ton compte.', 'Chance of getting at least one card of this rarity in a pack. A draw is always random, with no influence from your account.', 'Chance, in einem Pack mindestens eine Karte dieser Seltenheit zu bekommen. Eine Ziehung ist immer zufällig, ohne Einfluss deines Kontos.', 'Probabilidad de conseguir al menos una carta de esta rareza en un sobre. Una tirada es siempre al azar, sin influencia de tu cuenta.', 'Probabilità di ottenere almeno una carta di questa rarità in un pacchetto. Un’estrazione è sempre casuale, senza influenza del tuo account.'],
  oddsOne: ['1 pack sur {n}', '1 pack in {n}', '1 Pack von {n}', '1 sobre de cada {n}', '1 pacchetto su {n}'],
  oddsPack: ['Un pack = {n} cartes : au moins 2 communes, au moins 1 rare ou mieux, et jamais deux fois le même joueur.', 'One pack = {n} cards: at least 2 commons, at least 1 rare or better, and never the same player twice.', 'Ein Pack = {n} Karten: mindestens 2 gewöhnliche, mindestens 1 seltene oder besser, und nie zweimal derselbe Spieler.', 'Un sobre = {n} cartas: al menos 2 comunes, al menos 1 rara o mejor, y nunca dos veces el mismo jugador.', 'Un pacchetto = {n} carte: almeno 2 comuni, almeno 1 rara o migliore, e mai due volte lo stesso giocatore.'],
  oddsCards: ['{n} cartes', '{n} cards', '{n} Karten', '{n} cartas', '{n} carte'],
  odds1: ['Chaque pack contient au moins {a} à {b} cartes communes, au moins 1 carte rare ou mieux mais jamais plus d’1 rare, 1 épique et 1 légendaire, et jamais deux fois le même joueur.', 'Each pack contains at least {a} to {b} common cards, at least 1 rare card or better but never more than 1 rare, 1 epic and 1 legendary, and never the same player twice.', 'Jedes Pack enthält mindestens {a} bis {b} gewöhnliche Karten, mindestens 1 seltene Karte oder besser, aber nie mehr als 1 seltene, 1 epische und 1 legendäre, und nie zweimal denselben Spieler.', 'Cada sobre contiene al menos {a} a {b} cartas comunes, al menos 1 carta rara o mejor pero nunca más de 1 rara, 1 épica y 1 legendaria, y nunca dos veces el mismo jugador.', 'Ogni pacchetto contiene almeno da {a} a {b} carte comuni, almeno 1 carta rara o migliore ma mai più di 1 rara, 1 epica e 1 leggendaria, e mai due volte lo stesso giocatore.'],
  odds2: ['Garantie : si tu ouvres {n} packs sans carte épique ou légendaire, le suivant en contient une à coup sûr.', 'Guarantee: if you open {n} packs without an epic or legendary card, the next one is sure to contain one.', 'Garantie: Wenn du {n} Packs ohne epische oder legendäre Karte öffnest, enthält das nächste garantiert eine.', 'Garantía: si abres {n} sobres sin carta épica o legendaria, el siguiente contiene una seguro.', 'Garanzia: se apri {n} pacchetti senza carta epica o leggendaria, il successivo ne contiene una di sicuro.'],
  odds3: ['La rareté dépend du type de carte (base, insert, numérotée, patch, signée). Le tirage d’une série numérotée vient des cartes que les membres ont reliées : plus ils en relient, plus c’est précis.', 'Rarity depends on the card type (base, insert, numbered, patch, signed). The draw of a numbered series comes from the cards members have linked: the more they link, the more accurate it is.', 'Die Seltenheit hängt vom Kartentyp ab (Basis, Insert, nummeriert, Patch, signiert). Die Ziehung einer nummerierten Serie stammt von den Karten, die Mitglieder zugeordnet haben: Je mehr sie zuordnen, desto genauer ist sie.', 'La rareza depende del tipo de carta (base, insert, numerada, patch, firmada). La tirada de una serie numerada procede de las cartas que los miembros han vinculado: cuantas más vinculan, más precisa es.', 'La rarità dipende dal tipo di carta (base, inserto, numerata, patch, firmata). L’estrazione di una serie numerata proviene dalle carte che i membri hanno collegato: più ne collegano, più è precisa.'],
  odds4: ['Les cartes viennent de la base du site et des collections des membres (photos créditées). Les cartes privées n’y sont jamais, et chaque membre peut retirer les siennes dans les Paramètres.', 'Cards come from the site’s database and members’ collections (photos credited). Private cards are never included, and any member can remove theirs in Settings.', 'Die Karten stammen aus der Datenbank der Seite und aus den Sammlungen der Mitglieder (Fotos mit Nennung). Private Karten sind nie dabei, und jedes Mitglied kann seine in den Einstellungen entfernen.', 'Las cartas proceden de la base del sitio y de las colecciones de los miembros (fotos con créditos). Las cartas privadas nunca están incluidas, y cada miembro puede retirar las suyas en Ajustes.', 'Le carte provengono dal database del sito e dalle collezioni dei membri (foto con crediti). Le carte private non ci sono mai, e ogni membro può togliere le proprie nelle Impostazioni.'],
  setTitle: ['Jeu des packs', 'Pack game', 'Pack-Spiel', 'Juego de sobres', 'Gioco delle bustine'],
  setRow: ['Mes cartes dans les packs', 'My cards in packs', 'Meine Karten in den Packs', 'Mis cartas en los sobres', 'Le mie carte nelle bustine'],
  stockLine: ['{a} / {b} packs', '{a} / {b} packs', '{a} / {b} Packs', '{a} / {b} sobres', '{a} / {b} pacchetti'],
  nextLine: ['Prochain dans {t}', 'Next in {t}', 'Nächstes in {t}', 'Próximo en {t}', 'Prossimo tra {t}'],
  weekendShort: ['⚡ Week-end : un toutes les {n} min', '⚡ Weekend: one every {n} min', '⚡ Wochenende: alle {n} Min. eins', '⚡ Fin de semana: uno cada {n} min', '⚡ Weekend: uno ogni {n} min'],
  selRar: ['Toutes raretés', 'All rarities', 'Alle Seltenheiten', 'Todas las rarezas', 'Tutte le rarità'],
  selType: ['Tous types', 'All types', 'Alle Typen', 'Todos los tipos', 'Tutti i tipi'],
  openBtn: ['Ouvrir le pack', 'Open the pack', 'Pack öffnen', 'Abrir el sobre', 'Apri il pacchetto'],
  pityIn: ['Épique ou mieux garantie d’ici {n} packs', 'Epic or better guaranteed within {n} packs', 'Episch oder besser garantiert in {n} Packs', 'Épica o mejor garantizada en {n} sobres', 'Epica o migliore garantita entro {n} pacchetti'],
  pityNext: ['Épique ou mieux garantie dans ce pack', 'Epic or better guaranteed in this pack', 'Episch oder besser in diesem Pack garantiert', 'Épica o mejor garantizada en este sobre', 'Epica o migliore garantita in questo pacchetto'],
  recapNew: ['Nouvelles : {n}', 'New: {n}', 'Neu: {n}', 'Nuevas: {n}', 'Nuove: {n}'],
  collector: ['Collectionneur', 'Collector', 'Sammler', 'Coleccionista', 'Collezionista'],
  mCards: ['Cartes', 'Cards', 'Karten', 'Cartas', 'Carte'],
  mSince: ['Membre depuis {y}', 'Member since {y}', 'Mitglied seit {y}', 'Miembro desde {y}', 'Membro dal {y}'],
  mGallery: ['Voir sa galerie', 'View gallery', 'Galerie ansehen', 'Ver su galería', 'Vedi la galleria'],
  odds6: ['Les membres du site sont aussi dans le jeu : leur carte « Collectionneur » est épique et sort environ 1 pack sur 20.', 'Site members are in the game too: their “Collector” card is epic and comes up in about 1 pack in 20.', 'Auch die Mitglieder sind im Spiel: Ihre „Sammler“-Karte ist episch und kommt in etwa 1 von 20 Packs vor.', 'Los miembros del sitio también están en el juego: su carta «Coleccionista» es épica y sale en 1 de cada 20 sobres aproximadamente.', 'Anche i membri del sito sono nel gioco: la loro carta «Collezionista» è epica ed esce circa in 1 pacchetto su 20.'],
  setDesc: ['Les autres membres peuvent découvrir tes cartes publiques en ouvrant des packs, avec ton nom en crédit. Tes cartes privées n’y sont jamais. Ta carte « Collectionneur » (photo de profil, pseudo, chiffres de ta galerie) en fait partie.', 'Other members can discover your public cards when opening packs, with you credited by name. Your private cards are never included. This includes your “Collector” card (profile photo, username, gallery figures).', 'Andere Mitglieder können beim Öffnen von Packs deine öffentlichen Karten entdecken, mit Nennung deines Namens. Deine privaten Karten sind nie dabei. Dazu gehört deine „Sammler“-Karte (Profilbild, Name, Zahlen deiner Galerie).', 'Otros miembros pueden descubrir tus cartas públicas al abrir sobres, con tu nombre en los créditos. Tus cartas privadas nunca están incluidas. Incluye tu carta «Coleccionista» (foto de perfil, nombre, cifras de tu galería).', 'Gli altri membri possono scoprire le tue carte pubbliche aprendo le bustine, con il tuo nome nei crediti. Le tue carte private non ci sono mai. Include la tua carta «Collezionista» (foto profilo, nome, numeri della tua galleria).'],
  setErr: ['Le réglage n’a pas pu être enregistré. Réessaie.', 'The setting could not be saved. Please try again.', 'Die Einstellung konnte nicht gespeichert werden. Versuch es noch einmal.', 'No se pudo guardar el ajuste. Inténtalo de nuevo.', 'Impossibile salvare l’impostazione. Riprova.'],
  odds5: ['La carte « rare ou mieux » garantie a {g} % de chances d’être légendaire. Un joueur très présent dans le jeu ne sort pas plus souvent que quelques cartes.', 'The guaranteed “rare or better” card has a {g}% chance of being legendary. A player with many cards in the game does not come up more often than a few cards would.', 'Die garantierte Karte „selten oder besser“ ist mit {g} % Wahrscheinlichkeit legendär. Ein Spieler mit sehr vielen Karten im Spiel kommt nicht öfter vor als wenige Karten.', 'La carta garantizada «rara o mejor» tiene un {g} % de probabilidad de ser legendaria. Un jugador con muchas cartas en el juego no sale más a menudo que unas pocas cartas.', 'La carta garantita «rara o migliore» ha il {g}% di probabilità di essere leggendaria. Un giocatore con molte carte nel gioco non esce più spesso di poche carte.'],
  totalGame: ['{n} cartes dans le jeu', '{n} cards in the game', '{n} Karten im Spiel', '{n} cartas en el juego', '{n} carte nel gioco'],
  perPack: ['{n} cartes par pack', '{n} cards per pack', '{n} Karten pro Pack', '{n} cartas por sobre', '{n} carte per pacchetto'],
  // raretés
  rar1: ['Commune', 'Common', 'Gewöhnlich', 'Común', 'Comune'],
  rar2: ['Peu commune', 'Uncommon', 'Ungewöhnlich', 'Poco común', 'Non comune'],
  rar3: ['Rare', 'Rare', 'Selten', 'Rara', 'Rara'],
  rar4: ['Épique', 'Epic', 'Episch', 'Épica', 'Epica'],
  rar5: ['Légendaire', 'Legendary', 'Legendär', 'Legendaria', 'Leggendaria'],
  rule1: ['Carte de base', 'Base card', 'Basiskarte', 'Carta base', 'Carta base'],
  rule2: ['Base rookie (RC), ou insert simple', 'Base rookie (RC), or simple insert', 'Basis-Rookie (RC) oder einfacher Insert', 'Base rookie (RC), o insert simple', 'Base rookie (RC), o inserto semplice'],
  rule3: ['Numérotée, patch, ou rookie en insert', 'Numbered, patch, or rookie insert', 'Nummeriert, Patch oder Rookie-Insert', 'Numerada, patch, o rookie en insert', 'Numerata, patch, o rookie in inserto'],
  rule4: ['Signée, ou deux critères parmi signée, patch, numérotée, RC', 'Signed, or two criteria among signed, patch, numbered, RC', 'Signiert oder zwei Kriterien aus signiert, Patch, nummeriert, RC', 'Firmada, o dos criterios entre firmada, patch, numerada, RC', 'Firmata, o due criteri tra firmata, patch, numerata, RC'],
  rule5: ['Numérotée sous /15 (/10, /5, /1…)', 'Numbered under /15 (/10, /5, /1…)', 'Nummeriert unter /15 (/10, /5, /1…)', 'Numerada por debajo de /15 (/10, /5, /1…)', 'Numerata sotto /15 (/10, /5, /1…)'],
  // thèmes de bonus
  sAny: ['Mixte', 'Mixed', 'Gemischt', 'Mixto', 'Misto'],
  sNba: ['Basket (NBA)', 'Basketball (NBA)', 'Basketball (NBA)', 'Baloncesto (NBA)', 'Basket (NBA)'],
  sWnba: ['WNBA', 'WNBA', 'WNBA', 'WNBA', 'WNBA'],
  sNfl: ['Football US (NFL)', 'US football (NFL)', 'American Football (NFL)', 'Fútbol americano (NFL)', 'Football americano (NFL)'],
  sHockey: ['Hockey', 'Hockey', 'Eishockey', 'Hockey', 'Hockey'],
  sBaseball: ['Baseball', 'Baseball', 'Baseball', 'Béisbol', 'Baseball'],
  sSoccer: ['Football', 'Soccer', 'Fußball', 'Fútbol', 'Calcio'],
  sWrestling: ['Catch', 'Wrestling', 'Wrestling', 'Lucha libre', 'Wrestling'],
  // historique
  hLogin: ['Connecte-toi pour voir tes cartes tirées.', 'Log in to see your drawn cards.', 'Melde dich an, um deine gezogenen Karten zu sehen.', 'Inicia sesión para ver tus cartas obtenidas.', 'Accedi per vedere le tue carte estratte.'],
  hUnavail: ['Historique indisponible', 'History unavailable', 'Verlauf nicht verfügbar', 'Historial no disponible', 'Cronologia non disponibile'],
  hConn: ['Connexion impossible.', 'Cannot connect.', 'Verbindung nicht möglich.', 'No se puede conectar.', 'Impossibile connettersi.'],
  hTitle: ['Mes cartes tirées', 'My drawn cards', 'Meine gezogenen Karten', 'Mis cartas obtenidas', 'Le mie carte estratte'],
  hCount: ['{a} différentes · {b} au total', '{a} different · {b} in total', '{a} verschiedene · {b} insgesamt', '{a} distintas · {b} en total', '{a} diverse · {b} in totale'],
  hTrade: ['Échanger mes doublons', 'Trade my duplicates', 'Meine Dubletten tauschen', 'Intercambiar mis duplicados', 'Scambia i miei doppioni'],
  hSearch: ['Chercher un joueur, une équipe, un set…', 'Search a player, a team, a set…', 'Spieler, Team oder Set suchen…', 'Buscar un jugador, un equipo, un set…', 'Cerca un giocatore, una squadra, un set…'],
  hSort: ['Trier', 'Sort', 'Sortieren', 'Ordenar', 'Ordina'],
  hSortPrefix: ['Tri : {x}', 'Sort: {x}', 'Sortierung: {x}', 'Orden: {x}', 'Ordine: {x}'],
  sortRecent: ['Plus récentes', 'Most recent', 'Neueste', 'Más recientes', 'Più recenti'],
  sortRarity: ['Rareté', 'Rarity', 'Seltenheit', 'Rareza', 'Rarità'],
  sortAz: ['Joueur A → Z', 'Player A → Z', 'Spieler A → Z', 'Jugador A → Z', 'Giocatore A → Z'],
  sortTeam: ['Équipe', 'Team', 'Team', 'Equipo', 'Squadra'],
  sortYear: ['Année', 'Year', 'Jahr', 'Año', 'Anno'],
  sortQty: ['Doublons', 'Duplicates', 'Dubletten', 'Duplicados', 'Doppioni'],
  fAllRar: ['Toutes', 'All', 'Alle', 'Todas', 'Tutte'],
  fAll: ['Tout', 'All', 'Alle', 'Todo', 'Tutto'],
  fSigned: ['Signées', 'Signed', 'Signiert', 'Firmadas', 'Firmate'],
  fPatch: ['Patch', 'Patch', 'Patch', 'Patch', 'Patch'],
  fDup: ['Doublons', 'Duplicates', 'Dubletten', 'Duplicados', 'Doppioni'],
  hEmpty: ['Tu n’as encore tiré aucune carte. Ouvre ton premier pack !', 'You haven’t drawn any card yet. Open your first pack!', 'Du hast noch keine Karte gezogen. Öffne dein erstes Pack!', 'Todavía no has sacado ninguna carta. ¡Abre tu primer sobre!', 'Non hai ancora estratto nessuna carta. Apri il tuo primo pacchetto!'],
  hNoMatch: ['Aucune carte ne correspond à ces filtres.', 'No card matches these filters.', 'Keine Karte passt zu diesen Filtern.', 'Ninguna carta coincide con estos filtros.', 'Nessuna carta corrisponde a questi filtri.'],
  hDrawnOnce: ['Tirée 1 fois', 'Drawn once', 'Einmal gezogen', 'Sacada 1 vez', 'Estratta 1 volta'],
  hDrawnN: ['Tirée {n} fois', 'Drawn {n} times', '{n}-mal gezogen', 'Sacada {n} veces', 'Estratta {n} volte'],
  hLast: [' · la dernière fois le {d}', ' · last time on {d}', ' · zuletzt am {d}', ' · la última vez el {d}', ' · l’ultima volta il {d}'],
  // échange de doublons
  tLoadFail: ['Chargement impossible', 'Could not load', 'Laden nicht möglich', 'No se pudo cargar', 'Caricamento impossibile'],
  tLogin: ['Connecte-toi.', 'Log in.', 'Melde dich an.', 'Inicia sesión.', 'Accedi.'],
  tFail: ['Échange impossible', 'Trade not possible', 'Tausch nicht möglich', 'Intercambio no posible', 'Scambio impossibile'],
  tDone: ['Pack {s} ajouté à tes packs bonus !', '{s} pack added to your bonus packs!', '{s}-Pack zu deinen Bonus-Packs hinzugefügt!', '¡Sobre {s} añadido a tus sobres bonus!', 'Pacchetto {s} aggiunto ai tuoi pacchetti bonus!'],
  tTitle: ['Échanger mes doublons', 'Trade my duplicates', 'Meine Dubletten tauschen', 'Intercambiar mis duplicados', 'Scambia i miei doppioni'],
  tAria: ['Échanger des doublons', 'Trade duplicates', 'Dubletten tauschen', 'Intercambiar duplicados', 'Scambia doppioni'],
  tIntro: ['{n} doublons = 1 pack bonus du thème de ton choix. Les doublons les plus communs partent en premier.', '{n} duplicates = 1 bonus pack of your chosen theme. The most common duplicates go first.', '{n} Dubletten = 1 Bonus-Pack mit einem Thema deiner Wahl. Die häufigsten Dubletten werden zuerst genommen.', '{n} duplicados = 1 sobre bonus del tema que elijas. Los duplicados más comunes salen primero.', '{n} doppioni = 1 pacchetto bonus del tema che preferisci. I doppioni più comuni partono per primi.'],
  tCountOne: ['doublon disponible', 'duplicate available', 'Dublette verfügbar', 'duplicado disponible', 'doppione disponibile'],
  tCountMany: ['doublons disponibles', 'duplicates available', 'Dubletten verfügbar', 'duplicados disponibles', 'doppioni disponibili'],
  tSoon: ['Bientôt : pas encore assez de cartes', 'Soon: not enough cards yet', 'Bald: noch nicht genug Karten', 'Pronto: aún no hay suficientes cartas', 'Presto: non ci sono ancora abbastanza carte'],
  tRate: ['{n} doublons → 1 pack', '{n} duplicates → 1 pack', '{n} Dubletten → 1 Pack', '{n} duplicados → 1 sobre', '{n} doppioni → 1 pacchetto'],
  tHave: [' · tu en as {n}', ' · you have {n}', ' · du hast {n}', ' · tienes {n}', ' · ne hai {n}'],
  tNeed: ['Tire des cartes en double pour débloquer des packs bonus.', 'Draw duplicate cards to unlock bonus packs.', 'Ziehe doppelte Karten, um Bonus-Packs freizuschalten.', 'Saca cartas duplicadas para desbloquear sobres bonus.', 'Estrai carte doppie per sbloccare pacchetti bonus.'],
  // affiche partagée (image)
  posterOpened: ['{p} A OUVERT UN PACK', '{p} OPENED A PACK', '{p} HAT EIN PACK GEÖFFNET', '{p} HA ABIERTO UN SOBRE', '{p} HA APERTO UN PACCHETTO'],
  posterBest: ['MEILLEURE CARTE : {r}', 'BEST CARD: {r}', 'BESTE KARTE: {r}', 'MEJOR CARTA: {r}', 'CARTA MIGLIORE: {r}'],
  posterFoot: ['MEMORABILIUS.FR · UN PACK GRATUIT PAR HEURE', 'MEMORABILIUS.FR · A FREE PACK EVERY HOUR', 'MEMORABILIUS.FR · JEDE STUNDE EIN KOSTENLOSES PACK', 'MEMORABILIUS.FR · UN SOBRE GRATIS CADA HORA', 'MEMORABILIUS.FR · UN PACCHETTO GRATUITO OGNI ORA'],
  // messages du serveur (français) -> texte traduit
  apiTheme: ['Ce thème n’est pas encore disponible.', 'This theme is not available yet.', 'Dieses Thema ist noch nicht verfügbar.', 'Este tema aún no está disponible.', 'Questo tema non è ancora disponibile.'],
  apiPool: ['Le jeu n’est pas encore prêt (le pot de cartes est vide).', 'The game is not ready yet (the card pool is empty).', 'Das Spiel ist noch nicht bereit (der Kartenpool ist leer).', 'El juego aún no está listo (el fondo de cartas está vacío).', 'Il gioco non è ancora pronto (il mazzo di carte è vuoto).'],
  apiNoBonus: ['Plus de pack bonus de ce thème.', 'No more bonus packs of this theme.', 'Keine Bonus-Packs dieses Themas mehr.', 'No quedan sobres bonus de este tema.', 'Nessun altro pacchetto bonus di questo tema.'],
  apiNoStock: ['Plus de pack en réserve : le prochain arrive bientôt.', 'No pack left in stock: the next one arrives soon.', 'Kein Pack mehr auf Vorrat: Das nächste kommt bald.', 'No quedan sobres en reserva: el próximo llega pronto.', 'Nessun pacchetto di scorta: il prossimo arriva presto.'],
  apiDrawFail: ['Le tirage a échoué, ton pack t’est rendu.', 'The draw failed, your pack has been returned.', 'Die Ziehung ist fehlgeschlagen, dein Pack wurde zurückgegeben.', 'La tirada ha fallado, tu sobre te ha sido devuelto.', 'L’estrazione non è riuscita, il tuo pacchetto ti è stato restituito.'],
} as const satisfies Record<string, Tr>

export type PacksKey = keyof typeof P
export const usePacksT = makeUseT<PacksKey>(P as Record<PacksKey, Tr>)

/** Version sans hook (pour une fonction qui n'est pas un composant : l'affiche en image par exemple). */
export const packsText = (lang: Lang, key: PacksKey, vars?: Vars) => translate(P[key], lang, vars)

export const rarityKey = (r: Rarity) => (`rar${r}`) as 'rar1' | 'rar2' | 'rar3' | 'rar4' | 'rar5'
export const ruleKey = (r: Rarity) => (`rule${r}`) as 'rule1' | 'rule2' | 'rule3' | 'rule4' | 'rule5'
const SPORT_KEY: Record<string, PacksKey> = { any: 'sAny', nba: 'sNba', wnba: 'sWnba', nfl: 'sNfl', hockey: 'sHockey', baseball: 'sBaseball', 'soccer-international': 'sSoccer', wrestling: 'sWrestling' }
export const sportKey = (sp: string): PacksKey | null => SPORT_KEY[sp] || null

// message d'erreur envoyé par le serveur (en français) -> sa traduction ; un message inconnu est montré tel quel
const API_FR: [PacksKey, string][] = (['apiTheme', 'apiPool', 'apiNoBonus', 'apiNoStock', 'apiDrawFail'] as const).map(k => [k, P[k][0]])
export function apiError(t: (k: PacksKey, v?: Vars) => string, msg: string): string {
  const hit = API_FR.find(([, fr]) => msg.startsWith(fr))
  return hit ? t(hit[0]) : msg
}
