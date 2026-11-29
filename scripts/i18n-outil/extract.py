import re, sys, io, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

ACC = "àâéèêëîïôùûçœÀÉÈÊ"
STOP = r"\b(le|la|les|des|une|un|du|de|et|ou|pour|avec|sur|dans|ton|ta|tes|mon|ma|mes|ajouter|voir|carte|cartes|aucun|aucune|choisir|supprimer|annuler|enregistrer|chargement|tous|toutes|plus|moins|pas|erreur|trop|cette|ce|ces|est|sont|vous|tu|ne|depuis|vers|sans|nom|prix|jeu|jeux|joueur|année|total|nouveau|nouvelle|ouvrir|fermer|retour|suivant|oui|non|pièce|pièces|manque|manquant|manquantes|reste|restantes|envoi|envoyer|offre|offres|suivi|colis|commande|commandes|vendu|vendus|vente|ventes|achat|achats|vendeur|acheteur|annonce|annonces|enchere|encheres|retirer|refuser|accepter|livraison|expedition|gratuit|mois|semaine|jour|jours|heure|heures|hier|demain|titre|statut|montant|solde|gain|perte|depenses|depense|budget|somme|moyenne|port|frais|proposer|repondre|copier|coller|chercher|rechercher|trier|filtrer|afficher|masquer|charger|sauvegarder|telecharger|importer|exporter|partager|imprimer|actualiser|reessayer|continuer|valider|confirmer|modifier|editer|creer|deconnecter|connecter|merci|bonjour|aucun|bientot|ici|plus|encore|deja|aussi|tres|mon|ton|son|nos|vos|leur|leurs|votre|notre|quand|comment|pourquoi|combien|oui|nouveau|nouvelle|annule|termine|ouvert|ferme|actif|inactif|payee|paye|recu|recus|attente|prepare|prete|pret|expedie|livre|livree)\b"
FRW = re.compile("[" + ACC + "]|" + STOP, re.I)
SINGLE = {'annuler','supprimer','chargement','retour','suivant','précédent','oui','non','erreur','ajouter','voir','fermer','enregistrer','nom','prix','total','année','équipe','joueur','carte','cartes','aucun','aucune','tous','toutes','nouveau','nouvelle','ouvrir','envoyer','modifier','valider','confirmer','télécharger','partager','copier','rechercher','recherche','trier','filtrer','filtres','réinitialiser','continuer','terminer','commencer','accueil','profil','paramètres','tout','envoi','envoyé','envoyée','offre','offres','suivi','colis','commande','commandes','vendu','vendue','vente','ventes','achat','achats','vendeur','acheteur','annonce','annonces','enchère','enchères','retirer','refuser','accepter','livraison','expédition','gratuit','mois','semaine','jour','jours','heure','heures','hier','demain','titre','statut','montant','solde','gain','perte','dépenses','dépense','budget','somme','moyenne','port','frais','proposer','répondre','coller','chercher','afficher','masquer','charger','sauvegarder','importer','exporter','imprimer','actualiser','réessayer','déconnecter','connecter','merci','bonjour','bientôt','ici','plus','encore','déjà','aussi','payé','payée','reçu','reçue','attente','préparation','prêt','prête','expédié','expédiée','livré','livrée','terminé','terminée','ouvert','fermé','actif','inactif','annulée','annulé','refusée','acceptée','retirée','expirée','résumé','détails','détail','réglages','réglage'}


def isfr(s):
    s = s.strip()
    if len(s) < 2 or not re.search("[A-Za-z" + ACC + "]{2}", s):
        return False
    if re.match(r"^[\w\-\./:#@%&=?]+$", s) and ' ' not in s and not re.search("[" + ACC + "]", s):
        return s.lower() in SINGLE
    if re.search(r"(https?://|className|\.(png|jpg|webp|svg|json|js|ts)\b|=>)", s) and not re.search("[" + ACC + "]", s):
        return False
    return bool(FRW.search(s))


def scan(path):
    src = open(path, encoding='utf8').read()
    out = []
    for m in re.finditer(r"(?<=[\w\"'}\)/\]])>([^<>{}]*(?:\{[A-Za-z_][\w\.\?\[\]]*\}[^<>{}]*)*)<", src):
        t = m.group(1)
        core = re.sub(r"\s+", " ", t).strip()
        if core and isfr(re.sub(r"\{[^}]*\}", "X", core)) and not core.startswith('//'):
            out.append(('jsx', m.start(1), m.end(1), core))
    for m in re.finditer(r"\b(placeholder|title|aria-label|alt|label|aria-description|description|text)=\"([^\"]+)\"", src):
        if isfr(m.group(2)):
            out.append(('attr:' + m.group(1), m.start(2) - 1, m.end(2) + 1, m.group(2)))
    for m in re.finditer(r"(?<![\w\$\.])(['\"])((?:(?!\1)[^\\\n]|\\.){3,}?)\1", src):
        s = m.group(2)
        ls = src.rfind('\n', 0, m.start()) + 1
        line = src[ls:src.find('\n', m.start())]
        if line.lstrip().startswith(('//', '*', 'import ', '/*')):
            continue
        before = src[max(0, m.start() - 16):m.start()]
        if re.search(r"(className|from|import|href|src|key|type|rel|target|id|htmlFor|role|name|value|method|style|case|in|===|!==|==)\s*=?\s*$", before):
            continue
        after = src[m.end():m.end() + 2]
        if after.startswith(':') and not after.startswith('::'):
            if not re.search("[" + ACC + "]", s) or ' ' not in s:
                continue
        if isfr(s) and (' ' in s or re.search("[" + ACC + "]", s) or s.lower() in SINGLE):
            out.append(('str', m.start(), m.end(), s))
    for m in re.finditer(r"`((?:[^`\\]|\\.)*)`", src):
        s = m.group(1)
        ls = src.rfind('\n', 0, m.start()) + 1
        line = src[ls:src.find('\n', m.start())]
        if line.lstrip().startswith(('//', '*')):
            continue
        if isfr(re.sub(r"\$\{[^}]*\}", "X", s)) and ' ' in s:
            out.append(('tpl', m.start(), m.end(), s))
    out.sort(key=lambda x: x[1])
    return src, out


if __name__ == '__main__':
    p = sys.argv[1]
    src, out = scan(p)
    for i, (k, a, b, t) in enumerate(out):
        ln = src.count('\n', 0, a) + 1
        print("%d\t%d\t%s\t%r" % (i, ln, k, t[:150]))
    print('TOTAL', len(out))
