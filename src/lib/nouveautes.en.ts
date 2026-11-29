import type { NewsTr } from './nouveautes'

// Traductions des nouveautés (en), indexées par le titre français de chaque entrée de nouveautes.ts.
export const en: Record<string, NewsTr> = {
  'Joueur mystère : un indice « actuel ou ancien » et un affichage plus clair': {
    t: 'Mystery Player: a “current or former” hint and a clearer layout',
    p: [
      'Mystery Player: a badge now tells you from the start whether today’s player is a current player (light blue badge) or a retired former player (gold badge). It appears under your attempt number.',
      'The daily switch at midnight (Paris time) is now decided by the server: everyone changes at the same moment, even if your phone’s clock is wrong.',
      'On phones, the end of the game is more compact: the figurine sits next to the player’s name and the summary is tighter.',
    ],
  },
  'Joueur mystère NBA, thème jour retravaillé et galeries plus fidèles': {
    t: 'NBA Mystery Player, reworked light theme and more faithful galleries',
    p: [
      'New game: the Mystery Player. Every day, one NBA player (current or former) to find in 8 attempts. It is the same for everyone and changes at midnight, Paris time. The cells are colored (team, conference, division, position, height, age, number, country) to help you, and at the end you see his figurine with a link to his cards. It is on the home page (you can move or hide it with “Customize”) and on its own page.',
      'Light theme: new cream background and navy blue text. On the home page, Pronos, the games (card of the day, packs, mystery player) and “Guided tour” are readable and share the same frame style.',
      'Galleries: the background you choose now shows fully in the light theme, with adapted texts, active tab and card frames. On hover, a card casts a shadow in the color of its frame.',
      'Breadcrumbs (“Setlist › Player”, etc.) on player pages, teams, sets, cards, teams and when editing a trade listing.',
      'Packs: the inventory now shows all the cards you have drawn (it stopped at 1,000), and draws better avoid cards you already own.',
    ],
  },
  'Bobbleheads de football américain (NFL), recherche avec les têtes': {
    t: 'American football (NFL) bobbleheads, search with heads',
    p: [
      'NFL figurines are here: 100 players with their head, on their team’s jersey (player page, gallery, My PCs).',
      'All 32 NFL teams have their 3 outfits in the real colors: home, away and alternate, with the right number and the right font.',
      'In My PCs, choosing the team or outfit of an NFL player now only offers NFL teams.',
      'Search: for players who have a figurine, their head is shown instead of their initials.',
      'New heads and outfits appear right away, without waiting for your browser to clear its cache.',
    ],
  },
  'Accueil mobile : pseudo toujours lisible': {
    t: 'Mobile home: your username always readable',
    p: [
      'Home on phones: your username is no longer cut off at the top of the screen; it stays on one line and its size adapts to its length.',
    ],
  },
  'Setlists plus justes, bobbleheads de baseball et galeries améliorées': {
    t: 'More accurate setlists, baseball bobbleheads and improved galleries',
    p: [
      'Setlist sync: the engine now finds the right line for each card much better (year, collection, number, variation). Sure cards are ticked automatically; when it hesitates, a “To confirm” button suggests the line instead of ticking at random.',
      'Setlists: the list of sets is now in rows, with the year’s draft top 10 and their photos at the top (basketball, American football, hockey, baseball). A set’s top 5 rookies follows the draft order, even for older years.',
      'Baseball bobbleheads: 98 players have their figurine, on their page, at the top of the gallery and in My PCs, with their teams, outfits and team logo. When you add a PC, all the players on the site are suggested.',
      'Galleries: the header adapts (the figurine no longer overlaps the “…” button), long descriptions collapse with “See more”, and 1st, 2nd and 3rd in the ranking appear in gold, silver and bronze.',
      'Video and photo export: the team theme is chosen in two steps, first the sport, then the team with its logo.',
      'Home on phones: the card of the day is redone (large card, two buttons side by side) and the day streak, the guided tour and “What’s new?” are better arranged.',
      'Light theme: text is readable again everywhere it was not (set pages, events, releases, gallery filters).',
      'Fixes: an eBay sale is no longer recorded twice when the buyer pays, adding several cards at once works again, and the pack buttons no longer overlap the card.',
    ],
  },
  'Bobbleheads : nouveaux maillots NBA et numéros par équipe': {
    t: 'Bobbleheads: new NBA jerseys and numbers per team',
    p: [
      'New jerseys: NBA figurines now wear real team jerseys, with the team’s wordmark or logo on the chest, for home, away, alternate and legendary outfits (Bobcats and SuperSonics included).',
      'Numbers: every jersey has its own font, size and number position. Some jerseys have no number, others a hand-placed logo.',
      'Past teams: when you choose a team the player has played for, the figurine shows the number he wore the longest there.',
      'Packs: the opening screen is recentered, with no scrolling, and the counter no longer slides under the buttons.',
    ],
  },
  'Visite guidée et pack plus lisible': {
    t: 'Guided tour and a more readable pack',
    p: [
      'Guided tour: on your first login, a quick tour of the home page, then of your gallery, guides you step by step to add your first PC and your first card. It is translated into all the site’s languages.',
      'You can restart it whenever you want: “Guided tour” button on the home page or on the Tutorial page, with mini-tutorials (importing a card, trades, setlists, gallery, games).',
      'Packs: the stock counter no longer goes over the top of the pack, making it easier to slice.',
    ],
  },
  'Packs : doublons, week-end bonus et nouveau pack': {
    t: 'Packs: duplicates, bonus weekend and a new pack',
    p: [
      'New pack, with a cutting-line opening: the top strip lifts under your finger, then falls. The back of the cards takes the color of their rarity, with sounds and an atmosphere depending on your best card.',
      'Each card tells you whether it is NEW or a duplicate (×2, ×3…). Cards you already own are drawn less often. 15 duplicates can be exchanged for a bonus pack of the theme of your choice (mixed, basketball…), also in “My cards”.',
      'Bonus weekend: on Saturday and Sunday, a pack every 30 minutes. You can share the poster of your draw.',
      'On the home page, you can now rearrange or hide everything, block by block (gallery, shortcuts, search, pronos, gems, podium…). Pronos are easier to read.',
    ],
  },
  'Les packs de cartes arrivent sur l’accueil': {
    t: 'Card packs arrive on the home page',
    p: [
      'A free pack every hour (10 in stock): slice it and six real cards from the database come out one after another, from common to legendary. At least 1 rare guaranteed, and an epic card guaranteed after 10 packs without one.',
      'After the draw: wishlist, link to the set, and Discord sharing of epic and legendary cards. “My drawn cards” keeps your history, with sorting and filters.',
      'The home page shows the card of the day and the pack side by side, and loads faster. On phones, the menu of a gallery collection finally opens on touch.',
    ],
  },
  'Team Sets sur les pages de set': {
    t: 'Team Sets on set pages',
    p: [
      'On every set page, the “Team Sets” section lists the franchises with their real card total (parallels and colors excluded), sorted from A to Z.',
      'Clicking a franchise opens all its cards in the set, series by series, with a box to tick them and a “Tick all” button.',
      'The top menu is bigger and more readable, with “Checklist” and “Team Sets”.',
    ],
  },
  'Les pages de set refaites': {
    t: 'Set pages redone',
    p: [
      'Every set has a richer page: key figures (cards, base cards, rookies, autographs and relics, series, parallels), a navigation bar and your progress at the top.',
      'Top 5 rookies: the first 5 picks of the year’s draft, with their photo and their number of cards in the set. Plus the signed rookies to hunt and a “who signed?” search.',
      'The set’s cards are browsed by series (base, inserts, autographs, relics, parallels), as a grid or a list, with what you own and what you are missing. Franchises and rainbow complete the page.',
      'To tick your cards or manage your wishlist, the “Tick my cards” button opens the former tracking page.',
    ],
  },
  'Tes PC deviennent des boîtes de figurines': {
    t: 'Your PCs become figurine boxes',
    p: [
      'Gallery, Goals tab: each player PC is a figurine box in the style of a Funko Pop. The bobblehead is in the box, in its team’s colors, with your cards at the top left (the green ring fills with your progress) and the name in script. PCs without a figurine take the player’s photo, team PCs take the logo.',
      'Jersey button at the top right: choose your bobblehead’s outfit (home, away, alternate, legendary) in any team: the player’s own, the ones he has played for, or all the others, including the Charlotte Bobcats and Seattle SuperSonics. The choice also shows in your gallery header.',
      'Player pages: a “Full ranking” drop-down shows the player’s top 100 collectors.',
    ],
  },
  'Annonces Trades au style du site': {
    t: 'Trade listings in the site’s style',
    p: [
      'The listing window (photo, info, seller, buttons) now follows the site’s style: navy background, square corners, title font. More readable on phones.',
    ],
  },
  'Plus de bobbleheads et Trades sur téléphone': {
    t: 'More bobbleheads and Trades on phones',
    p: [
      'Bobbleheads: 356 players now have their figurine on their page, and more arrive every day.',
      'Trades on phones: the search, the team and the RC / Auto / Patch / Num buttons stay visible, and the other filters unfold. Listings are shown two per row.',
      'Offers on phones: the offer window puts the essentials first (cards, total, discounts, price) and the seller’s profile shrinks to a small banner, all on a single screen.',
    ],
  },
  'Trades refaits, offres groupées et exports vidéo fluides': {
    t: 'Trades redone, bundled offers and smooth video exports',
    p: [
      'Trades: new page with a filter rail on the left (search, type, sport, RC / Auto / Patch / Num tags, team, year, sort) and ticket-style listings: the player’s name in big letters, team, card info, strengths bar and price.',
      'Offers: you can pick several cards from the same seller and offer one price for all of them, with −5 / −10 / −15 % buttons (a second click removes the discount) or your own price. The seller’s profile appears next to it, as in their gallery. An offer now lasts 7 days.',
      'Adding / editing a card: the price field is always there, even when not for sale, with a Public (label on the card) / Private (visible only to you) switch.',
      'Video exports (card, collection, year review): always at 60 frames per second and full quality, on all devices (MP4).',
      'Home: the scratch card is much smoother on desktop. Galleries: an animated Memorabilius logo is shown while loading.',
    ],
  },
  'Recherches de cartes jusqu’à 30 fois plus rapides': {
    t: 'Card searches up to 30 times faster',
    p: [
      'A player’s cards, “same cards owned by other members”, a team’s cards, the number of cards for sale and the site map: these searches now use the database index instead of scanning the whole cards table (from 1.7 s to a few dozen milliseconds for the heaviest ones).',
      'A player’s series and badges at app startup: results are kept in shared memory, so the database is less loaded.',
    ],
  },
  'Premières visites plus rapides et site plus léger': {
    t: 'Faster first visits and a lighter site',
    p: [
      'Player and team pages: the first visit (after an update or a week without visiting) took 5 to 8 seconds because an external NBA service had stopped responding. The wait time is reduced, and these pages open much faster.',
      'Less load on your computer and phone: images no longer animate their loading effect continuously once displayed (mostly visible in galleries).',
      'Home: the Pronos block no longer has a background frame and follows the screen width; the TCG section, the directory, team pages and a card’s public page also widen on large screens.',
    ],
  },
  'Pages joueur plus rapides et fin de l’erreur à l’ouverture': {
    t: 'Faster player pages and no more error on opening',
    p: [
      'Player pages: the search for a player’s cards now goes through a new database function that uses the name index, and no longer scans the whole cards table (1.7 s on average before, a few dozen milliseconds now).',
      'Home: the “An error occurred” page that sometimes appeared when opening the site or the app for logged-in members is fixed (Pronos module).',
    ],
  },
  'Site plus rapide et plus léger': {
    t: 'Faster and lighter site',
    p: [
      'Navigation: the profile, notifications and “online” status are no longer requested again on every page, so pages follow each other with less waiting.',
      'Statistics: only gallery visits are counted (view badges and weekly recap unchanged), and the rest of the site no longer sends a request on every page.',
      'Pronos, team pages and the site’s QR: responses are kept in memory for a few minutes, so they show faster.',
      'Behind the scenes: lighter database (optimized security rules), unneeded dependencies removed, lighter site to deploy.',
    ],
  },
  'Galerie : 6 cartes par ligne sur grand écran': {
    t: 'Gallery: 6 cards per row on large screens',
    p: [
      'On 1440p and larger screens, the gallery grid shows 6 cards per row (10 in compact view) instead of 5 (8), so cards do not become huge. Nothing changes on smaller screens.',
    ],
  },
  'Le site s’adapte aux grands écrans': {
    t: 'The site adapts to large screens',
    p: [
      'On wide screens (1440p, 4K), the gallery, player pages, search, trades and footer now use the full screen width instead of staying stuck at 1400 px. Nothing changes on smaller screens.',
    ],
  },
  'Offres de prix, classement par joueur et site plus rapide': {
    t: 'Price offers, ranking per player and a faster site',
    p: [
      'Offers: on a card for sale in the Listings tab, the “Make an offer” button lets you propose a price. No payment on the site: if the seller accepts, the rest happens between the two of you.',
      'Sellers: when a member favorites one of your cards for sale, you can offer them a price. They accept or refuse as with a counter-offer. A new “Price offers” tab in Trades groups received and sent offers with their status.',
      'Ranking per player: your player page shows “Top x %” of that player’s collectors, and the gallery shows it small above each bobblehead of your PCs. The top three are marked 1st, 2nd and 3rd.',
      'Bobbleheads: 146 players now have their figurine, with 7 new ones (Beringer, OG Anunoby, Nolan Traoré, Myles Turner, Chet Holmgren, Coby White and Rayan Rupert). More arrive every day.',
      'Profile on phones: “Follow” next to “⋯” with the same style, “Compare” and “Report” in the “⋯” menu, the trade rating under the followers, big statistic numbers that no longer overlap and the username that no longer runs vertically. On desktop, PC figurines are tighter.',
      'Player pages: players whose names contain an apostrophe (Shaquille O’Neal, De’Aaron Fox, Kyle O’Quinn…) now show their number, position, height, weight, age and team history.',
      'Speed: home, galleries, player pages and the 3D viewer send far fewer requests to the database and reload faster.',
    ],
  },
  'Pages joueur et équipe bien plus rapides': {
    t: 'Player and team pages much faster',
    p: [
      'Player and team pages: they used to take about 10 seconds to show; they are now kept in memory and open almost instantly after the first visit.',
      'Cards from collectors who share a CSV file no longer slow down opening: those that are not ready yet are fetched in the background and appear on the next visit.',
      'Gallery on phones: the “⋯” button and the customization button are side by side, with the same style, and “+ Add” stays below.',
    ],
  },
  'Bobbleheads, galerie sur téléphone et onglet Rencontre': {
    t: 'Bobbleheads, gallery on phones and the Meeting tab',
    p: [
      'Bobbleheads: 139 players already have their figurine on their page, and more arrive every day. Those without one yet keep their photo.',
      'Same jersey for a whole team: a figurine wears the jersey and number of its team (or of the team where the player played the most for retired players), like Iverson with the 76ers. Jimmy Butler and Jimmy Butler III show the same figurine.',
      'Gallery: the figurines of your PC players appear in your profile header, standing on the statistics line. The “Top x % of collectors” banner is removed from the header.',
      'Phone: more compact profile (smaller photo with the username next to it, favorite team logos on the same line, tighter followers and bio, Discord button the same size as the other networks) and player page with the figurine on the left, as on desktop.',
      'Trades: a new “🤝 Meeting” tab for card shows. It shows your QR; the other collector scans it (with their phone camera or the “Scan a QR” button) and instantly sees what they have for you and what you have for them, with the “Propose a trade” button.',
      'Wishlist: in show mode, a “My meeting QR” button opens this tab directly.',
    ],
  },
  'Pages joueurs : nouveau look et bobbleheads': {
    t: 'Player pages: new look and bobbleheads',
    p: [
      'Player page: new banner with the name in big letters, labels (number, position, height, weight, age) and a team timeline with their logos. The colors of the banner and values follow the player’s team.',
      'Bobbleheads: players who have one show their figurine, with the jersey and number of their current team (or of the team where they played the most for retired players). Others show their photo instead.',
      'Checklist: it is collapsed at first and only loads when you open it (also on team pages).',
    ],
  },
  'Listes de cartes plus rapides': {
    t: 'Faster card lists',
    p: [
      'Player and team pages: the “In collections” list loads much faster when you scroll or change a filter (RC, auto, patch, sort…). The search is done only once, then everything happens without waiting.',
    ],
  },
  'Classeurs plus légers, flèches dans le viewer': {
    t: 'Lighter binders, arrows in the viewer',
    p: [
      'Binders: a gallery with many binders loads much less. The tab only shows the spines (color, cover, number of cards); a binder’s cards only load when you open it. Beyond 120 binders, each folder is collapsed (“Show N binders”).',
      '3D viewer: swiping to change card is replaced by two discreet arrows on the left and right, so it no longer gets in the way of rotating the card.',
    ],
  },
  'Signalement refait, profils avec beaucoup de classeurs': {
    t: 'Reporting redone, profiles with many binders',
    p: [
      'Profile: the “Report” button has a real flag and the same format as “Compare”, instead of the lone red emoji.',
      'Binders: a profile with a huge number of binders no longer lags or crashes the app. Shelves display in chunks (72 binders, then “Show more”) and card counters only load for visible binders.',
    ],
  },
  'Cartes vendues : affichage corrigé': {
    t: 'Sold cards: display fixed',
    p: [
      'Gallery: marking a card as sold, reserved or for sale no longer affects other cards that have the same photo. They no longer wrongly show “SOLD”.',
      'Trades: cards that are already sold are no longer offered to other members (listings, wishlist matches, Swipe).',
    ],
  },
  'Mon année en cartes en vidéo, alertes eBay, avis d’échange en vitrine': {
    t: 'My year in cards as a video, eBay alerts, trade reviews on display',
    p: [
      'Gallery: in December only, like an annual review, a banner at the top of the site, a banner in your gallery and the “📅 My year in cards” menu open a 16-second vertical video (and an image) with your numbers for the year: cards added, most active month, RC / auto / patch strengths, top brand and your three finest cards (those of your Grail Wall first, then the rarest, never by price). Everything is computed on your device.',
      'Wishlist: when a card has a target price, the site searches every morning for eBay listings at that price or less (shipping included when known) and notifies you. A “Search on Vinted” link opens the pre-filled search (Vinted has no automatic alerts available).',
      'Gallery: a skeleton (header, tabs, grey grid) shows immediately on opening, instead of the empty screen. Directory: the whole row of a collector opens their gallery, not just their username.',
      'Gallery: the Comments tab showcases the positive reviews (4 or 5 stars with a word) left by trade partners.',
    ],
  },
  'Photos de setlist plus justes, messages traduits, mentions, Rainbows': {
    t: 'More accurate setlist photos, translated messages, mentions, Rainbows',
    p: [
      'Setlists: the photos shown on each line now come only from a card that is exactly that line (same set, same number, same parallel). No more cards from another set.',
      'Parallels: a ☆ star on each parallel you are missing adds it to your wishlist, without leaving the card.',
      'Goals: a new “🌈 Rainbows” tab lists the players whose parallels you collect, with your progress.',
      'Setlists: “← 2019-20 Prizm” and “2021-22 Prizm →” arrows to move from one season to another of the same collection.',
      'Messages: a “🌐 Translate” button under received messages, into your language. A warning also appears when a message proposes a payment that does not protect the buyer (PayPal “friends and family”, payment outside the site…).',
      'Comments: type “@” then the beginning of a username to mention a member, who receives a notification.',
      'Trades: if you collect a set (at least 10 cards ticked), you are notified when a card you are missing from it is put up for trade (at most one notification a day).',
      '3D viewer: on a card that is not filed in a set, suggestions appear under “Place in a set”: the likely collection if it has none, or existing variations if its own is not in the checklist. One click fixes the card and files it.',
      'Setlists: by reporting “Wrong image” on a photo, you hide it for yourself; when two different members report it, it is removed from the line.',
    ],
  },
  'Setlists : qui a la carte qui te manque ?': {
    t: 'Setlists: who has the card you’re missing?',
    p: [
      '3D viewer: a “Parallels” panel (closed by default) under the card’s buttons. It lists all its variants in the set (Silver, Gold, Red…), the ones you have (✓) and the ones you are missing, with your progress. Clicking a parallel opens its card in 3D, yours or another member’s.',
      'Setlists: on a line you are missing, a green “👥 3 have it” badge appears when other members have exactly that card (same set, number and variation) for trade. A click shows you who, with a link to their gallery.',
    ],
  },
  'La carte suit l’inclinaison de ton téléphone': {
    t: 'The card follows your phone’s tilt',
    p: [
      '3D viewer on phones: the card tilts slightly (15° at most) when you move your phone, with a soft shine on top. The photo is never modified. On iPhone, the site asks for motion sensor permission on the first touch.',
      'Pronos: a “Hide scores” button hides the scores of finished games (and the recaps). Tap “See score” to reveal a game, or “Reveal all this day”. Handy if you watch games on delay.',
      'Setlists: you now see the status of your requests (requested, in progress, added) and those of other members, with a “Me too” button to say you want the same one. You get a notification when your setlist is added.',
    ],
  },
  'Le Défilé, notifications regroupées, revue de lot': {
    t: 'The Parade, grouped notifications, batch review',
    p: [
      'New “Parade” (on phones, in place of Story mode): your cards scroll in perspective, the center one face on and the others tilted on each side. Swipe them with your finger, tap the center one to open it.',
      'Notifications: “likes” on the same card on the same day are grouped into one line, with stacked avatars (“Alex, Julie and 18 others liked your card”). A tap shows the details.',
      'Directory: a collector’s preview stays open when you move onto it, with their favorite teams and two buttons (View gallery, Write).',
      'Gallery on phones: swipe left or right to move to the neighboring tab.',
      'Batch add: a “Check the cards” button at the end. The cards scroll large: swipe right if it is correct, left to fix the fields without leaving the review.',
    ],
  },
  'Recherche dans mes cartes et nettoyage des noms': {
    t: 'Search in my cards and name cleanup',
    p: [
      'Top search: your own cards now appear in the suggestions, in a “My cards” group, with a filter to see only those.',
      'Clean up my names: if the same player or team is written in several ways in your gallery (“Lebron James” and “LeBron James”, “Sixers” and “Philadelphia 76ers”), a banner offers to unify them. Nothing is changed without your agreement, and if there is nothing to unify, nothing is shown.',
    ],
  },
  'Trades : brouillons d’offres et relance': {
    t: 'Trades: offer drafts and reminders',
    p: [
      'Offer drafts: if you close an offer window without sending it, it is kept on your device. You find it in “My trades”, “Offer drafts” section, and when reopening the trade with the same member.',
      'Remind about an offer: when an offer stays unanswered for 3 days, a “Remind” button sends a polite reminder to the member. A new reminder is possible 3 days later.',
      'New “Swipe” tab: other members’ cards for trade scroll full screen. Swipe right to like, left to skip. If the other person also liked one of your cards, it is a match and the offer opens already prepared. A “like” stays invisible until there is a match.',
      'Swipe: the “Filters” button at the top right lets you see only certain cards (team, player, collection, year, RC, auto, patch). Your filters are kept.',
      'Trade window: it now shows all the cards of both members, even beyond 1,000 cards.',
    ],
  },
  'Mes decks : il te manque combien de cartes ?': {
    t: 'My decks: how many cards are you missing?',
    p: [
      'New “My decks” page: paste a deck list (one card per line, e.g. “4 Charizard ex”), the site compares it with the playing cards in your gallery and tells you how many cards you are missing, with the list to copy.',
      'Playing card page: an “All cards of this character” link to the character’s page.',
    ],
  },
  'TCG : accueil dédié, guide, annonces et ajout en lot': {
    t: 'TCG: dedicated home, guide, listings and batch add',
    p: [
      'Home: a “TCG” block with your games, the number of cards, the estimated value of your collection and quick links. With the “TCG” setting alone, sports gems and podiums are hidden.',
      'The “Sport / TCG / Both” choice is now also in the ⚙️ menu at the top and at sign-up.',
      'Batch add: choose the card type (Sport or a game) for the whole batch.',
      'Listings and trades: condition, language and edition of playing cards, and a TCG filter.',
      'New playing card guide: /tcg.',
      'Adding a card: the “Add to my gallery” button is back at the bottom of the form, as before.',
    ],
  },
  'Cartes à jouer (TCG) : Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece': {
    t: 'Playing cards (TCG): Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece',
    p: [
      'New “I collect” setting (Settings): Sport, TCG or Both. With “TCG” alone, pronos disappear from your home page.',
      'Adding a card: choose the type (Sport or a game). A playing card has its own fields: expansion, number, rarity, finish, language, edition and condition (from Mint to Poor, as on Cardmarket).',
      'Card search: type the name and the sheet fills itself in (Pokémon and Magic), with the price in euros when there is one.',
      'AI scan: the camera also recognizes playing cards and fills in the game, expansion, number, rarity and language.',
      'Gallery: Sport / TCG / per-game filters, badges on cards, search by number (e.g. 025/165), rarity, language or edition.',
      'Progress per expansion for Pokémon cards (e.g. 42 / 172), and Cardmarket (Pokémon) or Scryfall (Magic) prices in a card’s sheet.',
    ],
  },
  'Cartes multi-équipes : chaque équipe a ses cartes': {
    t: 'Multi-team cards: each team gets its cards',
    p: [
      'Cards with several teams (trade, former teammates…): in lists and filters, each team now appears alone (Boston Celtics, Philadelphia 76ers, Toronto Raptors…) instead of one long line. The card is found under each of its teams.',
      'This applies to the gallery’s “Team” filter, to “Featured team”, to gallery export and to the trade window’s filter.',
    ],
  },
  'Galerie plus rapide, envois de photos accélérés, aide au cadrage retirée': {
    t: 'Faster gallery, faster photo uploads, framing aid removed',
    p: [
      'Gallery: it now downloads only the information needed for display, the loading preview uses the small thumbnails and has the same height as the real cards (no more page jump), and your last gallery shows immediately on opening while fresh data arrives.',
      'Search: typing stays smooth even on a very large collection.',
      '3D viewer: it prepares as soon as you touch or hover a card, so it opens faster.',
      'Adding cards (one by one and in batch): the photo, its HD version and its thumbnail are sent at the same time, so the upload is shorter.',
      'Navigation: “My gallery” goes straight to your gallery, with no redirect.',
      'Lighter site: only French and the language you chose are loaded (before: all five), so pages open faster.',
      'Home: the calculation of your won pronos is no longer rerun on every visit, and your trades summary is kept for 1 minute: the home page shows faster when you come back.',
      'Camera: the framing aid is removed (it slowed the camera down).',
    ],
  },
  'Zoom de l’appareil mémorisé, accueil plus clair, photo plus rapide': {
    t: 'Camera zoom remembered, clearer home page, faster photo',
    p: [
      'Camera: your last zoom is remembered for each lens and reapplied on opening (no more clicking “+” several times).',
      'Camera: the photo is processed faster once taken (fewer needless decodes).',
      'Home: your goals show as progress rings with the numbers (e.g. 430/500).',
      'Home: the welcome message adapts to the time, the weekend and your language.',
      'Home: pronos first show 3 games, with a button to see the others: the screen is more readable.',
      'Badges: the tooltip no longer goes off the screen on phones.',
    ],
  },
  'Exports vidéo et image, mode Story, galerie plus légère, alertes de vente': {
    t: 'Video and image exports, Story mode, lighter gallery, sales alerts',
    p: [
      'Image and video export (“⋯” menu of your gallery): several cards in one export. A video that chains your cards (transition and duration of your choice), a contact sheet, or a ready-to-post carousel (one image per card).',
      'Exports: 9:16 (story), 4:5, 1:1 or 16:9 format, and three templates (Sober, Neon, Showcase). Cards are chosen and arranged as you like, or taken from your most valuable ones (1/1s first), your latest additions or at random. Everything is created on your device.',
      '“Insurance / data export”: the former export stays in its own entry.',
      'Story mode (on phones): your cards one by one in full screen, to scroll with your finger.',
      'Lighter gallery: the grid loads thumbnails about 3 times smaller than the photos (the 3D viewer always keeps the full photo). For your older cards, a banner at the top of your gallery offers to create them in one click. They are also kept for offline mode.',
      'Large galleries: on a visitor’s side, cards beyond 1000 only arrive when they are needed.',
      'Shorter gallery “⋯” menu: “Share” groups the link and the Multi-QR, and the show plaque is no longer in it.',
      'Messages: a search at the top of the list finds a member or a message.',
      'Releases: under each set, “🎯 N players from your wishlist in this set”.',
      'My sales: alerts on your eBay listings (new bid, new watchers, ending in 1 h, sold or no buyer) and a reminder of parcels to ship. Each alert is set in “🔔 Alerts”.',
      'Removal of the gallery’s mosaic mode.',
    ],
  },
  'Aide au cadrage, réessai carte par carte, galerie plus fluide': {
    t: 'Framing aid, card-by-card retry, smoother gallery',
    p: [
      'Camera: the frame turns green when your card is well aligned. A “Framing aid” button at the top left lets you turn it off.',
      'Quantity per card: the “Copies” field is available in the card’s sheet, and “×3” shows on the thumbnail and in the viewer.',
      'Batch add: each failed card has its “Retry this card” button. If the corner detector is unavailable, the photo is added as is instead of failing, and you can adjust the corners afterwards.',
      '3D viewer: the card opens without flickering, and the gallery’s filter bar no longer goes over it.',
      'Gallery: fewer calculations on every action, so smoother on large collections (opening a card, search, filters).',
    ],
  },
  'Ajout en lot plus sûr, quantité par carte, viewer sans clignotement': {
    t: 'Safer batch add, quantity per card, flicker-free viewer',
    p: [
      'Batch add: the corners of each photo are detected as soon as it arrives in the list. When the crop is doubtful, the card gets a “Check the crop” badge and an “Adjust corners” button opens the same adjustment as for a single card.',
      'Batch add: if the page closes or crashes in the middle of a batch, the cards not yet added are kept on your device and the site offers to resume them when you come back.',
      'Batch add: choose a collection for the whole batch (or card by card) and tick “For sale / trade”.',
      'Quantity per card: a single sheet for several identical copies (“×3” on the thumbnail and in the viewer). The “Copies” field is in the card’s sheet.',
      '3D viewer: no more flickering on opening or when you edit a card (price, collection…). The thumbnail you touch “grows” into the viewer, and the high-definition image starts loading as soon as you put your finger down.',
      'Slow network: on 3G or in data saver mode, the gallery loads much lighter thumbnails.',
      'Trade Matching: cards open in the 3D viewer.',
      'Camera: the photo taken now matches exactly what you see on screen, with or without zoom.',
      'Fixes: messages’ “Hide” button, back-to-top arrow that covered the binder buttons, binder page menu unreadable in dark mode, “Resume your draft” banner on phones.',
    ],
  },
  'Propositions dans la wishlist, Trade Matching plus juste': {
    t: 'Suggestions in the wishlist, more accurate Trade Matching',
    p: [
      'Wishlist: when you type a player or a team, the site suggests the exact names (Philadelphia 76ers, Andre Iguodala…). No more typos that make you miss an alert.',
      'Trade Matching: the site never suggests a card you already have in your collection again.',
    ],
  },
  'Une équipe dans ta wishlist, Trade Matching': {
    t: 'A team in your wishlist, Trade Matching',
    p: [
      'Trades: the “For you” tab is now called “Trade Matching”.',
      'Wishlist: you can now specify a team (for example Iguodala with the 76ers). Alerts and trades then only suggest the player’s cards in that team.',
    ],
  },
  'Trouve les meilleurs échanges et un seul prix par carte': {
    t: 'Find the best trades and a single price per card',
    p: [
      'Trades, “For you” tab: the “Find the best partners” button goes through the collections and wishlists of all members, and ranks those with whom the trade is the most interesting (score out of 100, balanced values, perfect trade).',
      'In the trade window, a small green € marks the cards that are for Sale/Trade.',
      'A single price per card: the “Card price” block now has a Public / Private switch. Public, the price shows on the card; Private, it stays visible only to you. No more separate estimated value.',
    ],
  },
  'Ajout en lot plus fiable et plus clair': {
    t: 'More reliable and clearer batch add',
    p: [
      'Batch add: a single list of cards for photos, burst mode and binder pages. You can mix them without losing anything, and removing a card really removes it.',
      'Binder page: photograph the front first, then add the back whenever you want. The layout (3 × 3, 3 × 4…) is guessed automatically, and slots that are only estimated (empty sleeves?) are no longer added without you ticking them.',
      'If the add stops (Stop button, network loss), your cards stay in the list: “Resume” continues where it stopped and “Retry” relaunches the failures. Nothing is added twice.',
      'Cards are sent three at a time, so much faster. The screen stays on during the upload and an alert warns you if you leave the page by mistake.',
      'Fewer crashes on phones with lots of photos, and an end summary with a direct link to the “To complete” cards.',
      'Home: the “Latest gems” scroll on their own again on phones.',
      'Top search: Everything / Teams / Players / Members chips to filter, and your latest searches offered as soon as you open it.',
      'Gallery: after a deletion, you have 8 seconds to undo, with a clearly visible countdown.',
      'Binder: when you move a card, the target sleeve lights up, one chip per page lets you drop it on another page without flipping through, and a message confirms where it went.',
      'My sales: price offers received on your cards show at the top, with Accept, Counter-offer and Decline without opening messages.',
      'Wishlist: an optional target price per card. You are notified when a member puts that card up for sale at that price or less.',
      'Cards for sale: when an offer is accepted, the card becomes “Reserved” (orange banner) and receives no more offers. The seller can lift the reservation from the card’s sheet.',
    ],
  },
  'Nouvelle police, onglets plus lisibles, bas de page en colonnes': {
    t: 'New font, more readable tabs, footer in columns',
    p: [
      'New font for titles, names and numbers: wider, more readable letters, with accents (É, À, Ç…) at full height. Card names in the grid are much easier to read.',
      'Pronos: scores, recaps and team names use the same font as the rest of the site, and “76ERS” is no longer cut off.',
      'Gallery: the tabs (Collection, Binders, Goals, Badges, Comments, Liked) are bigger and the bar is thinner.',
      'Footer in columns (Social, Legal, Community): find us on X and on Instagram.',
      'Login and sign-up: the card background now covers the whole screen.',
      'Gallery customization: in the team color choice, the dots now show the team’s logo instead of three letters.',
      'Grail Wall: each centerpiece is now displayed in an ornate gold frame, with its gold plaque below (name and variant).',
    ],
  },
  'Une interface plus harmonieuse et plus pratique': {
    t: 'A more harmonious and practical interface',
    p: [
      'Messages: day separators (Today, Yesterday…), bubbles from the same person grouped, swipe a message to the right to reply to it, swipe a conversation to the left to hide it. Tablets and phones in landscape also show the list and the discussion side by side.',
      'Gallery: a long press on a card opens a quick menu (view, share, edit, delete), and the “Like” heart bounces.',
      'Top search: results are sorted by Teams, Players and Members, with a thumbnail in front of each line.',
      'My purchases and My sales: a new “Table” view with sorting by column, headers that stay at the top and totals at the bottom.',
      'Batch add: a badge on each thumbnail (wheel, green check, exclamation mark) and a progress bar during the upload.',
      'Login and sign-up: a wall of real cards in the background and a short presentation of the site next to the form.',
      'Everywhere: soft transitions between pages, relative dates written the same way (“2 h ago”, “yesterday”), clear keyboard focus outline, 44 px touch areas, fields, panels and windows in the same style, active tab underlined in the bottom bar, phone keyboard that no longer covers the fields.',
      'Customized gallery: light backgrounds (baseballs, tennis, golf, volleyball) stay readable.',
    ],
  },
  'Page de classeur, offres de prix, galerie personnalisable': {
    t: 'Binder page, price offers, customizable gallery',
    p: [
      'Batch add: “📖 Binder page”. Photograph a binder page (front, then back of the flipped page): cards are spotted and cut out automatically, and you can readjust the corners of each one (“corners” link).',
      'Batch add: photos of single cards are now cropped automatically (corner detection), and a “🎞️ Burst mode” keeps the camera open to chain front, back, front, back.',
      'Messages: the 💶 button lets you offer a price for a card for sale. The seller accepts, declines or answers with another price, and the offer expires after 48 h.',
      'Gallery: the 🎨 button customizes your gallery in one place: the background (29 to choose from: grass, ice, clay, track, the texture of basketballs, tennis, baseball, golf balls…), the color and your favorite teams. Your visitors see your background. The same settings exist in Settings.',
      'Season themes: during All-Star (February), the playoffs (April to June) and Christmas, the site’s color and a strip at the top of the screen change by themselves. You can turn them off in Settings, and your chosen color keeps priority.',
      'Wishlist: “Show mode” and “Share my wishlist” are now directly in your gallery’s Wishlist tab.',
      'Releases: the Checklist button opens our own setlist, and checklists of upcoming releases are added automatically.',
      'Gallery: when pinching to shrink the grid, card names and texts adapt to the size. When you touch a card, it grows smoothly.',
      'A single set of thin-line icons in the menus, a basketball that bounces when you pull to refresh (app), and a livelier home background.',
    ],
  },
  'Ajout en lot, calendrier des sorties, mode salon et plus': {
    t: 'Batch add, releases calendar, show mode and more',
    p: [
      'Batch add: choose the photos (front + back) of several cards at once, they are identified automatically. Unidentified cards are then completed with “To complete” in your gallery.',
      'Calendar of basketball card releases, updated automatically every week, with an agenda to add to your phone. Upcoming releases also show at the top of the Guides and Events pages.',
      'Show mode: on your wishlist, a large-row display with a “found” tick, kept on your phone (works without a network too).',
      'Wishlist shareable by link (read-only), which you can stop at any time.',
      'Messages: reply to a message by quoting it (long press on the message, then “Reply”).',
      'Adding a card: your draft is kept if you leave the page, the “Save” button stays visible at the bottom, and the little “?” explain variation, numbering, grade…',
      'Site color of your choice: in Settings (“Settings” page, in the app as on the site) or in the cogwheel on desktop. The current blue stays the default.',
      'Better contrast automatically if your device asks for it.',
      'Gallery: quick-jump bar (A–Z or years) when you sort by player or year, two-finger pinch to change the grid size, and “Resume where you left off”.',
      'The Back button takes you back exactly where you were in the gallery and the directory.',
      '“⚖ Compare” on a member’s gallery: what you have and they are looking for, what they have and you are looking for, and your cards in common.',
      'Voice search (microphone) in the card search.',
    ],
  },
  'Un site plus lisible et plus pratique': {
    t: 'A more readable and practical site',
    p: [
      'Avatar menu at the top right (desktop): “My profile”, “What’s new” and “Log out”. A green “What’s new?” button on your home page, and this little window after each update.',
      'Command palette: Ctrl / ⌘ + K to go anywhere or search for a card.',
      'Confirmation windows in the site’s colors for deletions, and red “Delete” buttons in My purchases and My sales.',
      'More readable texts (smallest texts enlarged, lighter greys), sharper page titles, underlined links, sharper fields with a blue outline when typing, bigger icon buttons for touch, a slightly softer background.',
      'Gallery: “Share” and “Edit” appear when hovering over a card (desktop), new “Mosaic” view where each card keeps its shape, images that sharpen while loading.',
      'My purchases: evolution of spending compared with last month.',
      'Directory: “Comfortable / Compact” toggle to see more rows.',
      'Search: your recently viewed cards, kept on your device. Messages: search inside a conversation, with the found words highlighted.',
      'Login and sign-up: “Caps Lock on” alert, correction of email typos (gmial.com…) and a clearer error message.',
      'The number of unread notifications shows in the browser tab. The settings wheel no longer has a frame around it.',
    ],
  },
  'Mes achats : corrections': {
    t: 'My purchases: fixes',
    p: [
      'The “spent this month” total now matches the spending tracker (an order counts only once).',
      'A purchase being prepared can be marked as received.',
      'Gallery: an image that fails to load is retried before showing “Image unavailable”.',
    ],
  },
  'Mes achats & ventes': {
    t: 'My purchases & sales',
    p: [
      'A single “My purchases” page with the Purchases, Sales and Grading tracking tabs.',
      'Profitability of your sales, tracking of your grading submissions, recommended price when listing for sale.',
    ],
  },
  'Import de tes achats eBay et Vinted': {
    t: 'Import your eBay and Vinted purchases',
    p: [
      'Automatic import of your eBay purchases, auctions and tracking, with prices converted to euros.',
      'Vinted purchases by screenshot or link, parcel tracking, monthly budget and spending chart.',
    ],
  },
}
