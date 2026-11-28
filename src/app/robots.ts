import { MetadataRoute } from 'next'

const AI_BOTS = ['GPTBot', 'CCBot', 'ClaudeBot', 'anthropic-ai', 'Google-Extended', 'Bytespider', 'Amazonbot', 'meta-externalagent', 'meta-webindexer', 'ShapBot', 'PetalBot', 'AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'DataForSeoBot', 'ImagesiftBot']

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Robots d'IA (collecte / entraînement) et d'analyse SEO refusés : ils parcourent le site à fond (fonctions Vercel et lectures Supabase pour rien).
      // Les assistants de recherche IA (ChatGPT-User, OAI-SearchBot, PerplexityBot, DuckAssistBot) restent autorisés : très peu de requêtes, et ils citent le site avec un lien.
      // Cette liste était dans public/robots.txt, mais c'est CE fichier qui est servi : elle n'a donc jamais été lue.
      { userAgent: AI_BOTS, disallow: '/' },
      {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/profil', '/messages', '/connexion', '/sinscrire', '/reset-password',
        // Pages admin -- auth verifiee uniquement cote client (composants
        // 'use client'), le HTML initial servi a un crawler est donc une
        // coquille vide indexable par defaut sans cette regle.
        '/admin', '/evenements/admin',
        // Comptes/reglages personnels, jamais utiles a indexer.
        '/mot-de-passe-oublie', '/parametres', '/moi', '/notifications',
        '/wishlist', '/scanner', '/qr-gen', '/auth/callback', '/confirm', '/galerie/*/plaque',
        // Pages d'édition du propriétaire (venaient de public/robots.txt)
        '/galerie/*/ajouter', '/galerie/*/editer/', '/galerie/*/expo',
      ],
      },
    ],
    // Racine + tranches de fiches carte (/cartes/sitemap/<id>.xml, 5000 cartes chacune, avec images).
    // Marge de tranches : les tranches vides ou au-dela du total renvoient un sitemap vide, sans erreur.
    sitemap: [
      'https://www.memorabilius.fr/sitemap.xml',
      ...Array.from({ length: 30 }, (_, i) => `https://www.memorabilius.fr/cartes/sitemap/${i}.xml`),
    ],
  }
}
