# Duo Fit

Appli web de musculation et course (PWA iPhone), en français. Toute l'appli tient dans `index.html` (HTML, CSS, JS), sans compilation ni framework. Garder cette forme.

**Fusionner dans `main` met en ligne aussitôt** (GitHub Pages). Travailler sur une branche et ouvrir une pull request.

- **Correction d'une erreur** : la publier directement (fusionner soi-même), sans attendre un « vas-y », dès que les tests passent et que le vérificateur dit `PUBLIER`. Prévenir Arnold ensuite.
- **Nouvelle idée, maquette ou changement de fonction** : attendre son oui, puis construire et fusionner de la même façon.
- **Changement de base Supabase** : toujours son accord à part.

## Cadrer la demande avant de coder

Les demandes d'Arnold sont souvent dictées et courtes. Les reformuler soi-même en quatre lignes et les lui montrer, sans lui demander de les écrire :

- **Aujourd'hui :** ce qui se passe.
- **Voulu :** ce qui doit se passer.
- **Ne pas toucher :** ce qui doit rester pareil.
- **Vérifié par :** le test ou l'essai qui le prouve.

## Garde-fous

- Bug : écrire d'abord un test qui échoue à cause du bug, puis corriger.
- Même vérification ratée 3 fois : s'arrêter et dire où ça bloque.
- Ne jamais affaiblir ni supprimer un test pour qu'il passe. Signaler tout test existant modifié.
- Nouvel outil ou nouvelle dépendance : vérifier qu'il existe vraiment, qu'il est sûr et nécessaire avant de l'installer.
- Finir par : ce qui a changé, le résultat des tests, ce qui n'a pas pu être vérifié.

## Vérificateur : obligatoire avant chaque fusion

Lancer le sous-agent `verificateur` (`.claude/agents/verificateur.md`) après toute modification de `index.html`, `sw.js` ou `supabase/`. Demande permanente d'Arnold : pas besoin de la lui redemander.

- Lui donner la demande d'Arnold mot pour mot et la branche, sans lui dire que tout va bien. S'il n'est pas dans la liste des sous-agents, lancer un sous-agent général avec la consigne de lire ce fichier et de le suivre.
- `CORRIGER D'ABORD` : corriger, puis le relancer sur ce qui a changé.
- Fonction ajoutée, déplacée ou modifiée : mettre à jour `.claude/verificateur/fonctions.md` dans la même pull request.
- `node .claude/verificateur/parcours.mjs` ouvre tous les écrans au format iPhone pour les deux profils (moins d'une minute).

## Tester

- `npm install` une fois, puis `npm test` (quelques secondes). Lancé aussi sur chaque pull request.
- Les tests ouvrent le vrai `index.html` dans un navigateur simulé, à une date figée (`tests/app.mjs`). Ils ne voient ni la mise en page, ni la vidéo, ni les notifications : le dire, et vérifier à part ce qui touche à l'affichage iPhone.
- Nouvelle fonction ou bug corrigé : ajouter un test court. Ne pas adapter un test juste pour qu'il passe.

## Données : ne jamais perdre une séance

- Stockage : `localStorage["duofit:v1"]`, plus une ligne JSON par compte dans Supabase (`duofit_state`).
- Le format reste `v:1`. On ajoute des champs optionnels, on n'en renomme ni n'en retire aucun.
- Supprimer = `e.del=true` et `e.t=Date.now()`. Ne jamais retirer une entrée de `D.log`, sinon l'autre appareil la fait revenir.
- Toute modification d'une entrée ou du profil met `t` à jour : la fusion (`mergeStates`) garde le `t` le plus récent. Ensuite `persist(); rebuild(); renderAll();`.
- Une série : `[reps, charge, rpe, repos, vitesse]`. Pour les mouvements lestés (`isAdded()` : tractions, dips, muscle-up…), la charge est le lest, sans le poids du corps.
- Charges, rotation, forme et trophées sont recalculés depuis le journal (`rebuild`). Ne pas les stocker.

## Repères

- Deux types de profil, à vérifier tous les deux : `kind()` vaut `"arnold"` (programme avec rotation) ou `"custom"` (exercices choisis).
- Écrans : `render…()` ; panneaux : `sheet("sh-…")`. Passer tout texte saisi par `esc()` avant de le mettre dans du HTML.
- Dates : `isoDay()` et `dayStart()`, jamais `toISOString()` seul (décalage d'un jour la nuit).
- Le projet Supabase est **partagé avec Kioku** : ne jamais toucher aux tables `kioku_*`. Tout changement de base se note dans `supabase/schema.sql` et demande l'accord d'Arnold.

## À chaque version

- Changer `CACHE` dans `sw.js` (`duofit-vX.Y`) et ajouter quelques lignes dans `README.md`.
- Titre de la pull request : `vX.Y : résumé`.
