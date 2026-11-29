# Outil de traduction (Python)

Aide à passer un composant du français en dur à `makeUseT` (`src/lib/i18nFeature.ts`) :

- `python tool.py list <fichier relatif à src/>` : liste numérotée des textes français trouvés
- `python tool.py apply <fichier> <spec.json>` : remplace par `T('clé')` et crée le dictionnaire (fr, en, de, es, it)
- `python tool.py rest <fichier> [strict]` : lignes qui contiennent encore du français
- `python restant.py` : classement des fichiers qui restent à traduire

Les chemins `C:/Users/killi/AppData/Local/Temp/i18n/` écrits dans les scripts sont à adapter à ce dossier.
Toujours vérifier ensuite avec `npx tsc --noEmit -p .`. Les chaînes qui servent de logique (clés d'onglet, valeurs de statut…) ne doivent PAS être traduites : les passer dans `skip`.
