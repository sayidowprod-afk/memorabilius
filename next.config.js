/** @type {import('next').NextConfig} */
const nextConfig = {
  // (Les transitions de page n'ont plus besoin d'option : <ViewTransition> de React fonctionne sans configuration dans Next 16, voir PageTransition.tsx.)
  // @napi-rs/canvas embarque des binaires natifs .node par plateforme --
  // sans ça webpack essaie de les parser comme du JS et le build casse
  // ("Module parse failed: Unexpected character") sur /api/discord
  // (voir src/lib/discordCardGif.ts, generation du GIF /carte-gif).
  serverExternalPackages: ['web-push', '@napi-rs/canvas', 'gifenc', 'pdfjs-dist'],
  // pdfjs-dist (lecture des PDF TCDB) charge son worker et ses polices par chemins dynamiques : sans ca ils manquent sur Vercel
  outputFileTracingIncludes: { '/api/tcdb-import': ['./node_modules/pdfjs-dist/legacy/build/**', './node_modules/pdfjs-dist/cmaps/**', './node_modules/pdfjs-dist/standard_fonts/**'] },
  // Inline le SHA du commit deploye dans le bundle client (voir NativeInit.tsx +
  // /api/app-version) : sert a detecter qu'un nouveau deploy a eu lieu pendant
  // que l'app native etait en arriere-plan, pour forcer un vrai reload plutot
  // qu'un router.refresh() qui ne rattrape pas un bundle JS perime.
  env: { NEXT_PUBLIC_APP_VERSION: process.env.VERCEL_GIT_COMMIT_SHA || 'dev' },
  // Permet à l'app Capacitor (chargée depuis l'IP réseau) de se connecter au HMR en dev.
  // Sans ça Next.js bloque le websocket _next/webpack-hmr et le JS crashe côté client.
  allowedDevOrigins: ['192.168.1.189'],
  images: {
  // Deja la valeur par defaut de Next (AVIF puis WebP selon support navigateur),
  // mais verrouille explicitement plutot que de compter sur un defaut implicite.
  formats: ['image/avif', 'image/webp'],
  remotePatterns: [
    { protocol: 'https', hostname: '*.supabase.co' },
    { protocol: 'https', hostname: 'a.espncdn.com' },
    { protocol: 'https', hostname: '*.googleusercontent.com' },
    { protocol: 'https', hostname: 'placehold.co' },
  ],
  // Les photos de cartes ne changent quasiment jamais une fois uploadees :
  // 1 jour de cache forcait Vercel a retransformer (et re-facturer) la meme
  // image chaque jour pour rien. 1 an -> les transformations ne sont payees
  // qu'une fois par image/taille, plus jamais reevaluees a moins d'un nouvel
  // upload (nouvelle URL). C'est le plus gros poste de cout du plan (Image
  // Optimization Transformation + Cache Writes, ~10e/mois).
  minimumCacheTTL: 31536000,
  // Le seul next/image optimisé du site est la vignette de galerie
  // (GalerieClient.tsx, sizes="150px, 220px") — les deviceSizes par défaut de
  // Next commencent à 640px, donc chaque vignette de 150-220px affichée était
  // générée à 640px minimum (3-4x plus de pixels que nécessaire), gonflant à
  // la fois le coût de transformation Vercel et la bande passante pour rien.
  // Paliers resserrés autour du besoin réel (1x/2x/3x des deux tailles),
  // avec 1080/1920 en réserve pour un futur usage plus grand.
  deviceSizes: [150, 220, 300, 440, 660, 1080, 1920],
},
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options',       value: 'nosniff' },
          { key: 'X-Frame-Options',               value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy',               value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy',            value: 'camera=(self), microphone=(), geolocation=()' },
          // preload : eligible a la liste de prechargement HSTS des navigateurs
          // (soumission manuelle sur hstspreload.org apres deploiement, l'entete
          // seul ne suffit pas a y etre inscrit).
          { key: 'Strict-Transport-Security',     value: 'max-age=31536000; includeSubDomains; preload' },
          // wasm-unsafe-eval + cdn.jsdelivr.net : onnxruntime-web (scanner de coins,
          // cornerDetectorYolo.ts) charge son WASM depuis ce CDN. unsafe-inline reste
          // necessaire (theme flash-guard inline script en layout.tsx, styles CSS-in-JS
          // via <style>{`...`}</style> utilises partout). img/media/connect en https:
          // large car les utilisateurs connectent des Google Sheets (ou tout autre
          // export CSV publie) et des photos de cartes hebergees sur des domaines
          // tiers totalement variables et non enumerable a l'avance (connect-src trop
          // strict a deja casse le chargement CSV -> galeries vides en prod une fois).
          { key: 'Content-Security-Policy', value: [
            "default-src 'self'",
            // blob: onnxruntime-web (détecteur de coins) charge son module multi-thread depuis le CDN via une URL blob: sur les pages isolées
            // (/galerie/:userId/ajouter et /editer/:id) ; sans lui le détecteur ne démarre pas. Autorisé à la demande du propriétaire (9 nov. 2026).
            // Risque faible : 'unsafe-inline' est déjà autorisé, donc blob: n'ouvre pas de nouvelle porte.
            "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://challenges.cloudflare.com blob:",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob: https:",
            "font-src 'self' data: https://fonts.gstatic.com",
            // blob: -- necessaire pour fetch(videoUrl) lors du telechargement d'un
            // export video (CardVideoExport.tsx) : sans lui, la CSP bloque le fetch
            // sur l'URL blob: generee localement, et le telechargement echoue en
            // silence (regression du 28 aout, quand cette CSP a ete ajoutee -- la
            // fonctionnalite marchait sans probleme avant).
            "connect-src 'self' https: blob: wss://*.supabase.co",
            "media-src 'self' blob: https:",
            "worker-src 'self' blob: https://cdn.jsdelivr.net",
            "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://challenges.cloudflare.com https://*.boxtal.com",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'self'",
            "manifest-src 'self'",
          ].join('; ') },
        ],
      },
      {
        // Isolation cross-origin (nécessaire à SharedArrayBuffer → WASM multi-thread
        // pour onnxruntime-web, voir src/lib/cornerDetectorYolo.ts) UNIQUEMENT sur la
        // page de scan de carte — 'credentialless' plutôt que 'require-corp' pour ne
        // pas exiger un header CORP sur chaque image externe chargée ailleurs sur le
        // site (cartes CSV hébergées sur des domaines tiers variés) : seules les
        // requêtes AVEC identifiants seraient bloquées si elles manquent de CORS,
        // ce qui n'est pas le cas des <img> classiques.
        source: '/galerie/:userId/ajouter',
        headers: [
          { key: 'Cross-Origin-Opener-Policy',   value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      {
        // CardScanner (donc detectCornersYOLO) est aussi utilisé pour re-scanner les
        // coins depuis la page de modification d'une carte.
        source: '/galerie/:userId/editer/:id',
        headers: [
          { key: 'Cross-Origin-Opener-Policy',   value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      {
        // Modele de detection de coins (~3.5 Mo, cornerDetectorYolo.ts) sans le
        // moindre header de cache jusqu'ici : re-telecharge a chaque lancement de
        // l'app native (le cache memoire de getSession() n'aide qu'AU SEIN d'une
        // meme session). Pas d'immutable/1 an ici : le fichier est ecrase EN PLACE
        // a chaque nouveau modele deploye (meme nom corners.onnx, pas de hash dans
        // l'URL) -- un cache trop long bloquerait la diffusion d'une mise a jour
        // pendant des mois. max-age 1 jour + stale-while-revalidate 1 semaine :
        // instantane sur les relances repetees du meme jour (le vrai gain vise),
        // sans jamais rester perime plus d'un jour ou deux en usage normal.
        source: '/models/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
    ]
  },
}

const { withSentryConfig } = require('@sentry/nextjs/config')

// withSentryConfig reste un no-op cote runtime si NEXT_PUBLIC_SENTRY_DSN
// n'est pas defini (voir instrumentation.ts/instrumentation-client.ts) --
// seul le build (source maps, upload d'artefacts) a besoin des identifiants
// d'org/projet Sentry ci-dessous, absents tant que SENTRY_AUTH_TOKEN ne l'est
// pas non plus (silentlyFailOnMissingAuthToken evite un echec de build).
module.exports = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: true,
  silentlyFailOnMissingAuthToken: true,
  webpack: { treeshake: { removeDebugLogging: true }, automaticVercelMonitors: false },
})
