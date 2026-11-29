import type { NewsTr } from './nouveautes'

// Traductions des nouveautés (it), indexées par le titre français de chaque entrée de nouveautes.ts.
export const it: Record<string, NewsTr> = {
  'Joueur mystère : un indice « actuel ou ancien » et un affichage plus clair': {
    t: 'Giocatore misterioso: un indizio «attuale o ex» e una visualizzazione più chiara',
    p: [
      'Giocatore misterioso: un badge ti dice fin dall’inizio se il giocatore del giorno è un giocatore attuale (badge azzurro) o un ex giocatore ritirato (badge dorato). Appare sotto il numero del tuo tentativo.',
      'Il cambio di giocatore a mezzanotte (ora di Parigi) è ora deciso dal server: tutti cambiano nello stesso momento, anche se l’ora del tuo telefono è sbagliata.',
      'Sul telefono, la fine della partita è più compatta: la figura accanto al nome e il riepilogo più stretto.',
    ],
  },
  'Joueur mystère NBA, thème jour retravaillé et galeries plus fidèles': {
    t: 'Giocatore misterioso NBA, tema chiaro rivisto e gallerie più fedeli',
    p: [
      'Nuovo gioco: il Giocatore misterioso. Ogni giorno, un giocatore NBA (attuale o ex) da trovare in 8 tentativi. È lo stesso per tutti e cambia a mezzanotte, ora di Parigi. Le caselle si colorano (squadra, conference, division, ruolo, altezza, età, numero, paese) per aiutarti, e alla fine vedi la sua figura con un link alle sue carte. È nella home (puoi spostarlo o nasconderlo con «Personalizza») e nella sua pagina.',
      'Tema chiaro: nuovo sfondo crema e testi blu navy. Nella home, Pronos, i giochi (carta del giorno, pacchetti, giocatore misterioso) e la «Visita guidata» sono leggibili e allineati allo stesso stile di cornici.',
      'Gallerie: lo sfondo che scegli ora si vede per intero nel tema chiaro, con testi, scheda attiva e cornici delle carte adattati. Al passaggio del mouse, una carta proietta un’ombra del colore della sua cornice.',
      'Breadcrumb («Setlist › Giocatore», ecc.) nelle schede giocatore, nelle squadre, nei set, nelle carte, nei team e nella modifica di un annuncio di scambio.',
      'Pacchetti: l’inventario ora mostra tutte le carte estratte (si fermava a 1000), e le estrazioni evitano meglio quelle che hai già.',
    ],
  },
  'Bobbleheads de football américain (NFL), recherche avec les têtes': {
    t: 'Bobblehead di football americano (NFL), ricerca con le teste',
    p: [
      'Arrivano le figure NFL: 100 giocatori con la loro testa, con la maglia della loro squadra (pagina giocatore, galleria, I miei PC).',
      'Le 32 squadre NFL hanno le loro 3 divise nei colori reali: casa, trasferta e alternativa, con il numero e il carattere giusti.',
      'In I miei PC, scegliere la squadra o la divisa di un giocatore NFL propone solo squadre NFL.',
      'Ricerca: per i giocatori che hanno una figura, la loro testa appare al posto delle iniziali.',
      'Le nuove teste e divise compaiono subito, senza aspettare che il browser svuoti la cache.',
    ],
  },
  'Accueil mobile : pseudo toujours lisible': {
    t: 'Home mobile: nome utente sempre leggibile',
    p: [
      'Home sul telefono: il tuo nome utente non viene più tagliato in alto nello schermo, resta su una sola riga e la sua dimensione si adatta alla lunghezza.',
    ],
  },
  'Setlists plus justes, bobbleheads de baseball et galeries améliorées': {
    t: 'Setlist più precise, bobblehead di baseball e gallerie migliorate',
    p: [
      'Sincronizzazione delle setlist: il motore trova molto meglio la riga giusta di ogni carta (anno, collezione, numero, variante). Le carte sicure vengono spuntate da sole; quando esita, un pulsante «Da confermare» ti propone la riga invece di spuntare a caso.',
      'Setlist: l’elenco dei set è ora in righe, con la top 10 del draft dell’anno e le loro foto in alto (basket, football americano, hockey, baseball). La top 5 dei rookie di un set segue l’ordine del draft, anche per gli anni passati.',
      'Bobblehead di baseball: 98 giocatori hanno la loro figura, nella loro pagina, in cima alla galleria e in I miei PC, con le loro squadre, divise e il logo della squadra. Quando aggiungi un PC, vengono proposti tutti i giocatori del sito.',
      'Gallerie: l’intestazione si adatta (la figura non passa più sul pulsante «…»), le descrizioni lunghe si comprimono con «Mostra altro», e il 1°, il 2° e il 3° della classifica compaiono in oro, argento e bronzo.',
      'Esportazione video e foto: il tema della squadra si sceglie in due tempi, prima lo sport poi la squadra, con il suo logo.',
      'Home sul telefono: la carta del giorno è rifatta (carta grande, due pulsanti affiancati) e la serie di giorni, la visita guidata e «Cosa c’è di nuovo?» sono meglio organizzati.',
      'Tema chiaro: il testo è di nuovo leggibile ovunque non lo fosse (pagine dei set, eventi, uscite, filtri della galleria).',
      'Correzioni: una vendita eBay non viene più registrata due volte quando l’acquirente paga, l’aggiunta di più carte insieme funziona di nuovo e i pulsanti dei pacchetti non coprono più la carta.',
    ],
  },
  'Bobbleheads : nouveaux maillots NBA et numéros par équipe': {
    t: 'Bobblehead: nuove maglie NBA e numeri per squadra',
    p: [
      'Nuove maglie: le figure NBA indossano ora vere maglie di squadra, con la scritta o il logo della squadra sul petto, per le divise casa, trasferta, alternativa e leggendaria (Bobcats e SuperSonics inclusi).',
      'Numeri: ogni maglia ha il suo carattere, la sua dimensione e la sua posizione del numero. Alcune maglie non hanno numero, altre un logo posizionato a mano.',
      'Squadre passate: quando scegli una squadra in cui il giocatore ha giocato, la figura mostra il numero che ha portato più a lungo.',
      'Pacchetti: la schermata di apertura è ricentrata, senza scorrimento, e il contatore non passa più sotto i pulsanti.',
    ],
  },
  'Visite guidée et pack plus lisible': {
    t: 'Visita guidata e pacchetto più leggibile',
    p: [
      'Visita guidata: al tuo primo accesso, un breve giro della home e poi della tua galleria ti guida passo dopo passo ad aggiungere il tuo primo PC e la tua prima carta. È tradotta in tutte le lingue del sito.',
      'Puoi rilanciarla quando vuoi: pulsante «Visita guidata» nella home o nella pagina Tutorial, con mini-tutorial (importare una carta, trade, setlist, galleria, giochi).',
      'Pacchetti: il contatore delle scorte non passa più sopra la parte alta del pacchetto, è più facile tagliarlo.',
    ],
  },
  'Packs : doublons, week-end bonus et nouveau pack': {
    t: 'Pacchetti: doppioni, weekend bonus e un nuovo pacchetto',
    p: [
      'Nuovo pacchetto, con apertura a linea di taglio: la striscia in alto si solleva sotto il tuo dito e poi cade. Il retro delle carte prende il colore della loro rarità, con suoni e un’atmosfera in base alla tua carta migliore.',
      'Ogni carta ti dice se è NUOVA o un doppione (×2, ×3…). Le carte che hai già vengono estratte meno spesso. 15 doppioni si scambiano con un pacchetto bonus del tema che preferisci (misto, basket…), anche in «Le mie carte».',
      'Weekend bonus: il sabato e la domenica, un pacchetto ogni 30 minuti. Puoi condividere il poster della tua estrazione.',
      'Nella home, ora puoi riorganizzare o nascondere tutto, blocco per blocco (galleria, scorciatoie, ricerca, pronos, chicche, podio…). Pronos più leggibili.',
    ],
  },
  'Les packs de cartes arrivent sur l’accueil': {
    t: 'I pacchetti di carte arrivano nella home',
    p: [
      'Un pacchetto gratuito ogni ora (10 di scorta): taglialo e sei vere carte del database escono una dopo l’altra, da comune a leggendaria. Almeno 1 rara garantita, e una epica garantita dopo 10 pacchetti senza.',
      'Dopo l’estrazione: wishlist, link al set e condivisione su Discord delle carte epiche e leggendarie. «Le mie carte estratte» conserva la tua cronologia, con ordinamento e filtri.',
      'La home mostra la carta del giorno e il pacchetto affiancati, e si carica più in fretta. Sul telefono, il menu di una collezione della galleria finalmente si apre al tocco.',
    ],
  },
  'Team Sets sur les pages de set': {
    t: 'Team Sets nelle pagine dei set',
    p: [
      'In ogni pagina di set, la sezione «Team Sets» elenca le franchigie con il loro vero totale di carte (parallele e colori esclusi), in ordine da A a Z.',
      'Un clic su una franchigia apre tutte le sue carte del set, serie per serie, con una casella per spuntarle e un pulsante «Spunta tutto».',
      'Il menu in alto è più grande e più leggibile, con «Checklist» e «Team Sets».',
    ],
  },
  'Les pages de set refaites': {
    t: 'Pagine dei set rifatte',
    p: [
      'Ogni set ha una pagina più ricca: cifre chiave (carte, carte base, rookie, firmate e reliquie, serie, parallele), barra di navigazione e il tuo avanzamento in alto.',
      'Top 5 rookie: le prime 5 scelte del draft dell’anno, con la loro foto e il loro numero di carte nel set. In più i rookie firmati da cacciare e una ricerca «chi ha firmato?».',
      'Le carte del set si sfogliano per serie (base, inserti, firme, reliquie, parallele), in griglia o in elenco, con ciò che possiedi e ciò che ti manca. Franchigie e rainbow completano la pagina.',
      'Per spuntare le tue carte o gestire la tua wishlist, il pulsante «Spunta le mie carte» apre la vecchia pagina di tracciamento.',
    ],
  },
  'Tes PC deviennent des boîtes de figurines': {
    t: 'I tuoi PC diventano scatole di figure',
    p: [
      'Galleria, scheda Obiettivi: ogni PC giocatore è una scatola di figura in stile Funko Pop. Il bobblehead è nella scatola, con i colori della sua squadra, con le tue carte in alto a sinistra (l’anello verde si riempie con il tuo avanzamento) e il nome in corsivo. I PC senza figura prendono la foto del giocatore, i PC squadra prendono il logo.',
      'Pulsante maglia in alto a destra: scegli la divisa del tuo bobblehead (casa, trasferta, alternativa, leggendaria) in qualsiasi squadra: quella del giocatore, quelle in cui è passato o tutte le altre, compresi i Charlotte Bobcats e i Seattle SuperSonics. La scelta si vede anche nell’intestazione della tua galleria.',
      'Pagine giocatore: un menu a tendina «Classifica completa» mostra i primi 100 collezionisti del giocatore.',
    ],
  },
  'Annonces Trades au style du site': {
    t: 'Annunci Trades nello stile del sito',
    p: [
      'La finestra di un annuncio (foto, info, venditore, pulsanti) riprende lo stile del sito: sfondo blu navy, angoli retti, carattere dei titoli. Più leggibile sul telefono.',
    ],
  },
  'Plus de bobbleheads et Trades sur téléphone': {
    t: 'Più bobblehead e Trades sul telefono',
    p: [
      'Bobblehead: 356 giocatori hanno ora la loro figura nella loro pagina, e ne arrivano altri ogni giorno.',
      'Trades sul telefono: la ricerca, la squadra e i pulsanti RC / Auto / Patch / Num restano visibili, il resto dei filtri si apre. Gli annunci si mostrano due per riga.',
      'Offerte sul telefono: la finestra dell’offerta mette in primo piano l’essenziale (carte, totale, sconti, prezzo) e il profilo del venditore si riduce a un piccolo banner, il tutto su un solo schermo.',
    ],
  },
  'Trades refaits, offres groupées et exports vidéo fluides': {
    t: 'Trades rifatti, offerte raggruppate ed esportazioni video fluide',
    p: [
      'Trades: nuova pagina con una barra di filtri a sinistra (ricerca, tipo, sport, tag RC / Auto / Patch / Num, squadra, anno, ordinamento) e annunci a forma di biglietto: nome del giocatore in grande, squadra, info della carta, barra dei punti di forza e prezzo.',
      'Offerte: puoi scegliere più carte dello stesso venditore e proporre un prezzo per tutte, con pulsanti −5 / −10 / −15 % (un secondo clic toglie lo sconto) o il tuo prezzo. Il profilo del venditore appare accanto, come nella sua galleria. Un’offerta dura ora 7 giorni.',
      'Aggiunta / modifica di una carta: il campo prezzo c’è sempre, anche senza vendita, con un interruttore Pubblico (etichetta sulla carta) / Privato (visibile solo a te).',
      'Esportazioni video (carta, collezione, bilancio dell’anno): sempre a 60 fotogrammi al secondo e a piena qualità, su tutti i dispositivi (MP4).',
      'Home: la carta da grattare è molto più fluida su computer. Gallerie: un logo Memorabilius animato appare durante il caricamento.',
    ],
  },
  'Recherches de cartes jusqu’à 30 fois plus rapides': {
    t: 'Ricerche di carte fino a 30 volte più veloci',
    p: [
      'Carte di un giocatore, «stesse carte presso altri membri», carte di una squadra, numero di carte in vendita e mappa del sito: queste ricerche usano ora l’indice del database invece di scorrere tutta la tabella delle carte (da 1,7 s a qualche decina di millisecondi per le più pesanti).',
      'Serie di un giocatore e badge all’avvio dell’app: i risultati sono conservati in memoria condivisa, il database è meno sollecitato.',
    ],
  },
  'Premières visites plus rapides et site plus léger': {
    t: 'Prime visite più veloci e sito più leggero',
    p: [
      'Pagine giocatore e squadra: la prima visita (dopo un aggiornamento o una settimana senza visite) richiedeva da 5 a 8 secondi perché un servizio esterno della NBA non rispondeva più. Il tempo di attesa è ridotto, queste pagine si aprono molto più in fretta.',
      'Meno carico sul tuo computer e sul tuo telefono: le immagini non animano più il loro effetto di caricamento in continuo una volta mostrate (visibile soprattutto nelle gallerie).',
      'Home: il blocco Pronos non ha più cornice di sfondo e segue la larghezza dello schermo; anche la sezione TCG, l’elenco, le pagine squadra e la pagina pubblica di una carta si allargano sui grandi schermi.',
    ],
  },
  'Pages joueur plus rapides et fin de l’erreur à l’ouverture': {
    t: 'Pagine giocatore più veloci e fine dell’errore all’apertura',
    p: [
      'Pagine giocatore: la ricerca delle carte di un giocatore passa per una nuova funzione del database che usa l’indice dei nomi e non scorre più tutta la tabella delle carte (1,7 s in media prima, qualche decina di millisecondi ora).',
      'Home: la pagina «Si è verificato un errore» che compariva a volte all’apertura del sito o dell’app per i membri connessi è corretta (modulo Pronos).',
    ],
  },
  'Site plus rapide et plus léger': {
    t: 'Sito più veloce e più leggero',
    p: [
      'Navigazione: il profilo, le notifiche e lo stato «online» non vengono più richiesti di nuovo a ogni pagina, le pagine si susseguono con meno attesa.',
      'Statistiche: si contano solo le visite alle gallerie (badge delle visualizzazioni e riepilogo settimanale invariati), il resto del sito non invia più una richiesta a ogni pagina.',
      'Pronos, pagine squadra e QR del sito: le risposte sono conservate in memoria per qualche minuto e si mostrano più in fretta.',
      'Dietro le quinte: database alleggerito (regole di sicurezza ottimizzate), dipendenze inutili rimosse, sito più leggero da distribuire.',
    ],
  },
  'Galerie : 6 cartes par ligne sur grand écran': {
    t: 'Galleria: 6 carte per riga sui grandi schermi',
    p: [
      'Sugli schermi da 1440p in su, la griglia della galleria mostra 6 carte per riga (10 nella vista compatta) invece di 5 (8), perché le carte non diventino enormi. Non cambia nulla sugli schermi più piccoli.',
    ],
  },
  'Le site s’adapte aux grands écrans': {
    t: 'Il sito si adatta ai grandi schermi',
    p: [
      'Sugli schermi larghi (1440p, 4K), la galleria, le pagine giocatore, la ricerca, i trade e il piè di pagina usano ora tutta la larghezza dello schermo invece di restare bloccati a 1400 px. Non cambia nulla sugli schermi più piccoli.',
    ],
  },
  'Offres de prix, classement par joueur et site plus rapide': {
    t: 'Offerte di prezzo, classifica per giocatore e un sito più veloce',
    p: [
      'Offerte: su una carta in vendita nella scheda Annunci, il pulsante «Fai un’offerta» ti permette di proporre un prezzo. Nessun pagamento sul sito: se il venditore accetta, il resto si svolge tra voi.',
      'Venditori: quando un membro mette tra i preferiti una tua carta in vendita, puoi proporgli un prezzo. Accetta o rifiuta come con una controfferta. Una nuova scheda «Offerte di prezzo» in Trades raggruppa le offerte ricevute e inviate con il loro stato.',
      'Classifica per giocatore: la tua pagina giocatore mostra «Top x %» dei collezionisti di quel giocatore, e la galleria lo mostra in piccolo sopra ogni bobblehead dei tuoi PC. I primi tre sono indicati come 1°, 2° e 3°.',
      'Bobblehead: 146 giocatori hanno ora la loro figura, con 7 nuovi (Beringer, OG Anunoby, Nolan Traoré, Myles Turner, Chet Holmgren, Coby White e Rayan Rupert). Ne arrivano altri ogni giorno.',
      'Profilo sul telefono: «Segui» accanto a «⋯» con lo stesso stile, «Confronta» e «Segnala» nel menu «⋯», la valutazione degli scambi sotto i follower, i grandi numeri delle statistiche che non si sovrappongono più e il nome utente che non si scrive più in verticale. Su computer, le figure dei PC sono più ravvicinate.',
      'Pagine giocatore: i giocatori con l’apostrofo nel nome (Shaquille O’Neal, De’Aaron Fox, Kyle O’Quinn…) mostrano ora il numero, il ruolo, l’altezza, il peso, l’età e la cronologia delle squadre.',
      'Rapidità: home, gallerie, pagine giocatore e visualizzatore 3D inviano molte meno richieste al database e si ricaricano più in fretta.',
    ],
  },
  'Pages joueur et équipe bien plus rapides': {
    t: 'Pagine giocatore e squadra molto più veloci',
    p: [
      'Pagine giocatore e squadra: si mostravano in circa 10 secondi; ora sono conservate in memoria e si aprono quasi all’istante dopo la prima visita.',
      'Le carte dei collezionisti che condividono un file CSV non rallentano più l’apertura: quelle non ancora pronte vengono recuperate in secondo piano e compaiono alla visita successiva.',
      'Galleria sul telefono: il pulsante «⋯» e il pulsante di personalizzazione sono affiancati, con lo stesso stile, «+ Aggiungi» resta sotto.',
    ],
  },
  'Bobbleheads, galerie sur téléphone et onglet Rencontre': {
    t: 'Bobblehead, galleria sul telefono e scheda Incontro',
    p: [
      'Bobblehead: 139 giocatori hanno già la loro figura nella loro pagina, e ne arrivano altri ogni giorno. Quelli che non l’hanno ancora mantengono la loro foto.',
      'Stessa maglia per un’intera squadra: una figura indossa la maglia e il numero della sua squadra (o della squadra in cui il giocatore ha giocato di più, per i ritirati), come Iverson con i 76ers. Jimmy Butler e Jimmy Butler III mostrano la stessa figura.',
      'Galleria: le figure dei giocatori dei tuoi PC compaiono nell’intestazione del tuo profilo, posate sulla riga delle statistiche. Il banner «Top x % dei collezionisti» è stato tolto dall’intestazione.',
      'Telefono: profilo più compatto (foto più piccola con il nome utente accanto, loghi delle squadre preferite sulla stessa riga, follower e bio più stretti, pulsante Discord della dimensione degli altri social) e pagina giocatore con la figura a sinistra, come su computer.',
      'Trades: una nuova scheda «🤝 Incontro» per le fiere. Mostra il tuo QR; l’altro collezionista lo scansiona (con la fotocamera del telefono o il pulsante «Scansiona un QR») e vede in un colpo solo cosa ha per te e cosa hai tu per lui, con il pulsante «Proponi uno scambio».',
      'Wishlist: in modalità fiera, un pulsante «Il mio QR di incontro» apre direttamente questa scheda.',
    ],
  },
  'Pages joueurs : nouveau look et bobbleheads': {
    t: 'Pagine giocatore: nuovo look e bobblehead',
    p: [
      'Pagina giocatore: nuovo banner con il nome in grande, etichette (numero, ruolo, altezza, peso, età) e una cronologia delle squadre con i loro loghi. I colori del banner e dei valori seguono la squadra del giocatore.',
      'Bobblehead: i giocatori che ne hanno uno mostrano la loro figura, con la maglia e il numero della squadra attuale (o della squadra in cui hanno giocato di più, per i ritirati). Gli altri mostrano invece la loro foto.',
      'Checklist: è chiusa all’inizio e si carica solo quando la apri (anche nelle pagine squadra).',
    ],
  },
  'Listes de cartes plus rapides': {
    t: 'Elenchi di carte più veloci',
    p: [
      'Pagine giocatore e squadra: l’elenco «Nelle collezioni» si carica molto più in fretta quando scorri o cambi un filtro (RC, auto, patch, ordinamento…). La ricerca si fa una sola volta, poi tutto avviene senza attesa.',
    ],
  },
  'Classeurs plus légers, flèches dans le viewer': {
    t: 'Raccoglitori più leggeri, frecce nel visualizzatore',
    p: [
      'Raccoglitori: una galleria con molti raccoglitori si carica molto meno. La scheda mostra solo i dorsi (colore, copertina, numero di carte); le carte di un raccoglitore si caricano solo quando lo apri. Oltre 120 raccoglitori, ogni cartella è compressa («Mostra N raccoglitori»).',
      'Visualizzatore 3D: lo scorrimento del dito per cambiare carta è sostituito da due frecce discrete a sinistra e a destra, per non disturbare più la rotazione della carta.',
    ],
  },
  'Signalement refait, profils avec beaucoup de classeurs': {
    t: 'Segnalazione rifatta, profili con molti raccoglitori',
    p: [
      'Profilo: il pulsante «Segnala» ha una vera bandierina e lo stesso formato di «Confronta», al posto dell’emoji rossa isolata.',
      'Raccoglitori: un profilo con moltissimi raccoglitori non fa più rallentare né bloccare l’app. Gli scaffali si mostrano a blocchi (72 raccoglitori, poi «Mostra altro») e i contatori delle carte si caricano solo per i raccoglitori visibili.',
    ],
  },
  'Cartes vendues : affichage corrigé': {
    t: 'Carte vendute: visualizzazione corretta',
    p: [
      'Galleria: segnare una carta come venduta, riservata o in vendita non tocca più le altre carte che hanno la stessa foto. Non mostrano più «VENDUTA» per errore.',
      'Trades: le carte già vendute non vengono più proposte agli altri membri (annunci, corrispondenze della wishlist, Swipe).',
    ],
  },
  'Mon année en cartes en vidéo, alertes eBay, avis d’échange en vitrine': {
    t: 'Il mio anno in carte in video, avvisi eBay, recensioni di scambio in vetrina',
    p: [
      'Galleria: solo a dicembre, come un bilancio annuale, una fascia in alto nel sito, un banner nella tua galleria e il menu «📅 Il mio anno in carte» aprono un video verticale di 16 secondi (e un’immagine) con i tuoi numeri dell’anno: carte aggiunte, mese più attivo, punti di forza RC / auto / patch, marca n° 1 e le tue tre carte più belle (prima quelle della tua Grail Wall, poi le più rare, mai in base al prezzo). Tutto viene calcolato sul tuo dispositivo.',
      'Wishlist: quando una carta ha un prezzo obiettivo, il sito cerca ogni mattina annunci eBay a quel prezzo o meno (spedizione inclusa quando è nota) e ti avvisa. Un link «Cerca su Vinted» apre la ricerca precompilata (Vinted non permette avvisi automatici).',
      'Galleria: uno scheletro (intestazione, schede, griglia grigia) compare subito all’apertura, al posto dello schermo vuoto. Elenco: tutta la riga di un collezionista apre la sua galleria, non solo il suo nome utente.',
      'Galleria: la scheda Commenti mostra in vetrina le recensioni positive (4 o 5 stelle con una parola) lasciate dai partner di scambio.',
    ],
  },
  'Photos de setlist plus justes, messages traduits, mentions, Rainbows': {
    t: 'Foto delle setlist più precise, messaggi tradotti, menzioni, Rainbow',
    p: [
      'Setlist: le foto mostrate su ogni riga provengono ora solo da una carta che è esattamente quella riga (stesso set, stesso numero, stessa parallela). Basta carte di un altro set.',
      'Parallele: una stella ☆ su ogni parallela che ti manca la aggiunge alla tua wishlist, senza lasciare la carta.',
      'Obiettivi: una nuova scheda «🌈 Rainbow» elenca i giocatori di cui collezioni le parallele, con il tuo avanzamento.',
      'Setlist: frecce «← 2019-20 Prizm» e «2021-22 Prizm →» per passare da una stagione all’altra della stessa collezione.',
      'Messaggi: un pulsante «🌐 Traduci» sotto i messaggi ricevuti, nella tua lingua. Compare anche un avviso quando un messaggio propone un pagamento che non protegge l’acquirente (PayPal «amici e familiari», pagamento fuori dal sito…).',
      'Commenti: scrivi «@» e l’inizio di un nome utente per menzionare un membro, che riceve una notifica.',
      'Trades: se collezioni un set (almeno 10 carte spuntate), vieni avvisato quando una carta che ti manca viene messa in scambio (al massimo una notifica al giorno).',
      'Visualizzatore 3D: su una carta non inserita in un set, compaiono suggerimenti sotto «Inserisci in un set»: la collezione probabile se non ne ha, o le varianti esistenti se la sua non è nella checklist. Un clic corregge la carta e la inserisce.',
      'Setlist: segnalando «Immagine errata» su una foto, la nascondi per te; quando due membri diversi la segnalano, viene tolta dalla riga.',
    ],
  },
  'Setlists : qui a la carte qui te manque ?': {
    t: 'Setlist: chi ha la carta che ti manca?',
    p: [
      'Visualizzatore 3D: un pannello «Parallele» (chiuso di base) sotto i pulsanti della carta. Elenca tutte le sue varianti nel set (Silver, Gold, Red…), quelle che hai (✓) e quelle che ti mancano, con il tuo avanzamento. Un clic su una parallela apre la sua carta in 3D, la tua o quella di un altro membro.',
      'Setlist: su una riga che ti manca, compare un badge verde «👥 3 ce l’hanno» quando altri membri hanno esattamente quella carta (stesso set, numero e variante) da scambiare. Un clic ti mostra chi, con un link alla loro galleria.',
    ],
  },
  'La carte suit l’inclinaison de ton téléphone': {
    t: 'La carta segue l’inclinazione del tuo telefono',
    p: [
      'Visualizzatore 3D sul telefono: la carta si inclina leggermente (15° al massimo) quando muovi il telefono, con un morbido riflesso sopra. La foto non viene mai modificata. Su iPhone, il sito chiede l’autorizzazione al sensore di movimento al primo tocco.',
      'Pronos: un pulsante «Nascondi i punteggi» nasconde i punteggi delle partite concluse (e i bilanci). Tocca «Vedi il punteggio» per rivelare una partita, o «Rivela tutto questo giorno». Comodo se guardi le partite in differita.',
      'Setlist: ora vedi lo stato delle tue richieste (richiesta, in corso, aggiunta) e quelle degli altri membri, con un pulsante «Anch’io» per dire che vuoi la stessa. Ricevi una notifica quando la tua setlist viene aggiunta.',
    ],
  },
  'Le Défilé, notifications regroupées, revue de lot': {
    t: 'La Sfilata, notifiche raggruppate, revisione del lotto',
    p: [
      'Nuova «Sfilata» (sul telefono, al posto della modalità Story): le tue carte sfilano in prospettiva, quella al centro di fronte e le altre inclinate ai lati. Falle scorrere con il dito, tocca quella al centro per aprirla.',
      'Notifiche: i «mi piace» sulla stessa carta nello stesso giorno sono raggruppati in una riga, con gli avatar impilati («Alex, Julie e altri 18 hanno messo mi piace alla tua carta»). Un tocco mostra il dettaglio.',
      'Elenco: l’anteprima di un collezionista resta aperta quando ci passi sopra, con le sue squadre preferite e due pulsanti (Vedi la galleria, Scrivi).',
      'Galleria sul telefono: scorri a sinistra o a destra per passare alla scheda vicina.',
      'Aggiunta in lotto: un pulsante «Verifica le carte» alla fine. Le carte sfilano in grande: scorri a destra se è giusta, a sinistra per correggere i campi senza lasciare la revisione.',
    ],
  },
  'Recherche dans mes cartes et nettoyage des noms': {
    t: 'Ricerca nelle mie carte e pulizia dei nomi',
    p: [
      'Ricerca in alto nella pagina: le tue carte compaiono ora tra i suggerimenti, in un gruppo «Le mie carte», con un filtro per vedere solo quelle.',
      'Pulisci i miei nomi: se uno stesso giocatore o una stessa squadra è scritto in più modi nella tua galleria («Lebron James» e «LeBron James», «Sixers» e «Philadelphia 76ers»), un banner ti propone di unificarli. Nulla viene modificato senza il tuo consenso, e se non c’è nulla da unificare, non appare nulla.',
    ],
  },
  'Trades : brouillons d’offres et relance': {
    t: 'Trades: bozze di offerte e sollecito',
    p: [
      'Bozze di offerte: se chiudi la finestra di un’offerta senza inviarla, viene conservata sul tuo dispositivo. La ritrovi in «I miei scambi», sezione «Bozze di offerte», e riaprendo lo scambio con lo stesso membro.',
      'Sollecitare un’offerta: quando un’offerta resta senza risposta da 3 giorni, un pulsante «Sollecita» invia un educato promemoria al membro. Un nuovo sollecito è possibile 3 giorni dopo.',
      'Nuova scheda «Swipe»: le carte da scambiare degli altri membri sfilano a schermo intero. Scorri a destra per mettere mi piace, a sinistra per passare. Se anche l’altro ha messo mi piace a una tua carta, è un match e l’offerta si apre già preparata. Un «mi piace» resta invisibile finché non c’è un match.',
      'Swipe: il pulsante «Filtri» in alto a destra permette di vedere solo alcune carte (squadra, giocatore, collezione, anno, RC, auto, patch). I tuoi filtri vengono conservati.',
      'Finestra di scambio: mostra ora tutte le carte di entrambi i membri, anche oltre le 1000 carte.',
    ],
  },
  'Mes decks : il te manque combien de cartes ?': {
    t: 'I miei mazzi: quante carte ti mancano?',
    p: [
      'Nuova pagina «I miei mazzi»: incolla la lista di un mazzo (una carta per riga, es. «4 Charizard ex»), il sito la confronta con le carte da gioco della tua galleria e ti dice quante carte ti mancano, con la lista da copiare.',
      'Scheda di una carta da gioco: un link «Tutte le carte di questo personaggio» alla pagina del personaggio.',
    ],
  },
  'TCG : accueil dédié, guide, annonces et ajout en lot': {
    t: 'TCG: home dedicata, guida, annunci e aggiunta in lotto',
    p: [
      'Home: un blocco «TCG» con i tuoi giochi, il numero di carte, il valore stimato della tua collezione e accessi rapidi. Con l’impostazione «TCG» soltanto, le chicche e i podi dello sport sono nascosti.',
      'La scelta «Sport / TCG / Entrambi» è ora anche nel menu ⚙️ in alto e alla registrazione.',
      'Aggiunta in lotto: scegli il tipo di carte (Sport o un gioco) per tutto il lotto.',
      'Annunci e scambi: stato, lingua ed edizione delle carte da gioco, e un filtro TCG.',
      'Nuova guida delle carte da gioco: /tcg.',
      'Aggiunta di una carta: il pulsante «Aggiungi alla mia galleria» torna in fondo al modulo, come prima.',
    ],
  },
  'Cartes à jouer (TCG) : Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece': {
    t: 'Carte da gioco (TCG): Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece',
    p: [
      'Nuova impostazione «Colleziono» (Impostazioni): Sport, TCG o Entrambi. Con «TCG» soltanto, i pronos scompaiono dalla tua home.',
      'Aggiunta di una carta: scegli il tipo (Sport o un gioco). Una carta da gioco ha i suoi campi: espansione, numero, rarità, finitura, lingua, edizione e condizione (da Mint a Poor, come su Cardmarket).',
      'Ricerca di carta: scrivi il nome e la scheda si compila da sola (Pokémon e Magic), con il prezzo in euro quando esiste.',
      'Scansione con IA: la fotocamera riconosce anche le carte da gioco e compila gioco, espansione, numero, rarità e lingua.',
      'Galleria: filtri Sport / TCG / per gioco, badge sulle carte, ricerca per numero (es. 025/165), rarità, lingua o edizione.',
      'Avanzamento per espansione per le carte Pokémon (es. 42 / 172), e prezzi Cardmarket (Pokémon) o Scryfall (Magic) nella scheda di una carta.',
    ],
  },
  'Cartes multi-équipes : chaque équipe a ses cartes': {
    t: 'Carte multi-squadra: ogni squadra ha le sue carte',
    p: [
      'Carte con più squadre (scambio, ex compagni di squadra…): negli elenchi e nei filtri, ogni squadra appare da sola (Boston Celtics, Philadelphia 76ers, Toronto Raptors…) invece di una lunga riga. La carta viene trovata in ciascuna delle sue squadre.',
      'Questo vale per il filtro «Squadra» della galleria, per «Squadra in evidenza», per l’esportazione della galleria e per il filtro della finestra di scambio.',
    ],
  },
  'Galerie plus rapide, envois de photos accélérés, aide au cadrage retirée': {
    t: 'Galleria più veloce, invii di foto accelerati, aiuto all’inquadratura rimosso',
    p: [
      'Galleria: scarica ormai solo le informazioni utili alla visualizzazione, l’anteprima di caricamento usa le piccole miniature e ha la stessa altezza delle carte vere (niente più salti di pagina), e la tua ultima galleria compare subito all’apertura mentre arrivano i dati freschi.',
      'Ricerca: scrivere resta fluido anche con una collezione molto grande.',
      'Visualizzatore 3D: si prepara non appena tocchi o passi sopra una carta, quindi si apre più in fretta.',
      'Aggiunta di carte (una per una e in lotto): la foto, la sua versione HD e la sua miniatura partono insieme, quindi l’invio è più breve.',
      'Navigazione: «La mia galleria» va direttamente alla tua galleria, senza reindirizzamento.',
      'Sito più leggero: vengono caricati solo il francese e la lingua scelta (prima tutte e cinque), quindi le pagine si aprono più in fretta.',
      'Home: il calcolo dei tuoi pronos vinti non viene più rilanciato a ogni visita, e il riepilogo dei tuoi scambi è conservato per 1 minuto: la home si mostra più in fretta quando torni.',
      'Fotocamera: l’aiuto all’inquadratura è rimosso (rallentava la fotocamera).',
    ],
  },
  'Zoom de l’appareil mémorisé, accueil plus clair, photo plus rapide': {
    t: 'Zoom della fotocamera memorizzato, home più chiara, foto più veloce',
    p: [
      'Fotocamera: il tuo ultimo zoom viene ricordato per ogni obiettivo e riapplicato all’apertura (non serve più cliccare più volte su «+»).',
      'Fotocamera: la foto viene elaborata più in fretta una volta scattata (meno decodifiche inutili).',
      'Home: i tuoi obiettivi si mostrano come anelli di avanzamento con le cifre (es. 430/500).',
      'Home: il messaggio di benvenuto si adatta all’ora, al weekend e alla tua lingua.',
      'Home: i pronos mostrano prima 3 partite, con un pulsante per vedere le altre: lo schermo è più leggibile.',
      'Badge: il fumetto informativo non esce più dallo schermo sul telefono.',
    ],
  },
  'Exports vidéo et image, mode Story, galerie plus légère, alertes de vente': {
    t: 'Esportazioni video e immagine, modalità Story, galleria più leggera, avvisi di vendita',
    p: [
      'Esportazione immagine e video (menu «⋯» della tua galleria): più carte in una stessa esportazione. Un video che concatena le tue carte (transizione e durata a scelta), un provino a contatto o un carosello pronto da pubblicare (un’immagine per carta).',
      'Esportazioni: formato 9:16 (story), 4:5, 1:1 o 16:9, e tre modelli (Sobrio, Neon, Vetrina). Le carte sono scelte e ordinate come vuoi, oppure prese tra le più preziose (prima le 1/1), le ultime aggiunte o a caso. Tutto viene creato sul tuo dispositivo.',
      '«Esportazione assicurazione / dati»: la vecchia esportazione resta nella sua voce a parte.',
      'Modalità Story (sul telefono): le tue carte una per una a schermo intero, da scorrere con il dito.',
      'Galleria più leggera: la griglia carica miniature circa 3 volte più piccole delle foto (il visualizzatore 3D conserva sempre la foto completa). Per le tue carte più vecchie, un banner in alto nella tua galleria ti propone di crearle con un clic. Vengono conservate anche per la modalità offline.',
      'Grandi gallerie: presso un visitatore, le carte oltre la 1000 arrivano solo quando servono.',
      'Menu «⋯» della galleria più corto: «Condividi» raggruppa il link e il Multi-QR, la targa da fiera non c’è più.',
      'Messaggi: una ricerca in alto nell’elenco trova un membro o un messaggio.',
      'Uscite: sotto ogni set, «🎯 N giocatori della tua wishlist in questo set».',
      'Le mie vendite: avvisi sui tuoi annunci eBay (nuova offerta, nuovi osservatori, termina tra 1 h, venduto o senza acquirente) e promemoria dei pacchi da spedire. Ogni avviso si regola in «🔔 Avvisi».',
      'Rimozione della modalità mosaico della galleria.',
    ],
  },
  'Aide au cadrage, réessai carte par carte, galerie plus fluide': {
    t: 'Aiuto all’inquadratura, nuovo tentativo carta per carta, galleria più fluida',
    p: [
      'Fotocamera: la cornice diventa verde quando la tua carta è ben allineata. Un pulsante «Aiuto all’inquadratura» in alto a sinistra permette di disattivarla.',
      'Quantità per carta: il campo «Esemplari» è disponibile nella scheda della carta, e «×3» si mostra sulla miniatura e nel visualizzatore.',
      'Aggiunta in lotto: ogni carta fallita ha il suo pulsante «Riprova questa carta». Se il rilevatore degli angoli non è disponibile, la foto viene aggiunta così com’è invece di fallire, e puoi regolare gli angoli dopo.',
      'Visualizzatore 3D: la carta si apre senza sfarfallio, e la barra dei filtri della galleria non passa più sopra.',
      'Galleria: meno calcoli a ogni azione, quindi più fluida sulle grandi collezioni (apertura di una carta, ricerca, filtri).',
    ],
  },
  'Ajout en lot plus sûr, quantité par carte, viewer sans clignotement': {
    t: 'Aggiunta in lotto più sicura, quantità per carta, visualizzatore senza sfarfallio',
    p: [
      'Aggiunta in lotto: gli angoli di ogni foto vengono rilevati non appena arriva nell’elenco. Quando il ritaglio è dubbio, la carta porta un badge «Ritaglio da verificare» e un pulsante «Regola gli angoli» apre la stessa regolazione di una carta singola.',
      'Aggiunta in lotto: se la pagina si chiude o si blocca in pieno lotto, le carte non ancora aggiunte vengono conservate sul tuo dispositivo e il sito ti propone di riprenderle al ritorno.',
      'Aggiunta in lotto: scegli una collezione per tutto il lotto (o carta per carta) e spunta «In vendita / scambio».',
      'Quantità per carta: una sola scheda per più esemplari identici («×3» sulla miniatura e nel visualizzatore). Il campo «Esemplari» è nella scheda della carta.',
      'Visualizzatore 3D: niente più sfarfallii all’apertura né quando modifichi una carta (prezzo, collezione…). La miniatura che tocchi «cresce» fino al visualizzatore, e l’immagine ad alta definizione inizia a caricarsi non appena appoggi il dito.',
      'Rete lenta: con 3G o in risparmio dati, la galleria carica miniature molto più leggere.',
      'Trade Matching: le carte si aprono nel visualizzatore 3D.',
      'Fotocamera: la foto scattata corrisponde ora esattamente a quello che vedi sullo schermo, con o senza zoom.',
      'Correzioni: pulsante «Nascondi» dei messaggi, freccia per tornare in alto che copriva i pulsanti del raccoglitore, menu delle pagine del raccoglitore illeggibile in modalità scura, banner «Riprendi la tua bozza» sul telefono.',
    ],
  },
  'Propositions dans la wishlist, Trade Matching plus juste': {
    t: 'Suggerimenti nella wishlist, Trade Matching più preciso',
    p: [
      'Wishlist: quando scrivi un giocatore o una squadra, il sito ti propone i nomi esatti (Philadelphia 76ers, Andre Iguodala…). Niente più errori di battitura che fanno perdere un avviso.',
      'Trade Matching: il sito non ti propone mai più una carta che hai già nella tua collezione.',
    ],
  },
  'Une équipe dans ta wishlist, Trade Matching': {
    t: 'Una squadra nella tua wishlist, Trade Matching',
    p: [
      'Trades: la scheda «Per te» ora si chiama «Trade Matching».',
      'Wishlist: ora puoi indicare una squadra (per esempio Iguodala con i 76ers). Gli avvisi e gli scambi ti propongono allora solo le carte del giocatore in quella squadra.',
    ],
  },
  'Trouve les meilleurs échanges et un seul prix par carte': {
    t: 'Trova i migliori scambi e un solo prezzo per carta',
    p: [
      'Trades, scheda «Per te»: il pulsante «Cerca i migliori partner» scorre le collezioni e le wishlist di tutti i membri, e classifica quelli con cui lo scambio è più interessante (punteggio su 100, valori equilibrati, scambio perfetto).',
      'Nella finestra di scambio, un piccolo € verde segnala le carte che sono in Vendita/Trade.',
      'Un solo prezzo per carta: il blocco «Prezzo della carta» ha ora un interruttore Pubblico / Privato. Pubblico, il prezzo si mostra sulla carta; Privato, resta visibile solo a te. Basta con il valore stimato a parte.',
    ],
  },
  'Ajout en lot plus fiable et plus clair': {
    t: 'Aggiunta in lotto più affidabile e più chiara',
    p: [
      'Aggiunta in lotto: un solo elenco di carte per le foto, la raffica e le pagine del raccoglitore. Puoi mescolarle senza perdere nulla, e togliere una carta la toglie davvero.',
      'Pagina del raccoglitore: fotografa prima il fronte, poi aggiungi il retro quando vuoi. La disposizione (3 × 3, 3 × 4…) viene indovinata da sola, e gli spazi semplicemente stimati (buste vuote?) non vengono più aggiunti senza che tu li spunti.',
      'Se l’aggiunta si ferma (pulsante Ferma, interruzione di rete), le tue carte restano nell’elenco: «Riprendi» continua da dove si era fermata e «Riprova» rilancia i fallimenti. Nulla viene aggiunto due volte.',
      'Le carte vengono inviate tre alla volta, quindi molto più in fretta. Lo schermo resta acceso durante l’invio e un avviso ti segnala se lasci la pagina per errore.',
      'Meno blocchi sul telefono con molte foto, e un riepilogo finale con un link diretto alle carte «Da completare».',
      'Home: le «Ultime chicche» scorrono di nuovo da sole sul telefono.',
      'Ricerca in alto: chip Tutto / Squadre / Giocatori / Membri per filtrare, e le tue ultime ricerche proposte non appena apri.',
      'Galleria: dopo un’eliminazione, hai 8 secondi per annullare, con un conto alla rovescia ben visibile.',
      'Raccoglitore: quando sposti una carta, la busta di destinazione si illumina, un’etichetta per pagina permette di depositarla su un’altra pagina senza sfogliare, e un messaggio conferma dove è andata.',
      'Le mie vendite: le offerte di prezzo ricevute sulle tue carte compaiono in alto, con Accetta, Controfferta e Rifiuta senza aprire i messaggi.',
      'Wishlist: un prezzo obiettivo facoltativo per carta. Vieni avvisato quando un membro mette in vendita quella carta a quel prezzo o meno.',
      'Carte in vendita: quando un’offerta viene accettata, la carta passa a «Riservata» (banda arancione) e non riceve più offerte. Il venditore può togliere la riserva dalla scheda della carta.',
    ],
  },
  'Nouvelle police, onglets plus lisibles, bas de page en colonnes': {
    t: 'Nuovo carattere, schede più leggibili, piè di pagina a colonne',
    p: [
      'Nuovo carattere per i titoli, i nomi e le cifre: lettere più larghe e leggibili, con gli accenti (É, À, Ç…) a piena altezza. I nomi delle carte nella griglia si leggono molto meglio.',
      'Pronos: i punteggi, i bilanci e i nomi delle squadre usano lo stesso carattere del resto del sito, e «76ERS» non viene più tagliato.',
      'Galleria: le schede (Collezione, Raccoglitori, Obiettivi, Badge, Commenti, Piaciute) sono più grandi e la barra più sottile.',
      'Piè di pagina a colonne (Social, Note legali, Community): trovaci su X e su Instagram.',
      'Accesso e registrazione: lo sfondo di carte copre ora tutto lo schermo.',
      'Personalizzazione della tua galleria: nella scelta del colore della squadra, le pastiglie mostrano ora il logo della squadra al posto di tre lettere.',
      'Grail Wall: ogni pezzo pregiato è ora esposto in una cornice dorata decorata, con la sua targa dorata sotto (nome e variante).',
    ],
  },
  'Une interface plus harmonieuse et plus pratique': {
    t: 'Un’interfaccia più armoniosa e più pratica',
    p: [
      'Messaggi: separatori di giorno (Oggi, Ieri…), fumetti della stessa persona raggruppati, scorri un messaggio verso destra per rispondergli, scorri una conversazione verso sinistra per nasconderla. I tablet e i telefoni in orizzontale mostrano anche l’elenco e la discussione affiancati.',
      'Galleria: una pressione lunga su una carta apre un menu rapido (vedi, condividi, modifica, elimina), e il cuore «Mi piace» rimbalza.',
      'Ricerca in alto: i risultati sono ordinati per Squadre, Giocatori e Membri, con una miniatura davanti a ogni riga.',
      'I miei acquisti e Le mie vendite: una nuova vista «Tabella» con ordinamento per colonna, intestazioni che restano in alto e totali in basso.',
      'Aggiunta in lotto: un badge su ogni miniatura (rotella, spunta verde, punto esclamativo) e una barra di avanzamento durante l’invio.',
      'Accesso e registrazione: un muro di carte vere sullo sfondo e una breve presentazione del sito accanto al modulo.',
      'Ovunque: transizioni morbide tra le pagine, date relative scritte allo stesso modo («2 h fa», «ieri»), contorno di focus chiaro con la tastiera, aree tattili da 44 px, campi, pannelli e finestre con lo stesso stile, scheda attiva sottolineata nella barra in basso, tastiera del telefono che non copre più i campi.',
      'Galleria personalizzata: gli sfondi chiari (palline da baseball, tennis, golf, pallavolo) restano leggibili.',
    ],
  },
  'Page de classeur, offres de prix, galerie personnalisable': {
    t: 'Pagina del raccoglitore, offerte di prezzo, galleria personalizzabile',
    p: [
      'Aggiunta in lotto: «📖 Pagina del raccoglitore». Fotografa una pagina di raccoglitore (fronte, poi retro della pagina girata): le carte vengono individuate e ritagliate da sole, e puoi riaggiustare gli angoli di ciascuna (link «angoli»).',
      'Aggiunta in lotto: le foto di carte singole vengono ora ritagliate automaticamente (rilevamento degli angoli), e una «🎞️ Modalità raffica» tiene aperta la fotocamera per concatenare fronte, retro, fronte, retro.',
      'Messaggi: il pulsante 💶 ti lascia proporre un prezzo per una carta in vendita. Il venditore accetta, rifiuta o risponde con un altro prezzo, e l’offerta scade dopo 48 h.',
      'Galleria: il pulsante 🎨 personalizza la tua galleria in un unico posto: lo sfondo (29 tra cui scegliere: prato, ghiaccio, terra rossa, pista, materiale delle palle da basket, tennis, baseball, golf…), il colore e le tue squadre preferite. I tuoi visitatori vedono il tuo sfondo. Le stesse impostazioni esistono in Impostazioni.',
      'Temi di stagione: durante l’All-Star (febbraio), i playoff (da aprile a giugno) e Natale, il colore del sito e una striscia in alto nello schermo cambiano da soli. Puoi disattivarli in Impostazioni, e il colore che hai scelto resta prioritario.',
      'Wishlist: «Modalità fiera» e «Condividi la mia wishlist» sono ora direttamente nella scheda Wishlist della tua galleria.',
      'Uscite: il pulsante Checklist apre la nostra setlist, e le checklist delle prossime uscite vengono aggiunte automaticamente.',
      'Galleria: pizzicando per ridurre la griglia, i nomi e i testi delle carte si adattano alla dimensione. Al tocco di una carta, si ingrandisce con dolcezza.',
      'Un solo set di icone a tratto sottile nei menu, un pallone da basket che rimbalza quando trascini per aggiornare (app) e uno sfondo della home più vivace.',
    ],
  },
  'Ajout en lot, calendrier des sorties, mode salon et plus': {
    t: 'Aggiunta in lotto, calendario delle uscite, modalità fiera e altro',
    p: [
      'Aggiunta in lotto: scegli le foto (fronte + retro) di più carte in una volta, vengono identificate automaticamente. Le carte non identificate si completano poi con «Da completare» nella tua galleria.',
      'Calendario delle uscite di carte da basket, aggiornato da solo ogni settimana, con un’agenda da aggiungere al tuo telefono. Le prossime uscite compaiono anche in alto nelle pagine Guide ed Eventi.',
      'Modalità fiera: sulla tua wishlist, una visualizzazione a righe grandi da spuntare «trovata», conservata sul tuo telefono (funziona anche senza rete).',
      'Wishlist condivisibile tramite link (sola lettura), che puoi interrompere in qualsiasi momento.',
      'Messaggi: rispondere a un messaggio citandolo (pressione lunga sul messaggio, poi «Rispondi»).',
      'Aggiunta di una carta: la tua bozza viene conservata se lasci la pagina, il pulsante «Salva» resta visibile in basso, e i piccoli «?» spiegano variante, numerazione, grado…',
      'Colore del sito a scelta: in Impostazioni (pagina «Impostazioni», nell’app come sul sito) o nella rotella dentata su computer. Il blu attuale resta la scelta predefinita.',
      'Contrasto migliore automaticamente se il tuo dispositivo lo richiede.',
      'Galleria: barra di salto rapido (A–Z o anni) quando ordini per giocatore o per anno, pizzico a due dita per cambiare la dimensione della griglia, e «Riprendi da dove eri rimasto».',
      'Il pulsante Indietro ti riporta esattamente dove eri nella galleria e nell’elenco.',
      '«⚖ Confronta» sulla galleria di un membro: ciò che hai e lui cerca, ciò che ha e tu cerchi, e le vostre carte in comune.',
      'Ricerca vocale (microfono) nella ricerca di carte.',
    ],
  },
  'Un site plus lisible et plus pratique': {
    t: 'Un sito più leggibile e più pratico',
    p: [
      'Menu avatar in alto a destra (computer): «Il mio profilo», «Novità» e «Esci». Un pulsante verde «Cosa c’è di nuovo?» nella tua home, e questa piccola finestra dopo ogni aggiornamento.',
      'Palette di comandi: Ctrl / ⌘ + K per andare ovunque o cercare una carta.',
      'Finestre di conferma nei colori del sito per le eliminazioni, e pulsanti «Elimina» rossi in I miei acquisti e Le mie vendite.',
      'Testi più leggibili (testi più piccoli ingranditi, grigi più chiari), titoli di pagina più nitidi, link sottolineati, campi più netti con un contorno blu quando scrivi, pulsanti-icona più grandi al tocco, sfondo un po’ più morbido.',
      'Galleria: «Condividi» e «Modifica» appaiono al passaggio del mouse su una carta (computer), nuova vista «Mosaico» in cui ogni carta conserva la sua forma, immagini che si definiscono mentre si caricano.',
      'I miei acquisti: evoluzione delle spese rispetto al mese scorso.',
      'Elenco: interruttore «Confortevole / Compatto» per vedere più righe.',
      'Ricerca: le tue carte consultate di recente, conservate sul tuo dispositivo. Messaggi: ricerca in una conversazione, con le parole trovate evidenziate.',
      'Accesso e registrazione: avviso «Maiuscole attivate», correzione degli errori di e-mail (gmial.com…) e un messaggio di errore più chiaro.',
      'Il numero di notifiche non lette appare nella scheda del browser. La rotella delle impostazioni non ha più cornice intorno.',
    ],
  },
  'Mes achats : corrections': {
    t: 'I miei acquisti: correzioni',
    p: [
      'Il totale «speso questo mese» corrisponde ora al tracciamento delle spese (un ordine conta una sola volta).',
      'Un acquisto in preparazione può essere segnato come ricevuto.',
      'Galleria: un’immagine che non si carica viene riprovata prima di mostrare «Immagine non disponibile».',
    ],
  },
  'Mes achats & ventes': {
    t: 'I miei acquisti e vendite',
    p: [
      'Una sola pagina «I miei acquisti» con le schede Acquisti, Vendite e Tracciamento gradazione.',
      'Redditività delle tue vendite, tracciamento dei tuoi invii in gradazione, prezzo consigliato quando metti in vendita.',
    ],
  },
  'Import de tes achats eBay et Vinted': {
    t: 'Importazione dei tuoi acquisti eBay e Vinted',
    p: [
      'Importazione automatica dei tuoi acquisti, aste e monitoraggi eBay, con i prezzi convertiti in euro.',
      'Acquisti Vinted tramite screenshot o link, tracciamento dei pacchi, budget mensile e grafico delle spese.',
    ],
  },
}
