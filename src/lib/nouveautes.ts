// Nouveautés visibles par les membres (la plus récente en premier). Utilisé par la page /nouveautes et par la fenêtre « Quoi de neuf ».
// À compléter à chaque mise à jour visible : la fenêtre s'affiche une fois pour chaque nouvelle première entrée.
import type { Lang } from '@/lib/LangContext'

export type Entry = { date: string; titre: string; points: string[] }

// Traductions des entrées : un fichier par langue (nouveautes.en.ts, .de.ts, .es.ts, .it.ts), indexé par le TITRE FRANÇAIS de l'entrée.
// « t » = titre traduit, « p » = les points traduits, dans le même ordre. À chaque nouvelle entrée ci-dessous, ajouter la traduction dans les 4 fichiers
// (sinon le texte français s'affiche en secours : une entrée sans traduction n'est pas terminée).
export type NewsTr = { t: string; p: string[] }

const NEWS_LOADERS: Record<Exclude<Lang, 'fr'>, () => Promise<Record<string, NewsTr>>> = {
  en: () => import('./nouveautes.en').then(m => m.en),
  de: () => import('./nouveautes.de').then(m => m.de),
  es: () => import('./nouveautes.es').then(m => m.es),
  it: () => import('./nouveautes.it').then(m => m.it),
}

export async function loadNewsTr(lang: Lang): Promise<Record<string, NewsTr>> {
  if (lang === 'fr') return {}
  try { return await NEWS_LOADERS[lang]() } catch { return {} }
}

/** Titre et points d'une entrée dans la langue demandée (français si la traduction manque ou ne correspond pas). */
export function localizedEntry(e: Entry, tr: Record<string, NewsTr>): { titre: string; points: string[] } {
  const x = tr[e.titre]
  return x && x.p.length === e.points.length ? { titre: x.t, points: x.p } : { titre: e.titre, points: e.points }
}

const FR_MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
/** « 30 novembre 2026 » (ou « 1er novembre 2026 ») écrit dans la langue demandée. */
export function newsDate(fr: string, locale: string): string {
  const m = fr.match(/^(\d+)(?:er)?\s+(\S+)\s+(\d{4})$/)
  const mi = m ? FR_MONTHS.indexOf(m[2].toLowerCase()) : -1
  if (!m || mi < 0) return fr
  try { return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(+m[3], mi, +m[1]))) } catch { return fr }
}

