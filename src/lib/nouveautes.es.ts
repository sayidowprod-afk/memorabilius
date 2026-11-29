import type { NewsTr } from './nouveautes'

// Traductions des nouveautés (es), indexées par le titre français de chaque entrée de nouveautes.ts.
export const es: Record<string, NewsTr> = {
  'Joueur mystère : un indice « actuel ou ancien » et un affichage plus clair': {
    t: 'Jugador misterioso: una pista «actual o antiguo» y una pantalla más clara',
    p: [
      'Jugador misterioso: una insignia te dice desde el principio si el jugador del día es un jugador actual (insignia azul claro) o un antiguo jugador retirado (insignia dorada). Aparece bajo tu número de intento.',
      'El cambio de jugador a medianoche (hora de París) ahora lo decide el servidor: todos cambian al mismo tiempo, aunque la hora de tu teléfono sea incorrecta.',
      'En el teléfono, el final de la partida es más compacto: la figura junto a su nombre y el resumen más ajustado.',
    ],
  },
  'Joueur mystère NBA, thème jour retravaillé et galeries plus fidèles': {
    t: 'Jugador misterioso NBA, tema claro renovado y galerías más fieles',
    p: [
      'Nuevo juego: el Jugador misterioso. Cada día, un jugador de la NBA (actual o antiguo) que encontrar en 8 intentos. Es el mismo para todos y cambia a medianoche, hora de París. Las casillas se colorean (equipo, conferencia, división, posición, altura, edad, número, país) para ayudarte, y al final ves su figura con un enlace a sus cartas. Está en el inicio (puedes moverlo u ocultarlo con «Personalizar») y en su propia página.',
      'Tema claro: nuevo fondo crema y textos azul marino. En el inicio, Pronos, los juegos (carta del día, sobres, jugador misterioso) y la «Visita guiada» se leen bien y comparten el mismo estilo de marcos.',
      'Galerías: el fondo que eliges se muestra ahora por completo en el tema claro, con textos, pestaña activa y marcos de cartas adaptados. Al pasar el cursor, una carta proyecta una sombra del color de su marco.',
      'Migas de pan («Setlist › Jugador», etc.) en las fichas de jugador, los equipos, los sets, las cartas, los teams y al editar un anuncio de intercambio.',
      'Sobres: el inventario muestra ahora todas tus cartas obtenidas (se detenía en 1000), y los sorteos evitan mejor las que ya tienes.',
    ],
  },
  'Bobbleheads de football américain (NFL), recherche avec les têtes': {
    t: 'Bobbleheads de fútbol americano (NFL), búsqueda con las cabezas',
    p: [
      'Llegan las figuras de la NFL: 100 jugadores con su cabeza, con la camiseta de su equipo (página de jugador, galería, Mis PC).',
      'Los 32 equipos de la NFL tienen sus 3 equipaciones con los colores reales: local, visitante y alternativa, con el número y la tipografía correctos.',
      'En Mis PC, al elegir el equipo o la equipación de un jugador de la NFL solo se ofrecen equipos de la NFL.',
      'Búsqueda: para los jugadores que tienen figura, se muestra su cabeza en lugar de las iniciales.',
      'Las nuevas cabezas y equipaciones aparecen enseguida, sin esperar a que tu navegador vacíe su caché.',
    ],
  },
  'Accueil mobile : pseudo toujours lisible': {
    t: 'Inicio móvil: nombre de usuario siempre legible',
    p: [
      'Inicio en el teléfono: tu nombre de usuario ya no se corta en la parte superior de la pantalla, se queda en una sola línea y su tamaño se adapta a su longitud.',
    ],
  },
  'Setlists plus justes, bobbleheads de baseball et galeries améliorées': {
    t: 'Setlists más precisas, bobbleheads de béisbol y galerías mejoradas',
    p: [
      'Sincronización de setlists: el motor encuentra mucho mejor la línea correcta de cada carta (año, colección, número, variante). Las cartas seguras se marcan solas; cuando duda, un botón «Por confirmar» te propone la línea en lugar de marcar al azar.',
      'Setlists: la lista de sets ahora se muestra en filas, con el top 10 del draft del año y sus fotos arriba (baloncesto, fútbol americano, hockey, béisbol). El top 5 de rookies de un set sigue el orden del draft, incluso en años antiguos.',
      'Bobbleheads de béisbol: 98 jugadores tienen su figura, en su página, arriba de la galería y en Mis PC, con sus equipos, equipaciones y el logo del equipo. Cuando añades un PC, se proponen todos los jugadores del sitio.',
      'Galerías: la cabecera se adapta (la figura ya no pasa sobre el botón «…»), las descripciones largas se pliegan con «Ver más», y el 1.º, 2.º y 3.º de la clasificación se muestran en oro, plata y bronce.',
      'Exportación de vídeo y foto: el tema de equipo se elige en dos pasos, primero el deporte y luego el equipo con su logo.',
      'Inicio en el teléfono: la carta del día se ha rehecho (carta grande, dos botones lado a lado) y la racha de días, la visita guiada y «¿Qué hay de nuevo?» están mejor ordenados.',
      'Tema claro: el texto vuelve a ser legible donde no lo era (páginas de set, eventos, lanzamientos, filtros de la galería).',
      'Correcciones: una venta de eBay ya no se registra dos veces cuando el comprador paga, añadir varias cartas a la vez vuelve a funcionar y los botones de los sobres ya no tapan la carta.',
    ],
  },
  'Bobbleheads : nouveaux maillots NBA et numéros par équipe': {
    t: 'Bobbleheads: nuevas camisetas NBA y números por equipo',
    p: [
      'Nuevas camisetas: las figuras de la NBA llevan ahora camisetas reales de equipo, con el nombre o el logo del equipo en el pecho, para las equipaciones local, visitante, alternativa y legendaria (Bobcats y SuperSonics incluidos).',
      'Números: cada camiseta tiene su tipografía, su tamaño y su posición de número. Algunas camisetas no llevan número, otras un logo colocado a mano.',
      'Equipos anteriores: al elegir un equipo en el que jugó el jugador, la figura muestra el número que llevó más tiempo allí.',
      'Sobres: la pantalla de apertura está recentrada, sin desplazamiento, y el contador ya no pasa bajo los botones.',
    ],
  },
  'Visite guidée et pack plus lisible': {
    t: 'Visita guiada y sobre más legible',
    p: [
      'Visita guiada: en tu primera conexión, un recorrido rápido por el inicio y luego por tu galería te guía paso a paso para añadir tu primer PC y tu primera carta. Está traducida a todos los idiomas del sitio.',
      'Puedes volver a lanzarla cuando quieras: botón «Visita guiada» en el inicio o en la página Tutorial, con minitutoriales (importar una carta, trades, setlists, galería, juegos).',
      'Sobres: el contador de reserva ya no pasa por encima de la parte superior del sobre, es más fácil cortarlo.',
    ],
  },
  'Packs : doublons, week-end bonus et nouveau pack': {
    t: 'Sobres: duplicados, fin de semana bonus y un sobre nuevo',
    p: [
      'Nuevo sobre, con apertura por línea de corte: la tira superior se levanta bajo tu dedo y luego cae. El reverso de las cartas toma el color de su rareza, con sonidos y un ambiente según tu mejor carta.',
      'Cada carta te dice si es NUEVA o un duplicado (×2, ×3…). Las cartas que ya tienes salen menos a menudo. 15 duplicados se cambian por un sobre bonus del tema que elijas (mixto, baloncesto…), también en «Mis cartas».',
      'Fin de semana bonus: el sábado y el domingo, un sobre cada 30 minutos. Puedes compartir el póster de tu tirada.',
      'En el inicio, ahora puedes reorganizarlo u ocultarlo todo, bloque por bloque (galería, accesos directos, búsqueda, pronos, joyas, podio…). Pronos más legibles.',
    ],
  },
  'Les packs de cartes arrivent sur l’accueil': {
    t: 'Los sobres de cartas llegan al inicio',
    p: [
      'Un sobre gratis cada hora (10 en reserva): córtalo y salen seis cartas reales de la base una tras otra, de común a legendaria. Al menos 1 rara garantizada, y una épica garantizada después de 10 sobres sin ninguna.',
      'Tras la tirada: wishlist, enlace al set y compartir en Discord las cartas épicas y legendarias. «Mis cartas obtenidas» guarda tu historial, con orden y filtros.',
      'El inicio muestra la carta del día y el sobre lado a lado, y carga más rápido. En el teléfono, el menú de una colección de la galería por fin se abre al tocar.',
    ],
  },
  'Team Sets sur les pages de set': {
    t: 'Team Sets en las páginas de set',
    p: [
      'En cada página de set, la sección «Team Sets» lista las franquicias con su total real de cartas (paralelas y colores excluidos), ordenadas de la A a la Z.',
      'Un clic en una franquicia abre todas sus cartas del set, serie por serie, con una casilla para marcarlas y un botón «Marcar todo».',
      'El menú superior es más grande y más legible, con «Checklist» y «Team Sets».',
    ],
  },
  'Les pages de set refaites': {
    t: 'Páginas de set rehechas',
    p: [
      'Cada set tiene una página más completa: cifras clave (cartas, cartas base, rookies, firmadas y reliquias, series, paralelas), barra de navegación y tu progreso arriba.',
      'Top 5 rookies: las 5 primeras elecciones del draft del año, con su foto y su número de cartas en el set. Más los rookies firmados que cazar y una búsqueda «¿quién ha firmado?».',
      'Las cartas del set se recorren por serie (base, inserts, firmas, reliquias, paralelas), en cuadrícula o en lista, con lo que tienes y lo que te falta. Franquicias y rainbow completan la página.',
      'Para marcar tus cartas o gestionar tu wishlist, el botón «Marcar mis cartas» abre la antigua página de seguimiento.',
    ],
  },
  'Tes PC deviennent des boîtes de figurines': {
    t: 'Tus PC se convierten en cajas de figuras',
    p: [
      'Galería, pestaña Objetivos: cada PC de jugador es una caja de figura al estilo Funko Pop. El bobblehead está en la caja, con los colores de su equipo, con tus cartas arriba a la izquierda (el anillo verde se llena con tu progreso) y el nombre en cursiva. Los PC sin figura toman la foto del jugador, los PC de equipo toman el logo.',
      'Botón de camiseta arriba a la derecha: elige la equipación de tu bobblehead (local, visitante, alternativa, legendaria) en cualquier equipo: el del jugador, aquellos por los que pasó o todos los demás, incluidos los Charlotte Bobcats y los Seattle SuperSonics. La elección también se ve en la cabecera de tu galería.',
      'Páginas de jugador: un menú desplegable «Clasificación completa» muestra los 100 primeros coleccionistas del jugador.',
    ],
  },
  'Annonces Trades au style du site': {
    t: 'Anuncios de Trades con el estilo del sitio',
    p: [
      'La ventana de un anuncio (foto, datos, vendedor, botones) adopta el estilo del sitio: fondo azul marino, esquinas rectas, tipografía de títulos. Más legible en el teléfono.',
    ],
  },
  'Plus de bobbleheads et Trades sur téléphone': {
    t: 'Más bobbleheads y Trades en el teléfono',
    p: [
      'Bobbleheads: 356 jugadores tienen ya su figura en su página, y llegan más cada día.',
      'Trades en el teléfono: la búsqueda, el equipo y los botones RC / Auto / Patch / Num siguen visibles, el resto de filtros se despliega. Los anuncios se muestran de dos en dos.',
      'Ofertas en el teléfono: la ventana de oferta pone lo esencial primero (cartas, total, descuentos, precio) y el perfil del vendedor se reduce a una pequeña banda, todo en una sola pantalla.',
    ],
  },
  'Trades refaits, offres groupées et exports vidéo fluides': {
    t: 'Trades rehechos, ofertas agrupadas y exportaciones de vídeo fluidas',
    p: [
      'Trades: nueva página con una barra de filtros a la izquierda (búsqueda, tipo, deporte, etiquetas RC / Auto / Patch / Num, equipo, año, orden) y anuncios en forma de ticket: nombre del jugador en grande, equipo, datos de la carta, barra de puntos fuertes y precio.',
      'Ofertas: puedes elegir varias cartas de un mismo vendedor y proponer un precio por todas, con botones −5 / −10 / −15 % (un segundo clic quita el descuento) o tu propio precio. El perfil del vendedor aparece al lado, como en su galería. Una oferta dura ahora 7 días.',
      'Añadir / editar una carta: el campo de precio siempre está ahí, incluso sin venta, con un interruptor Público (etiqueta en la carta) / Privado (visible solo para ti).',
      'Exportaciones de vídeo (carta, colección, balance del año): siempre a 60 imágenes por segundo y en plena calidad, en todos los dispositivos (MP4).',
      'Inicio: la carta de rascar es mucho más fluida en ordenador. Galerías: se muestra un logo de Memorabilius animado durante la carga.',
    ],
  },
  'Recherches de cartes jusqu’à 30 fois plus rapides': {
    t: 'Búsquedas de cartas hasta 30 veces más rápidas',
    p: [
      'Cartas de un jugador, «mismas cartas en otros miembros», cartas de un equipo, número de cartas en venta y mapa del sitio: estas búsquedas usan ahora el índice de la base de datos en lugar de recorrer toda la tabla de cartas (de 1,7 s a unas decenas de milisegundos las más pesadas).',
      'Series de un jugador e insignias al arrancar la app: los resultados se guardan en memoria compartida y la base de datos se solicita menos.',
    ],
  },
  'Premières visites plus rapides et site plus léger': {
    t: 'Primeras visitas más rápidas y sitio más ligero',
    p: [
      'Páginas de jugador y de equipo: la primera visita (tras una actualización o una semana sin visitar) tardaba de 5 a 8 segundos porque un servicio externo de la NBA ya no respondía. El tiempo de espera se ha reducido y estas páginas se abren mucho más rápido.',
      'Menos carga en tu ordenador y tu teléfono: las imágenes ya no animan su efecto de carga de forma continua una vez mostradas (sobre todo visible en las galerías).',
      'Inicio: el bloque Pronos ya no tiene marco de fondo y sigue el ancho de la pantalla; la sección TCG, el directorio, las páginas de equipo y la página pública de una carta también se ensanchan en pantallas grandes.',
    ],
  },
  'Pages joueur plus rapides et fin de l’erreur à l’ouverture': {
    t: 'Páginas de jugador más rápidas y fin del error al abrir',
    p: [
      'Páginas de jugador: la búsqueda de las cartas de un jugador pasa por una nueva función de la base de datos que usa el índice de nombres y ya no recorre toda la tabla de cartas (1,7 s de media antes, unas decenas de milisegundos ahora).',
      'Inicio: la página «Se ha producido un error» que aparecía a veces al abrir el sitio o la app para los miembros conectados está corregida (módulo Pronos).',
    ],
  },
  'Site plus rapide et plus léger': {
    t: 'Sitio más rápido y más ligero',
    p: [
      'Navegación: el perfil, las notificaciones y el estado «en línea» ya no se piden de nuevo en cada página, las páginas se encadenan con menos espera.',
      'Estadísticas: solo se cuentan las visitas a las galerías (insignias de visitas y resumen semanal sin cambios), el resto del sitio ya no envía una petición en cada página.',
      'Pronos, páginas de equipo y QR del sitio: las respuestas se guardan en memoria unos minutos y se muestran más rápido.',
      'Entre bastidores: base de datos aligerada (reglas de seguridad optimizadas), dependencias innecesarias eliminadas, sitio más ligero de desplegar.',
    ],
  },
  'Galerie : 6 cartes par ligne sur grand écran': {
    t: 'Galería: 6 cartas por fila en pantalla grande',
    p: [
      'En pantallas de 1440p o más, la cuadrícula de la galería muestra 6 cartas por fila (10 en vista compacta) en lugar de 5 (8), para que las cartas no se vuelvan inmensas. No cambia nada en pantallas más pequeñas.',
    ],
  },
  'Le site s’adapte aux grands écrans': {
    t: 'El sitio se adapta a las pantallas grandes',
    p: [
      'En pantallas anchas (1440p, 4K), la galería, las páginas de jugador, la búsqueda, los trades y el pie de página usan ahora todo el ancho de la pantalla en lugar de quedarse en 1400 px. No cambia nada en pantallas más pequeñas.',
    ],
  },
  'Offres de prix, classement par joueur et site plus rapide': {
    t: 'Ofertas de precio, clasificación por jugador y un sitio más rápido',
    p: [
      'Ofertas: en una carta en venta de la pestaña Anuncios, el botón «Hacer una oferta» te permite proponer un precio. Sin pago en el sitio: si el vendedor acepta, el resto se resuelve entre vosotros.',
      'Vendedores: cuando un miembro marca como favorita una de tus cartas en venta, puedes proponerle un precio. Acepta o rechaza como con una contraoferta. Una nueva pestaña «Ofertas de precio» en Trades reúne las ofertas recibidas y enviadas con su estado.',
      'Clasificación por jugador: tu página de jugador muestra «Top x %» de los coleccionistas de ese jugador, y la galería lo muestra en pequeño sobre cada bobblehead de tus PC. Los tres primeros se indican como 1.º, 2.º y 3.º.',
      'Bobbleheads: 146 jugadores tienen ya su figura, con 7 nuevos (Beringer, OG Anunoby, Nolan Traoré, Myles Turner, Chet Holmgren, Coby White y Rayan Rupert). Llegan más cada día.',
      'Perfil en el teléfono: «Seguir» junto a «⋯» con el mismo estilo, «Comparar» y «Denunciar» en el menú «⋯», la valoración de intercambios bajo los seguidores, los números grandes de las estadísticas que ya no se solapan y el nombre de usuario que ya no se escribe en vertical. En ordenador, las figuras de los PC están más juntas.',
      'Páginas de jugador: los jugadores con apóstrofo en el nombre (Shaquille O’Neal, De’Aaron Fox, Kyle O’Quinn…) muestran ahora su número, posición, altura, peso, edad e historial de equipos.',
      'Rapidez: el inicio, las galerías, las páginas de jugador y el visor 3D envían muchas menos peticiones a la base de datos y se recargan más rápido.',
    ],
  },
  'Pages joueur et équipe bien plus rapides': {
    t: 'Páginas de jugador y equipo mucho más rápidas',
    p: [
      'Páginas de jugador y de equipo: tardaban unos 10 segundos en mostrarse; ahora se guardan en memoria y se abren casi al instante tras la primera visita.',
      'Las cartas de los coleccionistas que comparten un archivo CSV ya no ralentizan la apertura: las que aún no están listas se recuperan en segundo plano y aparecen en la siguiente visita.',
      'Galería en el teléfono: el botón «⋯» y el botón de personalización están lado a lado, con el mismo estilo, y «+ Añadir» se queda debajo.',
    ],
  },
  'Bobbleheads, galerie sur téléphone et onglet Rencontre': {
    t: 'Bobbleheads, galería en el teléfono y pestaña Encuentro',
    p: [
      'Bobbleheads: 139 jugadores tienen ya su figura en su página, y llegan más cada día. Los que aún no la tienen conservan su foto.',
      'Misma camiseta para todo un equipo: una figura lleva la camiseta y el número de su equipo (o del equipo en el que el jugador más jugó, para los retirados), como Iverson con los 76ers. Jimmy Butler y Jimmy Butler III muestran la misma figura.',
      'Galería: las figuras de los jugadores de tus PC aparecen en la cabecera de tu perfil, sobre la línea de estadísticas. La banda «Top x % de los coleccionistas» se ha quitado de la cabecera.',
      'Teléfono: perfil más compacto (foto más pequeña con el nombre de usuario al lado, logos de los equipos favoritos en la misma línea, seguidores y bio más ajustados, botón de Discord del tamaño de las demás redes) y página de jugador con la figura a la izquierda, como en ordenador.',
      'Trades: una nueva pestaña «🤝 Encuentro» para los salones. Muestra tu QR; el otro coleccionista lo escanea (con la cámara de su teléfono o el botón «Escanear un QR») y ve de golpe lo que tiene para ti y lo que tú tienes para él, con el botón «Proponer un intercambio».',
      'Wishlist: en modo salón, un botón «Mi QR de encuentro» abre directamente esta pestaña.',
    ],
  },
  'Pages joueurs : nouveau look et bobbleheads': {
    t: 'Páginas de jugador: nuevo aspecto y bobbleheads',
    p: [
      'Página de jugador: nueva cabecera con el nombre en grande, etiquetas (número, posición, altura, peso, edad) y una cronología de equipos con sus logos. Los colores de la cabecera y de los valores siguen al equipo del jugador.',
      'Bobbleheads: los jugadores que tienen uno muestran su figura, con la camiseta y el número de su equipo actual (o del equipo en el que más jugaron, para los retirados). Los demás muestran su foto en su lugar.',
      'Checklist: aparece plegada al principio y solo se carga cuando la abres (también en las páginas de equipo).',
    ],
  },
  'Listes de cartes plus rapides': {
    t: 'Listas de cartas más rápidas',
    p: [
      'Páginas de jugador y de equipo: la lista «En las colecciones» se carga mucho más rápido cuando te desplazas o cambias un filtro (RC, auto, patch, orden…). La búsqueda se hace una sola vez y luego todo ocurre sin esperar.',
    ],
  },
  'Classeurs plus légers, flèches dans le viewer': {
    t: 'Carpetas más ligeras, flechas en el visor',
    p: [
      'Carpetas: una galería con muchas carpetas carga bastante menos. La pestaña solo muestra los lomos (color, portada, número de cartas); las cartas de una carpeta solo se cargan cuando la abres. A partir de 120 carpetas, cada grupo se pliega («Mostrar N carpetas»).',
      'Visor 3D: el deslizamiento del dedo para cambiar de carta se sustituye por dos flechas discretas a izquierda y derecha, para no estorbar la rotación de la carta.',
    ],
  },
  'Signalement refait, profils avec beaucoup de classeurs': {
    t: 'Denuncia rehecha, perfiles con muchas carpetas',
    p: [
      'Perfil: el botón «Denunciar» tiene una bandera de verdad y el mismo formato que «Comparar», en lugar del emoji rojo aislado.',
      'Carpetas: un perfil con muchísimas carpetas ya no hace ir lenta ni se cuelga la app. Las estanterías se muestran por bloques (72 carpetas, luego «Mostrar más») y los contadores de cartas solo se cargan para las carpetas visibles.',
    ],
  },
  'Cartes vendues : affichage corrigé': {
    t: 'Cartas vendidas: visualización corregida',
    p: [
      'Galería: marcar una carta como vendida, reservada o en venta ya no afecta a las demás cartas que tienen la misma foto. Ya no muestran «VENDIDA» por error.',
      'Trades: las cartas ya vendidas ya no se proponen a otros miembros (anuncios, coincidencias de wishlist, Swipe).',
    ],
  },
  'Mon année en cartes en vidéo, alertes eBay, avis d’échange en vitrine': {
    t: 'Mi año en cartas en vídeo, alertas de eBay, opiniones de intercambio en escaparate',
    p: [
      'Galería: solo en diciembre, como un balance anual, una banda en la parte superior del sitio, un banner en tu galería y el menú «📅 Mi año en cartas» abren un vídeo vertical de 16 segundos (y una imagen) con tus cifras del año: cartas añadidas, mes más activo, puntos fuertes RC / auto / patch, marca n.º 1 y tus tres cartas más bellas (primero las de tu Grail Wall, luego las más raras, nunca por precio). Todo se calcula en tu dispositivo.',
      'Wishlist: cuando una carta tiene un precio objetivo, el sitio busca cada mañana anuncios de eBay a ese precio o menos (con envío incluido cuando se conoce) y te avisa. Un enlace «Buscar en Vinted» abre la búsqueda ya rellenada (Vinted no permite alertas automáticas).',
      'Galería: un esqueleto (cabecera, pestañas, cuadrícula gris) se muestra enseguida al abrir, en lugar de la pantalla vacía. Directorio: toda la fila de un coleccionista abre su galería, no solo su nombre de usuario.',
      'Galería: la pestaña Comentarios muestra en escaparate las opiniones positivas (4 o 5 estrellas con una palabra) dejadas por los compañeros de intercambio.',
    ],
  },
  'Photos de setlist plus justes, messages traduits, mentions, Rainbows': {
    t: 'Fotos de setlist más precisas, mensajes traducidos, menciones, Rainbows',
    p: [
      'Setlists: las fotos mostradas en cada línea proceden ahora únicamente de una carta que es exactamente esa línea (mismo set, mismo número, misma paralela). Se acabaron las cartas de otro set.',
      'Paralelas: una estrella ☆ en cada paralela que te falta la añade a tu wishlist, sin salir de la carta.',
      'Objetivos: una nueva pestaña «🌈 Rainbows» lista los jugadores cuyas paralelas coleccionas, con tu progreso.',
      'Setlists: flechas «← 2019-20 Prizm» y «2021-22 Prizm →» para pasar de una temporada a otra de la misma colección.',
      'Mensajes: un botón «🌐 Traducir» bajo los mensajes recibidos, a tu idioma. También aparece una advertencia cuando un mensaje propone un pago que no protege al comprador (PayPal «amigos y familiares», pago fuera del sitio…).',
      'Comentarios: escribe «@» y el principio de un nombre de usuario para mencionar a un miembro, que recibe una notificación.',
      'Trades: si coleccionas un set (al menos 10 cartas marcadas), se te avisa cuando una carta que te falta se pone en intercambio (como máximo una notificación al día).',
      'Visor 3D: en una carta que no está guardada en un set, aparecen sugerencias bajo «Colocar en un set»: la colección probable si no tiene ninguna, o las variantes existentes si la suya no está en la checklist. Un clic corrige la carta y la guarda.',
      'Setlists: al denunciar «Imagen incorrecta» en una foto, la ocultas para ti; cuando dos miembros distintos la denuncian, se retira de la línea.',
    ],
  },
  'Setlists : qui a la carte qui te manque ?': {
    t: 'Setlists: ¿quién tiene la carta que te falta?',
    p: [
      'Visor 3D: un panel «Paralelas» (cerrado de base) bajo los botones de la carta. Lista todas sus variantes en el set (Silver, Gold, Red…), las que tienes (✓) y las que te faltan, con tu progreso. Un clic en una paralela abre su carta en 3D, la tuya o la de otro miembro.',
      'Setlists: en una línea que te falta, aparece una insignia verde «👥 3 la tienen» cuando otros miembros tienen exactamente esa carta (mismo set, número y variante) para intercambiar. Un clic te muestra quiénes, con un enlace a su galería.',
    ],
  },
  'La carte suit l’inclinaison de ton téléphone': {
    t: 'La carta sigue la inclinación de tu teléfono',
    p: [
      'Visor 3D en el teléfono: la carta se inclina ligeramente (15° como máximo) cuando mueves el teléfono, con un suave reflejo encima. La foto nunca se modifica. En iPhone, el sitio pide permiso para el sensor de movimiento en el primer toque.',
      'Pronos: un botón «Ocultar resultados» oculta los resultados de los partidos terminados (y los balances). Toca «Ver el resultado» para revelar un partido, o «Revelar todo este día». Práctico si ves los partidos en diferido.',
      'Setlists: ahora ves el estado de tus solicitudes (solicitada, en curso, añadida) y las de otros miembros, con un botón «Yo también» para decir que quieres la misma. Recibes una notificación cuando tu setlist se añade.',
    ],
  },
  'Le Défilé, notifications regroupées, revue de lot': {
    t: 'El Desfile, notificaciones agrupadas, revisión de lote',
    p: [
      'Nuevo «Desfile» (en el teléfono, en lugar del modo Story): tus cartas desfilan en perspectiva, la del centro de frente y las demás inclinadas a cada lado. Deslízalas con el dedo, toca la del centro para abrirla.',
      'Notificaciones: los «me gusta» en una misma carta el mismo día se agrupan en una línea, con los avatares apilados («Alex, Julie y 18 más han dado me gusta a tu carta»). Un toque muestra el detalle.',
      'Directorio: la vista previa de un coleccionista se mantiene abierta cuando pasas por encima, con sus equipos favoritos y dos botones (Ver la galería, Escribir).',
      'Galería en el teléfono: desliza hacia la izquierda o la derecha para pasar a la pestaña vecina.',
      'Añadir en lote: un botón «Revisar las cartas» al final. Las cartas desfilan en grande: desliza a la derecha si es correcta, a la izquierda para corregir los campos sin salir de la revisión.',
    ],
  },
  'Recherche dans mes cartes et nettoyage des noms': {
    t: 'Búsqueda en mis cartas y limpieza de nombres',
    p: [
      'Búsqueda de la parte superior: tus propias cartas aparecen ahora en las sugerencias, en un grupo «Mis cartas», con un filtro para ver solo esas.',
      'Limpiar mis nombres: si un mismo jugador o equipo está escrito de varias formas en tu galería («Lebron James» y «LeBron James», «Sixers» y «Philadelphia 76ers»), un banner te propone unificarlos. No se modifica nada sin tu acuerdo, y si no hay nada que unificar, no se muestra nada.',
    ],
  },
  'Trades : brouillons d’offres et relance': {
    t: 'Trades: borradores de ofertas y recordatorio',
    p: [
      'Borradores de ofertas: si cierras la ventana de una oferta sin enviarla, se guarda en tu dispositivo. La encuentras en «Mis intercambios», sección «Borradores de ofertas», y al reabrir el intercambio con el mismo miembro.',
      'Recordar una oferta: cuando una oferta lleva 3 días sin respuesta, un botón «Recordar» envía un recordatorio educado al miembro. Se puede enviar otro recordatorio 3 días después.',
      'Nueva pestaña «Swipe»: las cartas en intercambio de otros miembros desfilan a pantalla completa. Desliza a la derecha para dar me gusta, a la izquierda para pasar. Si el otro también ha dado me gusta a una de tus cartas, es un match y la oferta se abre ya preparada. Un «me gusta» permanece invisible mientras no haya match.',
      'Swipe: el botón «Filtros» arriba a la derecha permite ver solo ciertas cartas (equipo, jugador, colección, año, RC, auto, patch). Tus filtros se guardan.',
      'Ventana de intercambio: muestra ahora todas las cartas de ambos miembros, incluso más allá de 1000 cartas.',
    ],
  },
  'Mes decks : il te manque combien de cartes ?': {
    t: 'Mis mazos: ¿cuántas cartas te faltan?',
    p: [
      'Nueva página «Mis mazos»: pega la lista de un mazo (una carta por línea, p. ej. «4 Charizard ex»), el sitio la compara con las cartas de juego de tu galería y te dice cuántas cartas te faltan, con la lista para copiar.',
      'Ficha de una carta de juego: un enlace «Todas las cartas de este personaje» a la página del personaje.',
    ],
  },
  'TCG : accueil dédié, guide, annonces et ajout en lot': {
    t: 'TCG: inicio dedicado, guía, anuncios y añadir en lote',
    p: [
      'Inicio: un bloque «TCG» con tus juegos, el número de cartas, el valor estimado de tu colección y accesos rápidos. Con el ajuste «TCG» solo, las joyas y los podios de deporte se ocultan.',
      'La elección «Deporte / TCG / Ambos» está ahora también en el menú ⚙️ de arriba y en el registro.',
      'Añadir en lote: elige el tipo de cartas (Deporte o un juego) para todo el lote.',
      'Anuncios e intercambios: estado, idioma y edición de las cartas de juego, y un filtro TCG.',
      'Nueva guía de cartas de juego: /tcg.',
      'Añadir carta: el botón «Añadir a mi galería» vuelve a estar al final del formulario, como antes.',
    ],
  },
  'Cartes à jouer (TCG) : Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece': {
    t: 'Cartas de juego (TCG): Pokémon, Magic, Yu-Gi-Oh!, Lorcana, One Piece',
    p: [
      'Nuevo ajuste «Colecciono» (Ajustes): Deporte, TCG o Ambos. Con «TCG» solo, los pronos desaparecen de tu inicio.',
      'Añadir una carta: elige el tipo (Deporte o un juego). Una carta de juego tiene sus propios campos: expansión, número, rareza, acabado, idioma, edición y estado (de Mint a Poor, como en Cardmarket).',
      'Búsqueda de carta: escribe el nombre y la ficha se rellena sola (Pokémon y Magic), con el precio en euros cuando existe.',
      'Escaneo con IA: la cámara también reconoce las cartas de juego y rellena el juego, la expansión, el número, la rareza y el idioma.',
      'Galería: filtros Deporte / TCG / por juego, insignias en las cartas, búsqueda por número (p. ej. 025/165), rareza, idioma o edición.',
      'Progreso por expansión para las cartas Pokémon (p. ej. 42 / 172), y precios de Cardmarket (Pokémon) o Scryfall (Magic) en la ficha de una carta.',
    ],
  },
  'Cartes multi-équipes : chaque équipe a ses cartes': {
    t: 'Cartas multiequipo: cada equipo tiene sus cartas',
    p: [
      'Cartas con varios equipos (traspaso, antiguos compañeros…): en las listas y los filtros, cada equipo aparece solo (Boston Celtics, Philadelphia 76ers, Toronto Raptors…) en lugar de una línea larga. La carta se encuentra en cada uno de sus equipos.',
      'Esto se aplica al filtro «Equipo» de la galería, a «Equipo destacado», a la exportación de la galería y al filtro de la ventana de intercambio.',
    ],
  },
  'Galerie plus rapide, envois de photos accélérés, aide au cadrage retirée': {
    t: 'Galería más rápida, envíos de fotos acelerados, ayuda de encuadre retirada',
    p: [
      'Galería: solo descarga ya la información útil para mostrarse, la vista previa de carga usa las miniaturas pequeñas y tiene la misma altura que las cartas reales (se acabó el salto de página), y tu última galería se muestra de inmediato al abrir mientras llegan los datos frescos.',
      'Búsqueda: escribir sigue siendo fluido incluso con una colección muy grande.',
      'Visor 3D: se prepara en cuanto tocas o pasas el cursor por una carta, así que se abre más rápido.',
      'Añadir cartas (una a una y en lote): la foto, su versión HD y su miniatura salen al mismo tiempo, así que el envío es más corto.',
      'Navegación: «Mi galería» va directamente a tu galería, sin redirección.',
      'Sitio más ligero: solo se cargan el francés y el idioma elegido (antes, los cinco), así que las páginas se abren más rápido.',
      'Inicio: el cálculo de tus pronos ganados ya no se relanza en cada visita, y el resumen de tus intercambios se guarda 1 minuto: el inicio se muestra más rápido cuando vuelves.',
      'Cámara: la ayuda de encuadre se ha retirado (ralentizaba la cámara).',
    ],
  },
  'Zoom de l’appareil mémorisé, accueil plus clair, photo plus rapide': {
    t: 'Zoom de la cámara memorizado, inicio más claro, foto más rápida',
    p: [
      'Cámara: tu último zoom se recuerda para cada objetivo y se vuelve a aplicar al abrir (ya no hace falta pulsar varias veces «+»).',
      'Cámara: la foto se procesa más rápido una vez hecha (menos decodificaciones inútiles).',
      'Inicio: tus objetivos se muestran como anillos de progreso con las cifras (p. ej. 430/500).',
      'Inicio: el mensaje de bienvenida se adapta a la hora, al fin de semana y a tu idioma.',
      'Inicio: los pronos muestran primero 3 partidos, con un botón para ver los demás: la pantalla es más legible.',
      'Insignias: la burbuja informativa ya no se sale de la pantalla en el teléfono.',
    ],
  },
  'Exports vidéo et image, mode Story, galerie plus légère, alertes de vente': {
    t: 'Exportaciones de vídeo e imagen, modo Story, galería más ligera, alertas de venta',
    p: [
      'Exportación de imagen y vídeos (menú «⋯» de tu galería): varias cartas en una misma exportación. Un vídeo que encadena tus cartas (transición y duración a tu elección), una hoja de contactos o un carrusel listo para publicar (una imagen por carta).',
      'Exportaciones: formato 9:16 (story), 4:5, 1:1 o 16:9, y tres plantillas (Sobria, Neón, Escaparate). Las cartas se eligen y ordenan como quieras, o se toman entre las más valiosas (primero las 1/1), las últimas añadidas o al azar. Todo se crea en tu dispositivo.',
      '«Exportación de seguro / datos»: la antigua exportación se queda en su propia entrada.',
      'Modo Story (en el teléfono): tus cartas una a una a pantalla completa, para desplazar con el dedo.',
      'Galería más ligera: la cuadrícula carga miniaturas unas 3 veces más pequeñas que las fotos (el visor 3D conserva siempre la foto completa). Para tus cartas antiguas, un banner en la parte superior de tu galería te propone crearlas con un clic. También se guardan para el modo sin conexión.',
      'Galerías grandes: en un visitante, las cartas más allá de la 1000 solo llegan cuando se necesitan.',
      'Menú «⋯» de la galería más corto: «Compartir» agrupa el enlace y el Multi-QR, y la placa de salón ya no figura en él.',
      'Mensajes: una búsqueda en la parte superior de la lista encuentra a un miembro o un mensaje.',
      'Lanzamientos: bajo cada set, «🎯 N jugadores de tu wishlist en este set».',
      'Mis ventas: alertas sobre tus anuncios de eBay (nueva puja, nuevos seguidores, termina en 1 h, vendido o sin comprador) y recordatorio de los paquetes por enviar. Cada alerta se ajusta en «🔔 Alertas».',
      'Se retira el modo mosaico de la galería.',
    ],
  },
  'Aide au cadrage, réessai carte par carte, galerie plus fluide': {
    t: 'Ayuda de encuadre, reintento carta a carta, galería más fluida',
    p: [
      'Cámara: el marco se pone verde cuando tu carta está bien alineada. Un botón «Ayuda de encuadre» arriba a la izquierda permite desactivarlo.',
      'Cantidad por carta: el campo «Ejemplares» está disponible en la ficha de la carta, y «×3» se muestra en la miniatura y en el visor.',
      'Añadir en lote: cada carta fallida tiene su botón «Reintentar esta carta». Si el detector de esquinas no está disponible, la foto se añade tal cual en lugar de fallar, y luego puedes ajustar las esquinas.',
      'Visor 3D: la carta se abre sin parpadeos, y la barra de filtros de la galería ya no pasa por encima.',
      'Galería: menos cálculos en cada acción, así que es más fluida en colecciones grandes (apertura de una carta, búsqueda, filtros).',
    ],
  },
  'Ajout en lot plus sûr, quantité par carte, viewer sans clignotement': {
    t: 'Añadir en lote más seguro, cantidad por carta, visor sin parpadeos',
    p: [
      'Añadir en lote: las esquinas de cada foto se detectan en cuanto llega a la lista. Cuando el recorte es dudoso, la carta lleva una insignia «Recorte por revisar» y un botón «Ajustar las esquinas» abre el mismo ajuste que para una carta suelta.',
      'Añadir en lote: si la página se cierra o se cuelga en pleno lote, las cartas aún no añadidas se guardan en tu dispositivo y el sitio te propone retomarlas a tu vuelta.',
      'Añadir en lote: elige una colección para todo el lote (o carta por carta) y marca «En venta / intercambio».',
      'Cantidad por carta: una sola ficha para varios ejemplares idénticos («×3» en la miniatura y en el visor). El campo «Ejemplares» está en la ficha de la carta.',
      'Visor 3D: se acabaron los parpadeos al abrir y al modificar una carta (precio, colección…). La miniatura que tocas «crece» hasta el visor, y la imagen en alta definición empieza a cargar en cuanto apoyas el dedo.',
      'Red lenta: con 3G o en ahorro de datos, la galería carga miniaturas mucho más ligeras.',
      'Trade Matching: las cartas se abren en el visor 3D.',
      'Cámara: la foto tomada corresponde ahora exactamente a lo que ves en pantalla, con o sin zoom.',
      'Correcciones: botón «Ocultar» de los mensajes, flecha de volver arriba que tapaba los botones de la carpeta, menú de las páginas de la carpeta ilegible en modo oscuro, banner «Retomar tu borrador» en el teléfono.',
    ],
  },
  'Propositions dans la wishlist, Trade Matching plus juste': {
    t: 'Sugerencias en la wishlist, Trade Matching más preciso',
    p: [
      'Wishlist: cuando escribes un jugador o un equipo, el sitio te propone los nombres exactos (Philadelphia 76ers, Andre Iguodala…). Se acabaron las erratas que hacen perder una alerta.',
      'Trade Matching: el sitio ya nunca te propone una carta que ya tienes en tu colección.',
    ],
  },
  'Une équipe dans ta wishlist, Trade Matching': {
    t: 'Un equipo en tu wishlist, Trade Matching',
    p: [
      'Trades: la pestaña «Para ti» se llama ahora «Trade Matching».',
      'Wishlist: ahora puedes indicar un equipo (por ejemplo Iguodala con los 76ers). Las alertas y los intercambios solo te proponen entonces las cartas del jugador en ese equipo.',
    ],
  },
  'Trouve les meilleurs échanges et un seul prix par carte': {
    t: 'Encuentra los mejores intercambios y un solo precio por carta',
    p: [
      'Trades, pestaña «Para ti»: el botón «Buscar los mejores compañeros» recorre las colecciones y las wishlists de todos los miembros, y clasifica a aquellos con los que el intercambio es más interesante (puntuación sobre 100, valores equilibrados, intercambio perfecto).',
      'En la ventana de intercambio, un pequeño € verde señala las cartas que están en Venta/Trade.',
      'Un solo precio por carta: el bloque «Precio de la carta» tiene ahora un interruptor Público / Privado. Público, el precio se muestra en la carta; Privado, solo lo ves tú. Se acabó el valor estimado aparte.',
    ],
  },
  'Ajout en lot plus fiable et plus clair': {
    t: 'Añadir en lote más fiable y más claro',
    p: [
      'Añadir en lote: una sola lista de cartas para las fotos, la ráfaga y las páginas de carpeta. Puedes mezclarlas sin perder nada, y quitar una carta la quita de verdad.',
      'Página de carpeta: fotografía primero el anverso y luego añade el reverso cuando quieras. La disposición (3 × 3, 3 × 4…) se adivina sola, y los huecos simplemente estimados (¿fundas vacías?) ya no se añaden sin que los marques.',
      'Si la adición se detiene (botón Detener, corte de red), tus cartas se quedan en la lista: «Reanudar» continúa donde se paró y «Reintentar» relanza los fallos. Nada se añade por duplicado.',
      'Las cartas se envían de tres en tres, así que mucho más rápido. La pantalla se queda encendida durante el envío y una alerta te avisa si sales de la página por error.',
      'Menos cuelgues en el teléfono con muchas fotos, y un resumen final con un enlace directo a las cartas «Por completar».',
      'Inicio: las «Últimas joyas» vuelven a desfilar solas en el teléfono.',
      'Búsqueda superior: chips Todo / Equipos / Jugadores / Miembros para filtrar, y tus últimas búsquedas propuestas nada más abrir.',
      'Galería: tras una eliminación, tienes 8 segundos para deshacer, con una cuenta atrás bien visible.',
      'Carpeta: cuando mueves una carta, la funda de destino se ilumina, una chapa por página permite soltarla en otra página sin hojear, y un mensaje confirma adónde ha ido.',
      'Mis ventas: las ofertas de precio recibidas por tus cartas se muestran arriba, con Aceptar, Contraoferta y Rechazar sin abrir los mensajes.',
      'Wishlist: un precio objetivo opcional por carta. Se te avisa cuando un miembro pone esa carta en venta a ese precio o menos.',
      'Cartas en venta: cuando se acepta una oferta, la carta pasa a «Reservada» (banda naranja) y ya no recibe ofertas. El vendedor puede levantar la reserva desde la ficha de la carta.',
    ],
  },
  'Nouvelle police, onglets plus lisibles, bas de page en colonnes': {
    t: 'Nueva tipografía, pestañas más legibles, pie de página en columnas',
    p: [
      'Nueva tipografía para los títulos, los nombres y las cifras: letras más anchas y legibles, con acentos (É, À, Ç…) a altura completa. Los nombres de las cartas en la cuadrícula se leen mucho mejor.',
      'Pronos: los resultados, los balances y los nombres de equipos usan la misma tipografía que el resto del sitio, y «76ERS» ya no se corta.',
      'Galería: las pestañas (Colección, Carpetas, Objetivos, Insignias, Comentarios, Me gusta) son más grandes y la barra más fina.',
      'Pie de página en columnas (Redes sociales, Legal, Comunidad): encuéntranos en X y en Instagram.',
      'Conexión y registro: el fondo de cartas cubre ahora toda la pantalla.',
      'Personalización de tu galería: en la elección de color de equipo, las pastillas muestran ahora el logo del equipo en lugar de tres letras.',
      'Grail Wall: cada pieza maestra se expone ahora en un marco dorado labrado, con su placa dorada debajo (nombre y variante).',
    ],
  },
  'Une interface plus harmonieuse et plus pratique': {
    t: 'Una interfaz más armoniosa y práctica',
    p: [
      'Mensajes: separadores de día (Hoy, Ayer…), burbujas de una misma persona agrupadas, desliza un mensaje hacia la derecha para responderlo, desliza una conversación hacia la izquierda para ocultarla. Las tabletas y los teléfonos en horizontal muestran también la lista y la conversación lado a lado.',
      'Galería: una pulsación larga en una carta abre un menú rápido (ver, compartir, editar, eliminar), y el corazón «Me gusta» rebota.',
      'Búsqueda superior: los resultados se clasifican por Equipos, Jugadores y Miembros, con una miniatura delante de cada línea.',
      'Mis compras y Mis ventas: una nueva vista «Tabla» con orden por columna, encabezados que se quedan arriba y totales abajo.',
      'Añadir en lote: una insignia en cada miniatura (rueda, marca verde, signo de exclamación) y una barra de progreso durante el envío.',
      'Conexión y registro: un muro de cartas reales de fondo y una breve presentación del sitio junto al formulario.',
      'En todas partes: transiciones suaves entre páginas, fechas relativas escritas igual («hace 2 h», «ayer»), contorno de foco claro con el teclado, zonas táctiles de 44 px, campos, paneles y ventanas con el mismo estilo, pestaña activa subrayada en la barra inferior, teclado del teléfono que ya no tapa los campos.',
      'Galería personalizada: los fondos claros (pelotas de béisbol, tenis, golf, voleibol) siguen siendo legibles.',
    ],
  },
  'Page de classeur, offres de prix, galerie personnalisable': {
    t: 'Página de carpeta, ofertas de precio, galería personalizable',
    p: [
      'Añadir en lote: «📖 Página de carpeta». Fotografía una página de carpeta (anverso y luego reverso de la página girada): las cartas se detectan y recortan solas, y puedes reajustar las esquinas de cada una (enlace «esquinas»).',
      'Añadir en lote: las fotos de cartas sueltas se recortan ahora automáticamente (detección de esquinas), y un «🎞️ Modo ráfaga» mantiene la cámara abierta para encadenar anverso, reverso, anverso, reverso.',
      'Mensajes: el botón 💶 te deja proponer un precio por una carta en venta. El vendedor acepta, rechaza o responde con otro precio, y la oferta caduca a las 48 h.',
      'Galería: el botón 🎨 personaliza tu galería en un solo sitio: el fondo (29 a elegir: césped, hielo, tierra batida, pista, material de las pelotas de baloncesto, tenis, béisbol, golf…), el color y tus equipos favoritos. Tus visitantes ven tu fondo. Los mismos ajustes existen en Ajustes.',
      'Temas de temporada: durante el All-Star (febrero), los playoffs (de abril a junio) y Navidad, el color del sitio y una cinta en la parte superior de la pantalla cambian solos. Puedes desactivarlos en Ajustes, y tu color elegido sigue siendo prioritario.',
      'Wishlist: «Modo salón» y «Compartir mi wishlist» están ahora directamente en la pestaña Wishlist de tu galería.',
      'Lanzamientos: el botón Checklist abre nuestra propia setlist, y las checklists de los próximos lanzamientos se añaden automáticamente.',
      'Galería: al pellizcar para reducir la cuadrícula, los nombres y los textos de las cartas se adaptan al tamaño. Al tocar una carta, se agranda con suavidad.',
      'Un único juego de iconos de trazo fino en los menús, un balón de baloncesto que rebota cuando tiras para actualizar (app) y un fondo de inicio más vivo.',
    ],
  },
  'Ajout en lot, calendrier des sorties, mode salon et plus': {
    t: 'Añadir en lote, calendario de lanzamientos, modo salón y más',
    p: [
      'Añadir en lote: elige las fotos (anverso + reverso) de varias cartas de una vez, se identifican automáticamente. Las cartas no identificadas se completan luego con «Por completar» en tu galería.',
      'Calendario de lanzamientos de cartas de baloncesto, actualizado solo cada semana, con una agenda para añadir a tu teléfono. Los próximos lanzamientos también se muestran en la parte superior de las páginas Guías y Eventos.',
      'Modo salón: en tu wishlist, una vista en líneas grandes para marcar «encontrada», guardada en tu teléfono (funciona también sin red).',
      'Wishlist compartible por enlace (solo lectura), que puedes detener en cualquier momento.',
      'Mensajes: responder a un mensaje citándolo (pulsación larga en el mensaje y luego «Responder»).',
      'Añadir carta: tu borrador se guarda si sales de la página, el botón «Guardar» sigue visible abajo, y los pequeños «?» explican variante, numeración, grado…',
      'Color del sitio a elegir: en Ajustes (página «Ajustes», en la app como en el sitio) o en la rueda dentada en ordenador. El azul actual sigue siendo la opción por defecto.',
      'Mejor contraste automáticamente si tu dispositivo lo pide.',
      'Galería: barra de salto rápido (A–Z o años) cuando ordenas por jugador o por año, pellizco con dos dedos para cambiar el tamaño de la cuadrícula, y «Retomar donde lo dejaste».',
      'El botón Atrás te devuelve exactamente a donde estabas en la galería y el directorio.',
      '«⚖ Comparar» en la galería de un miembro: lo que tienes y él busca, lo que tiene y tú buscas, y vuestras cartas en común.',
      'Búsqueda por voz (micrófono) en la búsqueda de cartas.',
    ],
  },
  'Un site plus lisible et plus pratique': {
    t: 'Un sitio más legible y práctico',
    p: [
      'Menú de avatar arriba a la derecha (ordenador): «Mi perfil», «Novedades» y «Cerrar sesión». Un botón verde «¿Qué hay de nuevo?» en tu inicio, y esta pequeña ventana tras cada actualización.',
      'Paleta de comandos: Ctrl / ⌘ + K para ir a cualquier sitio o buscar una carta.',
      'Ventanas de confirmación con los colores del sitio para las eliminaciones, y botones «Eliminar» en rojo en Mis compras y Mis ventas.',
      'Textos más legibles (textos pequeños agrandados, grises más claros), títulos de página más nítidos, enlaces subrayados, campos más nítidos con un contorno azul al escribir, botones de icono más grandes al tacto, fondo algo más suave.',
      'Galería: «Compartir» y «Editar» aparecen al pasar el cursor por una carta (ordenador), nueva vista «Mosaico» donde cada carta conserva su forma, imágenes que se afinan al cargar.',
      'Mis compras: evolución de los gastos respecto al mes pasado.',
      'Directorio: interruptor «Cómodo / Compacto» para ver más filas.',
      'Búsqueda: tus cartas vistas recientemente, guardadas en tu dispositivo. Mensajes: búsqueda dentro de una conversación, con las palabras encontradas resaltadas.',
      'Conexión y registro: alerta «Mayúsculas activadas», corrección de erratas de correo (gmial.com…) y un mensaje de error más claro.',
      'El número de notificaciones sin leer se muestra en la pestaña del navegador. La rueda de ajustes ya no tiene marco alrededor.',
    ],
  },
  'Mes achats : corrections': {
    t: 'Mis compras: correcciones',
    p: [
      'El total «gastado este mes» corresponde ahora al seguimiento de gastos (un pedido cuenta una sola vez).',
      'Una compra en preparación puede marcarse como recibida.',
      'Galería: una imagen que falla al cargar se reintenta antes de mostrar «Imagen no disponible».',
    ],
  },
  'Mes achats & ventes': {
    t: 'Mis compras y ventas',
    p: [
      'Una sola página «Mis compras» con las pestañas Compras, Ventas y Seguimiento de gradación.',
      'Rentabilidad de tus ventas, seguimiento de tus envíos a gradación, precio recomendado al poner en venta.',
    ],
  },
  'Import de tes achats eBay et Vinted': {
    t: 'Importación de tus compras de eBay y Vinted',
    p: [
      'Importación automática de tus compras, subastas y seguimientos de eBay, con los precios convertidos a euros.',
      'Compras de Vinted por captura de pantalla o enlace, seguimiento de paquetes, presupuesto mensual y gráfico de gastos.',
    ],
  },
}