export const ENTRIES: Entry[] = [
  {
    date: '30 novembre 2026', titre: 'Joueur mystère : un indice « actuel ou ancien » et un affichage plus clair',
    points: [
      'Joueur mystère : un badge te dit dès le début si le joueur du jour est un joueur actuel (badge bleu clair) ou un ancien joueur retraité (badge doré). Il est affiché sous ton numéro d’essai.',
      'Le changement de joueur à minuit (heure de Paris) est maintenant décidé par le serveur : tout le monde bascule en même temps, même si l’heure de ton téléphone est fausse.',
      'Sur téléphone, la fin de partie est plus compacte : la figurine à côté de son nom, et le récapitulatif resserré.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Joueur mystère NBA, thème jour retravaillé et galeries plus fidèles',
    points: [
      'Nouveau jeu : le Joueur mystère. Chaque jour, un joueur NBA (actuel ou ancien) à trouver en 8 essais. C’est le même pour tout le monde et il change à minuit, heure de Paris. Les cases se colorent (équipe, conférence, division, poste, taille, âge, numéro, pays) pour t’aider, et à la fin tu vois sa figurine, avec un lien vers ses cartes. Il est sur l’accueil (tu peux le déplacer ou le masquer avec « Personnaliser ») et sur sa page.',
      'Thème jour : nouveau fond crème et textes bleu marine. Sur l’accueil, Pronos, les jeux (carte du jour, packs, joueur mystère) et « Visite guidée » sont lisibles et alignés sur le même style de cadres.',
      'Galeries : le fond que tu choisis s’affiche maintenant pleinement en thème jour, avec des textes, un onglet actif et des cadres de cartes adaptés. Au survol, une carte projette une ombre à la couleur de son cadre.',
      'Fil d’Ariane (« Setlist › Joueur », etc.) sur les fiches joueur, les équipes, les sets, les cartes, les teams et la modification d’une annonce d’échange.',
      'Packs : l’inventaire affiche maintenant toutes tes cartes tirées (il s’arrêtait à 1000), et les tirages évitent mieux celles que tu as déjà.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Bobbleheads de football américain (NFL), recherche avec les têtes',
    points: [
      'Les figurines NFL arrivent : 100 joueurs avec leur tête, sur le maillot de leur équipe (page joueur, galerie, Mes PC).',
      'Les 32 équipes NFL ont leurs 3 tenues aux vraies couleurs : domicile, extérieur et alternative, avec le bon numéro et la bonne police.',
      'Dans Mes PC, choisir l’équipe ou la tenue d’un joueur NFL ne propose plus que des équipes NFL.',
      'Recherche : pour les joueurs qui ont une figurine, leur tête s’affiche à la place des initiales.',
      'Les nouvelles têtes et tenues apparaissent tout de suite, sans attendre que ton navigateur vide son cache.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Accueil mobile : pseudo toujours lisible',
    points: [
      'Accueil sur téléphone : ton pseudo n’est plus coupé en haut de l’écran, il reste sur une seule ligne et sa taille s’adapte à sa longueur.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Setlists plus justes, bobbleheads de baseball et galeries améliorées',
    points: [
      'Synchro des setlists : le moteur retrouve bien mieux la bonne ligne de chaque carte (année, collection, numéro, variation). Les cartes sûres sont cochées toutes seules ; quand il hésite, un bouton « À confirmer » te propose la ligne au lieu de cocher au hasard.',
      'Setlists : la liste des sets est maintenant en lignes, avec le top 10 de la draft de l’année et leurs photos en haut (basket, football américain, hockey, baseball). Le top 5 rookies d’un set suit l’ordre de la draft, même pour les anciennes années.',
      'Bobbleheads de baseball : 98 joueurs ont leur figurine, sur leur page, en haut de la galerie et dans Mes PC, avec leurs équipes, leurs tenues et le logo de l’équipe. Quand tu ajoutes un PC, tous les joueurs du site sont proposés.',
      'Galeries : l’en-tête s’adapte (la figurine ne passe plus sur le bouton « … »), les longues descriptions se replient avec « Voir plus », et le 1er, le 2ème et le 3ème du classement s’affichent en or, argent et bronze.',
      'Export vidéo et photo : le thème d’équipe se choisit en deux temps, d’abord le sport puis l’équipe, avec son logo.',
      'Accueil sur téléphone : la carte du jour est refaite (grande carte, deux boutons côte à côte) et la série de jours, la visite guidée et « Quoi de nouveau ? » sont mieux rangés.',
      'Thème jour : le texte est de nouveau lisible partout où il ne l’était pas (pages de set, événements, sorties, filtres de la galerie).',
      'Corrections : une vente eBay ne s’enregistre plus en double quand l’acheteur paie, l’ajout de plusieurs cartes d’un coup refonctionne, et les boutons des packs ne chevauchent plus la carte.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Bobbleheads : nouveaux maillots NBA et numéros par équipe',
    points: [
      'Nouveaux maillots : les figurines NBA portent maintenant de vrais maillots d’équipe, avec le mot ou le logo de l’équipe sur la poitrine, pour les tenues domicile, extérieur, alternative et légendaire (Bobcats et SuperSonics compris).',
      'Numéros : chaque maillot a sa police, sa taille et sa position de numéro. Certains maillots n’ont pas de numéro, d’autres un logo posé à la main.',
      'Équipes passées : quand tu choisis une équipe où le joueur est passé, la figurine affiche le numéro qu’il y a porté le plus longtemps.',
      'Packs : l’écran d’ouverture est recentré, sans défilement, et le compteur ne passe plus sous les boutons.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Visite guidée et pack plus lisible',
    points: [
      'Visite guidée : à ta première connexion, un tour rapide de l’accueil, puis de ta galerie, te guide pas à pas pour ajouter ta première PC et ta première carte. Elle est traduite dans toutes les langues du site.',
      'Tu peux la relancer quand tu veux : bouton « Visite guidée » sur l’accueil ou sur la page Tutoriel, avec des mini-tutos (importer une carte, trades, setlists, galerie, jeux).',
      'Packs : le compteur de réserve ne passe plus par-dessus le haut du pack, plus facile de trancher.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Packs : doublons, week-end bonus et nouveau pack',
    points: [
      'Nouveau pack, avec une ouverture en trait de coupe : la bande du haut se lève sous ton doigt puis tombe. Le dos des cartes prend la couleur de leur rareté, avec des sons et une ambiance selon ta meilleure carte.',
      'Chaque carte te dit si elle est NOUVELLE ou en double (×2, ×3…). Les cartes que tu as déjà sont moins souvent retirées. 15 doublons s’échangent contre un pack bonus du thème de ton choix (mixte, basket…), aussi dans « Mes cartes ».',
      'Week-end bonus : le samedi et le dimanche, un pack toutes les 30 minutes. Tu peux partager l’affiche de ton tirage.',
      'Sur l’accueil, tu peux maintenant tout réorganiser ou masquer, bloc par bloc (galerie, raccourcis, recherche, pronos, pépites, podium…). Pronos plus lisibles.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Les packs de cartes arrivent sur l’accueil',
    points: [
      'Un pack gratuit toutes les heures (10 en réserve) : tranche-le et six vraies cartes de la base sortent l’une derrière l’autre, de commune à légendaire. Au moins 1 rare garantie, et une carte épique garantie après 10 packs sans.',
      'Après le tirage : wishlist, lien vers le set, et partage sur Discord des cartes épiques et légendaires. « Mes cartes tirées » garde ton historique, avec tri et filtres.',
      'L’accueil affiche la carte du jour et le pack côte à côte, et se charge plus vite. Sur téléphone, le menu d’une collection de la galerie s’ouvre enfin au toucher.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Team Sets sur les pages de set',
    points: [
      'Sur chaque page de set, la section « Team Sets » liste les franchises avec leur vrai total de cartes (parallèles et couleurs exclus), classées de A à Z.',
      'Un clic sur une franchise ouvre toutes ses cartes du set, série par série, avec une case pour les cocher et un bouton « Tout cocher ».',
      'Le menu du haut est plus grand et plus lisible, avec « Checklist » et « Team Sets ».',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Les pages de set refaites',
    points: [
      'Chaque set a une page plus riche : chiffres clés (cartes, cartes de base, rookies, signées et reliques, séries, parallèles), barre de navigation et ta progression en haut.',
      'Top 5 rookies : les 5 premiers choix de la draft de l’année, avec leur photo et leur nombre de cartes dans le set. Plus les rookies signés à chasser et une recherche « qui a signé ? ».',
      'Les cartes du set se parcourent par série (base, inserts, signatures, reliques, parallèles), en grille ou en liste, avec ce que tu possèdes et ce qu’il te manque. Franchises et rainbow complètent la page.',
      'Pour cocher tes cartes ou gérer ta wishlist, le bouton « Cocher mes cartes » ouvre l’ancienne page de suivi.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Tes PC deviennent des boîtes de figurines',
    points: [
      'Galerie, onglet Objectifs : chaque PC joueur est une boîte de figurine façon Funko Pop. Le bobblehead est dans la boîte, aux couleurs de son équipe, avec tes cartes en haut à gauche (l’anneau vert se remplit avec ta progression) et le nom en script. Les PC sans figurine prennent la photo du joueur, les PC équipe prennent le logo.',
      'Bouton maillot en haut à droite : choisis la tenue de ton bobblehead (domicile, extérieur, alternative, légendaire) dans n’importe quelle équipe : celle du joueur, celles où il est passé, ou toutes les autres, y compris Charlotte Bobcats et Seattle SuperSonics. Le choix se voit aussi dans l’en-tête de ta galerie.',
      'Pages joueur : un menu déroulant « Classement complet » affiche les 100 premiers collectionneurs du joueur.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Annonces Trades au style du site',
    points: [
      'La fenêtre d’une annonce (photo, infos, vendeur, boutons) reprend le style du site : fond marine, angles droits, typo titre. Plus lisible sur téléphone.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Plus de bobbleheads et Trades sur téléphone',
    points: [
      'Bobbleheads : 356 joueurs ont maintenant leur figurine sur leur page, et d’autres arrivent chaque jour.',
      'Trades sur téléphone : la recherche, l’équipe et les boutons RC / Auto / Patch / Num restent visibles, le reste des filtres se déplie. Les annonces s’affichent deux par ligne.',
      'Offres sur téléphone : la fenêtre d’offre passe en priorité (cartes, total, remises, prix) et le profil du vendeur se réduit à un petit bandeau, le tout sur un seul écran.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Trades refaits, offres groupées et exports vidéo fluides',
    points: [
      'Trades : nouvelle page avec un rail de filtres à gauche (recherche, type, sport, tags RC / Auto / Patch / Num, équipe, année, tri) et des annonces en ticket : nom du joueur en grand, équipe, infos de la carte, barre d’atouts et prix.',
      'Offres : tu peux choisir plusieurs cartes d’un même vendeur et proposer un prix pour le tout, avec des boutons −5 / −10 / −15 % (un second clic retire la remise) ou ton propre prix. Le profil du vendeur s’affiche à côté, comme dans sa galerie. Une offre dure maintenant 7 jours.',
      'Ajout / modification d’une carte : le champ prix est toujours là, même hors vente, avec un interrupteur Public (étiquette sur la carte) / Privé (visible par toi seul).',
      'Exports vidéo (carte, collection, bilan de l’année) : toujours en 60 images par seconde et en pleine qualité, sur tous les appareils (MP4).',
      'Accueil : la carte à gratter est beaucoup plus fluide sur ordinateur. Galeries : un logo Memorabilius animé s’affiche pendant le chargement.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Recherches de cartes jusqu’à 30 fois plus rapides',
    points: [
      'Cartes d’un joueur, « mêmes cartes chez d’autres membres », cartes d’une équipe, nombre de cartes à vendre et plan du site : ces recherches utilisent maintenant l’index de la base au lieu de parcourir toute la table de cartes (de 1,7 s à quelques dizaines de millisecondes pour les plus lourdes).',
      'Séries d’un joueur et badges au démarrage de l’app : résultats gardés en mémoire partagée, la base est moins sollicitée.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Premières visites plus rapides et site plus léger',
    points: [
      'Pages joueur et équipe : la première visite (après une mise à jour ou une semaine sans visite) prenait 5 à 8 secondes à cause d’un service externe de la NBA qui ne répondait plus. Le délai d’attente est réduit, ces pages s’ouvrent bien plus vite.',
      'Moins de charge sur ton ordinateur et ton téléphone : les images n’animent plus leur effet de chargement en continu une fois affichées (surtout visible en galerie).',
      'Accueil : le bloc Pronos n’a plus de cadre de fond et suit la largeur de l’écran ; la section TCG, l’annuaire, les pages équipe et la page publique d’une carte s’élargissent aussi sur les grands écrans.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Pages joueur plus rapides et fin de l’erreur à l’ouverture',
    points: [
      'Pages joueur : la recherche des cartes d’un joueur passe par une nouvelle fonction de la base qui utilise l’index des noms, elle ne parcourt plus toute la table de cartes (1,7 s en moyenne avant, quelques dizaines de millisecondes maintenant).',
      'Accueil : la page « Une erreur est survenue » qui s’affichait parfois à l’ouverture du site ou de l’app pour les membres connectés est corrigée (module Pronos).',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Site plus rapide et plus léger',
    points: [
      'Navigation : le profil, les notifications et l’état « en ligne » ne sont plus redemandés à chaque page, les pages s’enchaînent avec moins d’attente.',
      'Statistiques : seules les visites des galeries sont comptées (badges de vues et récapitulatif hebdomadaire inchangés), le reste du site n’envoie plus de requête à chaque page.',
      'Pronos, pages équipe et QR du site : réponses gardées en mémoire quelques minutes, elles s’affichent plus vite.',
      'En coulisses : base de données allégée (règles de sécurité optimisées), dépendances inutiles retirées, site plus léger à déployer.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Galerie : 6 cartes par ligne sur grand écran',
    points: [
      'Sur les écrans 1440p et plus, la grille de la galerie affiche 6 cartes par ligne (10 en affichage compact) au lieu de 5 (8), pour que les cartes ne deviennent pas immenses. Rien ne change sur les écrans plus petits.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Le site s’adapte aux grands écrans',
    points: [
      'Sur les écrans larges (1440p, 4K), la galerie, les pages joueur, la recherche, les échanges et le pied de page utilisent maintenant la largeur de l’écran au lieu de rester bloqués à 1400 px. Rien ne change sur les écrans plus petits.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Offres de prix, classement par joueur et site plus rapide',
    points: [
      'Offres : sur une carte à vendre de l’onglet Annonces, le bouton « Faire une offre » te permet de proposer un prix. Aucun paiement sur le site : si le vendeur accepte, la suite se passe entre vous.',
      'Vendeurs : quand un membre met une de tes cartes à vendre en favori, tu peux lui proposer un prix. Il accepte ou refuse comme pour une contre-offre. Un nouvel onglet « Offres de prix » dans Échanges regroupe les offres reçues et envoyées avec leur état.',
      'Classement par joueur : ta page joueur affiche « Top x % » des collectionneurs de ce joueur, et la galerie l’affiche en petit au-dessus de chaque bobblehead de tes PCs. Les trois premiers sont indiqués 1er, 2ème et 3ème.',
      'Bobbleheads : 146 joueurs ont maintenant leur figurine, avec 7 nouveaux (Beringer, OG Anunoby, Nolan Traoré, Myles Turner, Chet Holmgren, Coby White et Rayan Rupert). D’autres arrivent chaque jour.',
      'Profil sur téléphone : « Suivre » à côté de « ⋯ » avec le même style, « Comparer » et « Signaler » dans le menu « ⋯ », la note d’échange sous les abonnés, les gros nombres des statistiques qui ne se chevauchent plus et le pseudo qui ne s’écrit plus à la verticale. Sur ordinateur, les figurines des PCs sont plus serrées.',
      'Pages joueur : les joueurs au nom avec apostrophe (Shaquille O’Neal, De’Aaron Fox, Kyle O’Quinn…) affichent maintenant leur numéro, poste, taille, poids, âge et historique des équipes.',
      'Rapidité : accueil, galeries, pages joueur et viewer 3D envoient beaucoup moins de requêtes à la base de données et se rechargent plus vite.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Pages joueur et équipe bien plus rapides',
    points: [
      'Pages joueur et équipe : elles s’affichaient en environ 10 secondes ; elles sont désormais gardées en mémoire et s’ouvrent presque instantanément après la première visite.',
      'Les cartes des collectionneurs qui partagent un fichier CSV ne ralentissent plus l’ouverture : celles qui ne sont pas encore prêtes sont récupérées en arrière-plan et apparaissent à la visite suivante.',
      'Galerie sur téléphone : le bouton « ⋯ » et le bouton de personnalisation sont côte à côte, avec le même style, « + Ajouter » reste en dessous.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Bobbleheads, galerie sur téléphone et onglet Rencontre',
    points: [
      'Bobbleheads : 139 joueurs ont déjà leur figurine sur leur page, et d’autres arrivent chaque jour. Ceux qui n’en ont pas encore gardent leur photo.',
      'Même maillot pour toute une équipe : une figurine porte le maillot et le numéro de son équipe (ou de l’équipe où le joueur a le plus joué pour les retraités), comme Iverson avec les 76ers. Jimmy Butler et Jimmy Butler III affichent la même figurine.',
      'Galerie : les figurines des joueurs de tes PCs s’affichent dans l’en-tête de ton profil, posées sur la ligne des statistiques. Le bandeau « Top x % des collectionneurs » est retiré de l’en-tête.',
      'Téléphone : profil plus compact (photo plus petite avec le pseudo à côté, logos des équipes favorites sur la même ligne, abonnés et bio resserrés, bouton Discord à la taille des autres réseaux) et page joueur avec la figurine à gauche, comme sur ordinateur.',
      'Échanges : un nouvel onglet « 🤝 Rencontre » pour les salons. Il affiche ton QR ; l’autre collectionneur le scanne (avec l’appareil photo de son téléphone ou le bouton « Scanner un QR ») et voit d’un coup ce qu’il a pour toi et ce que tu as pour lui, avec le bouton « Proposer un échange ».',
      'Wishlist : en mode salon, un bouton « Mon QR de rencontre » ouvre directement cet onglet.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Pages joueurs : nouveau look et bobbleheads',
    points: [
      'Page joueur : nouveau bandeau avec le nom en grand, étiquettes (numéro, poste, taille, poids, âge) et frise des équipes avec leurs logos. Les couleurs du bandeau et des valeurs suivent l’équipe du joueur.',
      'Bobbleheads : les joueurs qui en ont un affichent leur figurine, avec le maillot et le numéro de leur équipe actuelle (ou de l’équipe où ils ont le plus joué pour les retraités). Les autres affichent leur photo à la place.',
      'Checklist : elle est repliée au départ et ne se charge que quand tu l’ouvres (aussi sur les pages équipe).',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Listes de cartes plus rapides',
    points: [
      'Pages joueur et équipe : la liste « Dans les collections » se charge beaucoup plus vite quand tu fais défiler ou que tu changes un filtre (RC, auto, patch, tri…). La recherche n’est faite qu’une fois, puis tout se fait sans attendre.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Classeurs plus légers, flèches dans le viewer',
    points: [
      'Classeurs : une galerie avec beaucoup de classeurs charge bien moins. L’onglet n’affiche que les tranches (couleur, couverture, nombre de cartes) ; les cartes d’un classeur ne se chargent que quand tu l’ouvres. Au-delà de 120 classeurs, chaque dossier est replié (« Afficher les N classeurs »).',
      'Viewer 3D : le balayage du doigt pour changer de carte est remplacé par deux flèches discrètes à gauche et à droite, pour ne plus gêner la rotation de la carte.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Signalement refait, profils avec beaucoup de classeurs',
    points: [
      'Profil : le bouton « Signaler » a un vrai drapeau et le même format que « Comparer », à la place de l’émoji rouge isolé.',
      'Classeurs : un profil avec énormément de classeurs ne fait plus ramer ni planter l’app. Les étagères s’affichent par morceaux (72 classeurs, puis « Afficher plus ») et les compteurs de cartes ne sont chargés que pour les classeurs visibles.',
    ],
  },
  {
    date: '30 novembre 2026', titre: 'Cartes vendues : affichage corrigé',
    points: [
      'Galerie : marquer une carte comme vendue, réservée ou à vendre ne touche plus les autres cartes qui ont la même photo. Elles n’affichent plus « VENDU » à tort.',
      'Échanges : les cartes déjà vendues ne sont plus proposées aux autres membres (annonces, correspondances de wishlist, Swipe).',
    ],
  },
  {
    date: '29 novembre 2026', titre: 'Mon année en cartes en vidéo, alertes eBay, avis d’échange en vitrine',
    points: [
      'Galerie : en décembre seulement, comme un bilan annuel, un bandeau en haut du site, une bannière dans ta galerie et le menu « 📅 Mon année en cartes » ouvrent une vidéo verticale de 16 secondes (et une image) avec tes chiffres de l’année : cartes ajoutées, mois le plus actif, atouts RC / auto / patch, marque n° 1 et tes trois plus belles cartes (celles de ton Grail Wall d’abord, puis les plus rares, jamais selon le prix). Tout est calculé sur ton appareil.',
      'Wishlist : quand une carte a un prix cible, le site cherche chaque matin des annonces eBay à ce prix ou moins (port compris quand il est connu) et te prévient. Un lien « Chercher sur Vinted » ouvre la recherche pré-remplie (Vinted n’a pas d’alertes automatiques possibles).',
      'Galerie : un squelette (en-tête, onglets, grille grise) s’affiche tout de suite à l’ouverture, à la place de l’écran vide. Annuaire : toute la ligne d’un collectionneur ouvre sa galerie, pas seulement son pseudo.',
      'Galerie : l’onglet Commentaires affiche en vitrine les avis positifs (4 ou 5 étoiles avec un mot) laissés par les partenaires d’échange.',
    ],
  },
  {
    date: '28 novembre 2026', titre: 'Photos de setlist plus justes, messages traduits, mentions, Rainbows',
    points: [
      'Setlists : les photos affichées sur chaque ligne viennent maintenant uniquement d’une carte qui est exactement cette ligne (même set, même numéro, même parallèle). Fini les cartes d’un autre set.',
      'Parallèles : une étoile ☆ sur chaque parallèle qui te manque l’ajoute à ta wishlist, sans quitter la carte.',
      'Objectifs : un nouvel onglet « 🌈 Rainbows » liste les joueurs dont tu collectionnes les parallèles, avec ta progression.',
      'Setlists : des flèches « ← 2019-20 Prizm » et « 2021-22 Prizm → » pour passer d’une saison à l’autre de la même collection.',
      'Messages : un bouton « 🌐 Traduire » sous les messages reçus, vers ta langue. Un avertissement apparaît aussi quand un message propose un paiement qui ne protège pas l’acheteur (PayPal « amis et famille », paiement hors du site…).',
      'Commentaires : tape « @ » puis le début d’un pseudo pour mentionner un membre, qui reçoit une notification.',
      'Échanges : si tu collectionnes un set (au moins 10 cartes cochées), tu es prévenu quand une carte qui te manque dedans est mise à l’échange (une notification par jour au maximum).',
      'Viewer 3D : sur une carte qui n’est pas rangée dans un set, des suggestions apparaissent sous « Placer dans un set » : collection probable si elle n’en a pas, ou variations existantes si la sienne n’est pas dans la checklist. Un clic corrige la carte et la range.',
      'Setlists : en signalant « Image incorrecte » sur une photo, tu la masques pour toi ; quand deux membres différents la signalent, elle est retirée de la ligne.',
    ],
  },
  {
    date: '27 novembre 2026', titre: 'Setlists : qui a la carte qui te manque ?',
    points: [
      'Viewer 3D : un volet « Parallèles » (fermé de base) sous les boutons de la carte. Il liste toutes ses déclinaisons dans le set (Silver, Gold, Red…), celles que tu as (✓) et celles qui te manquent, avec ta progression. Un clic sur une parallèle ouvre sa carte en 3D, la tienne ou celle d’un autre membre.',
      'Setlists : sur une ligne qui te manque, un badge vert « 👥 3 l’ont » apparaît quand d’autres membres ont exactement cette carte (même set, numéro et variation) à échanger. Un clic te montre qui, avec un lien vers leur galerie.',
    ],
  },
  {
    date: '26 novembre 2026', titre: 'La carte suit l’inclinaison de ton téléphone',
    points: [
      'Viewer 3D sur téléphone : la carte s’incline légèrement (15° au maximum) quand tu bouges ton téléphone, avec un reflet doux par-dessus. La photo n’est jamais modifiée. Sur iPhone, le site demande l’autorisation du capteur de mouvement au premier toucher.',
      'Pronos : un bouton « Masquer les scores » cache les scores des matchs terminés (et les bilans). Touche « Voir le score » pour révéler un match, ou « Tout révéler ce jour ». Pratique si tu regardes les matchs en différé.',
      'Setlists : tu vois maintenant l’état de tes demandes (demandée, en cours, ajoutée) et celles des autres membres, avec un bouton « Moi aussi » pour dire que tu veux la même. Tu reçois une notification quand ta setlist est ajoutée.',
    ],
  },
  {
    date: '25 novembre 2026', titre: 'Le Défilé, notifications regroupées, revue de lot',
    points: [
      'Nouveau « Défilé » (sur téléphone, à la place du mode Story) : tes cartes défilent en perspective, celle du centre de face et les autres inclinées de chaque côté. Fais-les glisser du doigt, touche celle du centre pour l’ouvrir.',
      'Notifications : les « j’aime » sur une même carte le même jour sont regroupés en une ligne, avec les avatars empilés (« Alex, Julie et 18 autres ont aimé votre carte »). Un toucher affiche le détail.',
      'Annuaire : l’aperçu d’un collectionneur reste ouvert quand tu vas dessus, avec ses équipes favorites et deux boutons (Voir la galerie, Écrire).',
      'Galerie sur téléphone : balaye l’écran vers la gauche ou la droite pour passer à l’onglet voisin.',
      'Ajout en lot : un bouton « Vérifier les cartes » à la fin. Les cartes défilent en grand : glisse à droite si c’est juste, à gauche pour corriger les champs sans quitter la revue.',
    ],
  },
  {
    date: '24 novembre 2026', titre: 'Recherche dans mes cartes et nettoyage des noms',
    points: [
      'Recherche du haut de page : tes propres cartes apparaissent maintenant dans les suggestions, dans un groupe « Mes cartes », avec un filtre pour ne voir que celles-ci.',
      'Nettoyer mes noms : si un même joueur ou une même équipe est écrit de plusieurs façons dans ta galerie (« Lebron James » et « LeBron James », « Sixers » et « Philadelphia 76ers »), un bandeau te propose de les unifier. Rien n’est modifié sans ton accord, et s’il n’y a rien à unifier, rien ne s’affiche.',
    ],
  },
  {
    date: '23 novembre 2026', titre: 'Trades : brouillons d’offres et relance',
    points: [
      'Brouillons d’offres : si tu fermes la fenêtre d’une offre sans l’envoyer, elle est gardée sur ton appareil. Tu la retrouves dans « Mes échanges », section « Brouillons d’offres », et en rouvrant l’échange avec le même membre.',
      'Relancer une offre : quand une offre reste sans réponse depuis 3 jours, un bouton « Relancer » envoie un rappel poli au membre. Une nouvelle relance est possible 3 jours plus tard.',
      'Nouvel onglet « Swipe » : les cartes à échanger des autres membres défilent en plein écran. Glisse à droite pour aimer, à gauche pour passer. Si l’autre a aussi aimé une de tes cartes, c’est un match et l’offre s’ouvre déjà préparée. Un « j’aime » reste invisible tant qu’il n’y a pas de match.',
      'Swipe : le bouton « Filtres » en haut à droite permet de ne voir que certaines cartes (équipe, joueur, collection, année, RC, auto, patch). Tes filtres sont gardés.',
      'Fenêtre d’échange : elle affiche maintenant toutes les cartes des deux membres, même au-delà de 1 000 cartes.',
    ],
  },
  {
    date: '22 novembre 2026', titre: 'Mes decks : il te manque combien de cartes ?',
    points: [
      'Nouvelle page « Mes decks » : colle la liste d’un deck (une carte par ligne, ex. « 4 Dracaufeu ex »), le site la compare avec les cartes à jouer de ta galerie et te dit combien de cartes il te manque, avec la liste à copier.',
      'Fiche d’une carte à jouer : un lien « Toutes les cartes de ce personnage » vers la page du personnage.',
    ],
  },
  {
    date: '21 novembre 2026', titre: 'TCG : accueil dédié, guide, annonces et ajout en lot',
    points: [
      'Accueil : un bloc « TCG » avec tes jeux, le nombre de cartes, la valeur estimée de ta collection et des accès rapides. Avec le réglage « TCG » seul, les pépites et podiums de sport sont masqués.',
      'Le choix « Sport / TCG / Les deux » est maintenant aussi dans le menu ⚙️ en haut et à l’inscription.',
      'Ajout en lot : choisis le type de cartes (Sport ou un jeu) pour tout le lot.',
      'Annonces et échanges : état, langue et édition des cartes à jouer, et filtre TCG.',
      'Nouveau guide des cartes à jouer : /tcg.',
      'Ajout de carte : le bouton « Ajouter à ma galerie » revient en bas du formulaire, comme avant.',
    ],
  },
  {
    date: '20 novembre 2026', titre: 'Cartes à jouer (TCG) : Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece',
    points: [
      'Nouveau réglage « Je collectionne » (Paramètres) : Sport, TCG ou Les deux. Avec « TCG » seul, les pronos disparaissent de ton accueil.',
      'Ajout d’une carte : choisis le type (Sport ou un jeu). Une carte à jouer a ses propres champs : extension, numéro, rareté, finition, langue, édition et état (de Mint à Poor, comme sur Cardmarket).',
      'Recherche de carte : tape le nom et la fiche se remplit toute seule (Pokémon et Magic), avec le prix en euros quand il existe.',
      'Scan IA : l’appareil reconnaît aussi les cartes à jouer et remplit le jeu, l’extension, le numéro, la rareté et la langue.',
      'Galerie : filtres Sport / TCG / par jeu, pastilles sur les cartes, recherche par numéro (ex. 025/165), rareté, langue ou édition.',
      'Progression par extension pour les cartes Pokémon (ex. 42 / 172), et prix Cardmarket (Pokémon) ou Scryfall (Magic) dans la fiche d’une carte.',
    ],
  },
  {
    date: '19 novembre 2026', titre: 'Cartes multi-équipes : chaque équipe a ses cartes',
    points: [
      'Cartes avec plusieurs équipes (échange, anciens coéquipiers…) : dans les listes et les filtres, chaque équipe apparaît seule (Boston Celtics, Philadelphia 76ers, Toronto Raptors…) au lieu d’une longue ligne. La carte est trouvée dans chacune de ses équipes.',
      'Ça s’applique au filtre « Équipe » de la galerie, à « Équipe en tête », à l’export de galerie et au filtre de la fenêtre d’échange.',
    ],
  },
  {
    date: '18 novembre 2026', titre: 'Galerie plus rapide, envois de photos accélérés, aide au cadrage retirée',
    points: [
      'Galerie : elle ne télécharge plus que les informations utiles à l’affichage, l’aperçu de chargement utilise les petites miniatures et a la même hauteur que les vraies cartes (plus de saut de page), et ta dernière galerie s’affiche tout de suite à l’ouverture pendant que les données fraîches arrivent.',
      'Recherche : taper reste fluide même sur une très grosse collection.',
      'Viewer 3D : il se prépare dès que tu touches ou survoles une carte, donc il s’ouvre plus vite.',
      'Ajout de cartes (une par une et en lot) : la photo, sa version HD et sa miniature partent en même temps, donc l’envoi est plus court.',
      'Navigation : « Ma galerie » va directement à ta galerie, sans redirection.',
      'Site plus léger : seules la langue française et la langue choisie sont chargées (avant : les cinq), donc les pages s’ouvrent plus vite.',
      'Accueil : le calcul de tes pronos gagnés n’est plus relancé à chaque visite, et le résumé de tes échanges est gardé 1 minute : l’accueil s’affiche plus vite quand tu y reviens.',
      'Appareil photo : l’aide au cadrage est retirée (elle ralentissait l’appareil).',
    ],
  },
  {
    date: '17 novembre 2026', titre: 'Zoom de l’appareil mémorisé, accueil plus clair, photo plus rapide',
    points: [
      'Appareil photo : ton dernier zoom est retenu pour chaque objectif et réappliqué à l’ouverture (plus besoin de recliquer plusieurs fois sur « + »).',
      'Appareil photo : la photo est traitée plus vite une fois prise (moins de décodages inutiles).',
      'Accueil : tes objectifs s’affichent en anneaux de progression avec les chiffres (ex. 430/500).',
      'Accueil : le message de bienvenue s’adapte à l’heure, au week-end et à ta langue.',
      'Accueil : les pronos montrent d’abord 3 matchs, avec un bouton pour voir les autres : l’écran est plus lisible.',
      'Badges : l’infobulle ne dépasse plus de l’écran sur téléphone.',
    ],
  },
  {
    date: '16 novembre 2026', titre: 'Exports vidéo et image, mode Story, galerie plus légère, alertes de vente',
    points: [
      'Export image et vidéos (menu « ⋯ » de ta galerie) : plusieurs cartes dans un même export. Une vidéo qui enchaîne tes cartes (transition et durée au choix), une planche de contact, ou un carrousel prêt à poster (une image par carte).',
      'Exports : format 9:16 (story), 4:5, 1:1 ou 16:9, et trois modèles (Sobre, Néon, Vitrine). Les cartes sont choisies et rangées comme tu veux, ou prises parmi tes plus précieuses (les 1/1 d’abord), tes dernières ajoutées ou au hasard. Tout est créé sur ton appareil.',
      '« Export assurance / données » : l’ancien export reste dans son entrée à part.',
      'Mode Story (sur téléphone) : tes cartes une par une en plein écran, à faire défiler du doigt.',
      'Galerie plus légère : la grille charge des miniatures environ 3 fois plus petites que les photos (le viewer 3D garde toujours la photo complète). Pour tes anciennes cartes, un bandeau en haut de ta galerie te propose de les créer en un clic. Elles sont aussi gardées pour le mode hors ligne.',
      'Grosses galeries : chez un visiteur, les cartes au-delà de 1000 n’arrivent qu’au moment où on en a besoin.',
      'Menu « ⋯ » de la galerie plus court : « Partager » regroupe le lien et le Multi-QR, la plaque de salon n’y figure plus.',
      'Messages : une recherche en haut de la liste retrouve un membre ou un message.',
      'Sorties : sous chaque set, « 🎯 N joueurs de ta wishlist dans ce set ».',
      'Mes ventes : alertes sur tes annonces eBay (nouvelle enchère, nouveaux suiveurs, fin dans 1 h, vendu ou sans acheteur) et rappel des colis à expédier. Chaque alerte se règle dans « 🔔 Alertes ».',
      'Retrait du mode mosaïque de la galerie.',
    ],
  },
  {
    date: '15 novembre 2026', titre: 'Aide au cadrage, réessai carte par carte, galerie plus fluide',
    points: [
      'Appareil photo : le cadre passe au vert quand ta carte est bien alignée. Un bouton « Aide au cadrage » en haut à gauche permet de le couper.',
      'Quantité par carte : le champ « Exemplaires » est disponible dans la fiche de la carte, et « ×3 » s’affiche sur la vignette et dans le viewer.',
      'Ajout en lot : chaque carte en échec a son bouton « Réessayer cette carte ». Si le détecteur de coins est indisponible, la photo est ajoutée telle quelle au lieu d’échouer, et tu peux régler les coins ensuite.',
      'Viewer 3D : la carte s’ouvre sans clignotement, et la barre de filtres de la galerie ne repasse plus par-dessus.',
      'Galerie : moins de calculs à chaque action, donc plus fluide sur les grosses collections (ouverture d’une carte, recherche, filtres).',
    ],
  },
  {
    date: '14 novembre 2026', titre: 'Ajout en lot plus sûr, quantité par carte, viewer sans clignotement',
    points: [
      'Ajout en lot : les coins de chaque photo sont détectés dès qu’elle arrive dans la liste. Quand le recadrage est douteux, la carte porte une pastille « Recadrage à vérifier » et un bouton « Régler les coins » ouvre le même réglage que pour une carte seule.',
      'Ajout en lot : si la page se ferme ou plante en plein lot, les cartes pas encore ajoutées sont gardées sur ton appareil et le site te propose de les reprendre au retour.',
      'Ajout en lot : choisis une collection pour tout le lot (ou carte par carte) et coche « À vendre / échanger ».',
      'Quantité par carte : une seule fiche pour plusieurs exemplaires identiques (« ×3 » sur la vignette et dans le viewer). Le champ « Exemplaires » est dans la fiche de la carte.',
      'Viewer 3D : plus de clignotements à l’ouverture ni quand tu modifies une carte (prix, collection…). La vignette que tu touches « grandit » jusqu’au viewer, et l’image haute définition commence à charger dès que tu poses le doigt.',
      'Réseau lent : sur 3G ou en économie de données, la galerie charge des vignettes bien plus légères.',
      'Trade Matching : les cartes s’ouvrent dans le viewer 3D.',
      'Appareil photo : la photo prise correspond maintenant exactement à ce que tu vois à l’écran, avec ou sans zoom.',
      'Corrections : bouton « Masquer » des messages, flèche de retour en haut qui recouvrait les boutons du classeur, menu des pages du classeur illisible en mode sombre, bandeau « Reprendre ton brouillon » sur téléphone.',
    ],
  },
  {
    date: '13 novembre 2026', titre: 'Propositions dans la wishlist, Trade Matching plus juste',
    points: [
      'Wishlist : quand tu écris un joueur ou une équipe, le site te propose les noms exacts (Philadelphia 76ers, Andre Iguodala…). Plus de faute d’orthographe qui fait rater une alerte.',
      'Trade Matching : le site ne te propose plus jamais une carte que tu as déjà dans ta collection.',
    ],
  },
  {
    date: '12 novembre 2026', titre: 'Une équipe dans ta wishlist, Trade Matching',
    points: [
      'Échanges : l’onglet « Pour toi » s’appelle maintenant « Trade Matching ».',
      'Wishlist : tu peux maintenant préciser une équipe (par exemple Iguodala chez les 76ers). Les alertes et les échanges ne te proposent alors que les cartes du joueur dans cette équipe.',
    ],
  },
  {
    date: '11 novembre 2026', titre: 'Trouve les meilleurs échanges et un seul prix par carte',
    points: [
      'Échanges, onglet « Pour toi » : le bouton « Chercher les meilleurs partenaires » parcourt les collections et les wishlists de tous les membres, et classe ceux avec qui l’échange est le plus intéressant (score sur 100, valeurs équilibrées, échange parfait).',
      'Dans la fenêtre d’échange, un petit € vert signale les cartes qui sont en Vente/Trade.',
      'Un seul prix par carte : le bloc « Prix de la carte » a maintenant un interrupteur Public / Privé. Public, le prix s’affiche sur la carte ; Privé, il reste visible par toi seul. Fini la valeur estimée à part.',
    ],
  },
  {
    date: '10 novembre 2026', titre: 'Ajout en lot plus fiable et plus clair',
    points: [
      'Ajout en lot : une seule liste de cartes pour les photos, la rafale et les pages de classeur. Tu peux les mélanger sans rien perdre, et retirer une carte la retire vraiment.',
      'Page de classeur : photographie d’abord le recto, puis ajoute le verso quand tu veux. La disposition (3 × 3, 3 × 4…) est devinée toute seule, et les emplacements simplement estimés (pochettes vides ?) ne sont plus ajoutés sans que tu les coches.',
      'Si l’ajout s’arrête (bouton Arrêter, coupure de réseau), tes cartes restent dans la liste : « Reprendre » continue là où ça s’est arrêté et « Réessayer » relance les échecs. Rien n’est ajouté en double.',
      'Les cartes sont envoyées trois par trois, donc beaucoup plus vite. L’écran reste allumé pendant l’envoi et une alerte te prévient si tu quittes la page par erreur.',
      'Moins de plantages sur téléphone avec beaucoup de photos, et un résumé de fin avec un lien direct vers les cartes « À compléter ».',
      'Accueil : les « Dernières pépites » défilent de nouveau toutes seules sur téléphone.',
      'Recherche du haut : des pastilles Tout / Équipes / Joueurs / Membres pour filtrer, et tes dernières recherches proposées dès l’ouverture.',
      'Galerie : après une suppression, tu as 8 secondes pour annuler, avec un compte à rebours bien visible.',
      'Classeur : quand tu déplaces une carte, la pochette visée s’allume, une pastille par page permet de la déposer sur une autre page sans feuilleter, et un message confirme où elle est allée.',
      'Mes ventes : les offres de prix reçues sur tes cartes s’affichent en haut, avec Accepter, Contre-offre et Refuser sans ouvrir les messages.',
      'Wishlist : un prix cible facultatif par carte. Tu es prévenu quand un membre met cette carte en vente à ce prix ou moins.',
      'Cartes à vendre : quand une offre est acceptée, la carte passe en « Réservée » (bandeau orange) et ne reçoit plus d’offres. Le vendeur peut lever la réservation depuis la fiche de la carte.',
    ],
  },
  {
    date: '9 novembre 2026', titre: 'Nouvelle police, onglets plus lisibles, bas de page en colonnes',
    points: [
      'Nouvelle police pour les titres, les noms et les chiffres : lettres plus larges et plus lisibles, avec des accents (É, À, Ç…) à pleine hauteur. Les noms des cartes dans la grille se lisent beaucoup mieux.',
      'Pronos : les scores, les bilans et les noms d’équipes utilisent la même police que le reste du site, et « 76ERS » n’est plus coupé.',
      'Galerie : les onglets (Collection, Classeurs, Objectifs, Badges, Commentaires, Aimées) sont plus grands et la barre est plus fine.',
      'Bas de page en colonnes (Réseaux sociaux, Légal, Communauté) : retrouve-nous sur X et sur Instagram.',
      'Connexion et inscription : le fond de cartes couvre maintenant tout l’écran.',
      'Personnalisation de ta galerie : dans le choix de couleur d’équipe, les pastilles montrent maintenant le logo de l’équipe au lieu de trois lettres.',
      'Grail Wall : chaque pièce maîtresse est maintenant exposée dans un cadre doré ouvragé, avec sa plaque dorée dessous (nom et variante).',
    ],
  },
  {
    date: '8 novembre 2026', titre: 'Une interface plus harmonieuse et plus pratique',
    points: [
      'Messages : séparateurs de jour (Aujourd’hui, Hier…), bulles d’une même personne regroupées, glisse un message vers la droite pour y répondre, glisse une conversation vers la gauche pour la masquer. Les tablettes et les téléphones à l’horizontale affichent aussi la liste et la discussion côte à côte.',
      'Galerie : un appui long sur une carte ouvre un menu rapide (voir, partager, modifier, supprimer), et le cœur « J’aime » rebondit.',
      'Recherche du haut : les résultats sont classés par Équipes, Joueurs et Membres, avec une vignette devant chaque ligne.',
      'Mes achats et Mes ventes : une nouvelle vue « Tableau » avec tri par colonne, en-têtes qui restent en haut et totaux en bas.',
      'Ajout en lot : une pastille sur chaque miniature (roue, coche verte, point d’exclamation) et une barre d’avancement pendant l’envoi.',
      'Connexion et inscription : un mur de vraies cartes en fond et une courte présentation du site à côté du formulaire.',
      'Partout : transitions douces entre les pages, dates relatives écrites de la même façon (« il y a 2 h », « hier »), contour de focus clair au clavier, zones tactiles de 44 px, champs, panneaux et fenêtres au même style, onglet actif souligné dans la barre du bas, clavier du téléphone qui ne recouvre plus les champs.',
      'Galerie personnalisée : les fonds clairs (balles de baseball, tennis, golf, volley) restent lisibles.',
    ],
  },
  {
    date: '7 novembre 2026', titre: 'Page de classeur, offres de prix, galerie personnalisable',
    points: [
      'Ajout en lot : « 📖 Page de classeur ». Prends en photo une page de classeur (recto, puis verso de la page retournée) : les cartes sont repérées et découpées toutes seules, et tu peux réajuster les coins de chacune (lien « coins »).',
      'Ajout en lot : les photos de cartes seules sont maintenant recadrées automatiquement (détection des coins), et un « 🎞️ Mode rafale » garde la caméra ouverte pour enchaîner recto, verso, recto, verso.',
      'Messages : le bouton 💶 te laisse proposer un prix pour une carte à vendre. Le vendeur accepte, refuse ou te répond par un autre prix, et l’offre expire au bout de 48 h.',
      'Galerie : le bouton 🎨 personnalise ta galerie au même endroit : le fond (29 au choix : pelouse, glace, terre battue, piste, matière des balles de basket, tennis, baseball, golf…), la couleur et tes équipes favorites. Tes visiteurs voient ton fond. Les mêmes réglages existent dans Paramètres.',
      'Thèmes de saison : pendant All-Star (février), les playoffs (avril à juin) et Noël, la couleur du site et un liseré en haut de l’écran changent tout seuls. Tu peux les désactiver dans Paramètres, et ta couleur choisie reste prioritaire.',
      'Wishlist : « Mode salon » et « Partager ma wishlist » sont maintenant directement dans l’onglet Wishlist de ta galerie.',
      'Sorties : le bouton Checklist ouvre notre propre setlist, et les checklists des prochaines sorties sont ajoutées automatiquement.',
      'Galerie : en pinçant pour réduire la grille, les noms et les textes des cartes s’adaptent à la taille. Au toucher d’une carte, elle s’agrandit en douceur.',
      'Un seul jeu d’icônes au trait fin dans les menus, un ballon de basket qui rebondit quand tu tires pour actualiser (appli), et un fond d’accueil plus vivant.',
    ],
  },
  {
    date: '6 novembre 2026', titre: 'Ajout en lot, calendrier des sorties, mode salon et plus',
    points: [
      'Ajout en lot : choisis les photos (recto + verso) de plusieurs cartes d’un coup, elles sont identifiées automatiquement. Les cartes non identifiées se complètent ensuite avec « À compléter » dans ta galerie.',
      'Calendrier des sorties de cartes de basket, mis à jour tout seul chaque semaine, avec un agenda à ajouter à ton téléphone. Les prochaines sorties s’affichent aussi en haut des pages Guides et Événements.',
      'Mode salon : sur ta wishlist, un affichage en grosses lignes à cocher « trouvée », gardé sur ton téléphone (marche aussi sans réseau).',
      'Wishlist partageable par lien (en lecture seule), que tu peux arrêter à tout moment.',
      'Messages : répondre à un message en le citant (appui long sur le message, puis « Répondre »).',
      'Ajout de carte : ton brouillon est gardé si tu quittes la page, le bouton « Enregistrer » reste visible en bas, et les petits « ? » expliquent variation, numérotation, grade…',
      'Couleur du site au choix : dans Réglages (page « Paramètres », dans l’app comme sur le site) ou dans la roue crantée sur ordinateur. Le bleu actuel reste le choix par défaut.',
      'Meilleur contraste automatiquement si ton appareil le demande.',
      'Galerie : barre de saut rapide (A–Z ou années) quand tu tries par joueur ou par année, pincement à deux doigts pour changer la taille de la grille, et « Reprendre où tu t’étais arrêté ».',
      'Le bouton Précédent te ramène exactement où tu étais dans la galerie et l’annuaire.',
      '« ⚖ Comparer » sur la galerie d’un membre : ce que tu as et qu’il cherche, ce qu’il a et que tu cherches, et vos cartes en commun.',
      'Recherche vocale (micro) dans la recherche de cartes.',
    ],
  },
  {
    date: '5 novembre 2026', titre: 'Un site plus lisible et plus pratique',
    points: [
      'Menu avatar en haut à droite (ordinateur) : « Mon profil », « Nouveautés » et « Se déconnecter ». Un bouton vert « Quoi de nouveau ? » sur ton accueil, et cette petite fenêtre après chaque mise à jour.',
      'Palette de commandes : Ctrl / ⌘ + K pour aller n’importe où ou chercher une carte.',
      'Fenêtres de confirmation aux couleurs du site pour les suppressions, et boutons « Supprimer » en rouge dans Mes achats et Mes ventes.',
      'Textes plus lisibles (plus petits textes agrandis, gris plus clairs), titres de page plus nets, liens soulignés, champs plus nets avec un contour bleu quand on tape, boutons-icônes plus grands au toucher, fond un peu plus doux.',
      'Galerie : « Partager » et « Modifier » apparaissent au survol d’une carte (ordinateur), nouvelle vue « Mosaïque » où chaque carte garde sa forme, images qui se précisent en chargeant.',
      'Mes achats : évolution des dépenses par rapport au mois dernier.',
      'Annuaire : bascule « Confortable / Compact » pour voir plus de lignes.',
      'Recherche : tes cartes récemment consultées, gardées sur ton appareil. Messages : recherche dans une conversation, avec les mots trouvés surlignés.',
      'Connexion et inscription : alerte « Majuscules activées », correction des fautes d’e-mail (gmial.com…) et message d’erreur plus clair.',
      'Le nombre de notifications non lues s’affiche dans l’onglet du navigateur. La roue de réglages n’a plus de cadre autour.',
    ],
  },
  {
    date: '4 novembre 2026', titre: 'Mes achats : corrections',
    points: [
      'Le total « dépensé ce mois-ci » correspond maintenant au suivi des dépenses (une commande compte une seule fois).',
      'Un achat en préparation peut être marqué comme reçu.',
      'Galerie : une image qui échoue à charger est retentée avant d’afficher « Image indisponible ».',
    ],
  },
  {
    date: '2 novembre 2026', titre: 'Mes achats & ventes',
    points: [
      'Une seule page « Mes achats » avec les onglets Achats, Ventes et Suivi gradation.',
      'Rentabilité de tes ventes, suivi de tes envois en gradation, prix conseillé à la mise en vente.',
    ],
  },
  {
    date: '1er novembre 2026', titre: 'Import de tes achats eBay et Vinted',
    points: [
      'Import automatique de tes achats, enchères et suivis eBay, prix convertis en euros.',
      'Achats Vinted par capture d’écran ou lien, suivi de colis, budget mensuel et graphique de dépenses.',
    ],
  },
]
