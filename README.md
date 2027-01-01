# Duo Fit

Mon app d'entraînement **streetlifting + powerlifting**, installable sur l'iPhone comme une vraie app.

**Ouvrir l'app :** https://arnold138.github.io/duo-fit/
**Sur iPhone :** ouvrir le lien dans Safari → Partager → **Sur l'écran d'accueil**.

## Nouveautés de la version 1.5 — progression animée et Duo réel

- **Journal** : la date seule en titre ; la barre se charge d'un disque par tranche de 500 kg, l'anneau se remplit par rapport à ta séance moyenne et le total défile.
- **Lignes vivantes** : mini-courbe de 1RM, écart avec ton meilleur ; en dépliant, la piste Débutant → Mondial avec le palier suivant.
- **Record en direct** : la ligne s'allume, étiquette RECORD et 1RM qui défile.
- **Bulle « i »** : ton niveau en salle (Strength Level), en compétition (percentiles OpenPowerlifting par catégorie IPF) et face aux records (IPF, streetlifting, 5 km). Course comprise.
- **Progression d'un exercice** : courbe sur 1 mois / 3 mois / 1 an, palier suivant en pointillés, tonnage par séance.
- **Résumé** : anneau construit exercice par exercice, aujourd'hui contre la dernière fois, semaine.
- **Profil** : âge et taille (l'âge ajuste le niveau après 40 ans, coefficients McCulloch).
- **Duo** : on relie deux comptes avec un code à 6 caractères, puis chacun voit la semaine, les niveaux et le fil de séances de l'autre.

## Nouveautés de la version 1.4 — l'haltère et un Journal épuré

- **Jour vide : juste une haltère au milieu**, avec « Touche » dessous. On touche, la barre se charge (anneau + disques), puis le choix de l'exercice s'ouvre tout seul avec la recherche.
- **Jour rempli** : la barre chargée, le total soulevé en grand, une ligne de résumé, puis **une liste groupée** (nom, séries, 1RM estimé). On touche une ligne pour voir le détail et **Modifier**. « Ajouter un exercice » en bas de la liste.
- La carte « Cette semaine » quitte le Journal (les points sous les dates gardent l'info).
- **Barre d'onglets corrigée** : la page couvre tout l'écran de l'iPhone et la barre se pose juste au-dessus du trait d'accueil.

## Nouveautés de la version 1.3 — Journal façon Apple Santé

- **Barre de dates en haut** : on la fait glisser (ou on glisse sur la page) pour voir n'importe quel jour. Point vert = muscu, point bleu = course.
- **Barre de recherche « Qu'as-tu fait aujourd'hui ? »** : on tape « tract », « bench », « course »… Les exercices récents arrivent en premier, et on peut créer un exercice qui manque.
- **Saisie rapide** : poids, séries, reps, pré-remplis avec la dernière fois. **RPE et temps de repos facultatifs**, ajoutés ou retirés d'un geste (le choix est retenu).
- **Résumé de séance** : tonnage, séries, reps, **1RM estimé** par exercice, niveau, badge **Record**, et le poids visé pour le niveau suivant.
- Carte **Cette semaine** : nombre de séances comparé à la semaine d'avant, kg soulevés, séries, km.
- La séance proposée par le coach passe dans l'onglet **Programme** (à la place du bouton +). Les séries validées s'ajoutent au Journal.
- Mêmes données et même synchro qu'avant : les saisies du Journal sont des entrées `free` du journal existant.

## Nouveautés de la version 1.2 — coach intelligent, récap du jour, stats de progression

- **La séance du jour s'efface dès que tu as fait quelque chose aujourd'hui** (séance proposée, séance libre ou course) et laisse place au **récap**. La séance proposée revient le lendemain. Un bouton permet de la réafficher.
- **Récap du jour :** gros chiffre (e1RM du jour), **comparaison avec la dernière fois** (▲ ▼), badge **Record**, et **une barre par série** dont la couleur suit le RPE. En dessous : la **prochaine séance** et pourquoi cette charge.
- **Coach :** une note de **forme sur 100**. Elle combine ton ressenti (avant et après séance), la **charge des 7 derniers jours comparée à ta moyenne sur 28 jours** (zone sûre 0,8 à 1,3), tes **top sets plus durs ou plus faciles que prévu**, et une **baisse de performance** (2 séances sous l'attendu).
  - En forme / normal : séance prévue.
  - Un peu entamé : **RPE −0,5 et une série de moins**.
  - Récupération : **séance allégée automatique** (RPE 6,5, peu de séries).
- **Douleurs par zone** (dos, épaules, coudes, poignets, genoux, hanches) : 1-3 → −10 % ; 4-6 → **−40 % et tempo lent** ; 7-10 → **exercice en pause**. On remonte d'un cran à chaque séance sans douleur et chaque semaine. À signaler avant la séance ou dans le ressenti.
- **« Pourquoi cette séance ? »** liste toutes les raisons des ajustements.
- **Stats :** courbe de force par mouvement (base, séances, objectif du cycle en pointillé), forme et fatigue, records (e1RM, plus lourd, tonnage), régularité sur 12 semaines, volume hebdo **par mouvement**.
- Corrections : étiquette « Échauffement » qui débordait, carte Course vide dans Profil, dips/tractions comptés aussi pour les bras (à moitié), nombres coupés dans les notifications.

**Sécurité :** format `duofit:v1` inchangé. Nouveaux champs optionnels (`pain` sur une séance, entrée `kind: "pain"`). Le coach recalcule tout à partir du journal.

## Nouveautés de la version 1.1 — deux profils, corbeille, course

- **« Qui s'entraîne ? » au premier lancement :** **Arnold** (profil déjà chargé avec tout l'historique) ou **Nouveau profil**.
- **Nouveau profil :** prénom, poids, **exercices choisis** (tractions, squat, RDL… ou un exercice ajouté à la main), **une série récente par exercice** pour calculer les charges, **minimum et maximum d'exercices par séance**, et la course.
- **Séance du jour du profil perso :** les exercices les moins travaillés passent en premier ; le nombre du jour se règle entre le minimum et le maximum. Chaque exercice suit un cycle de 4 séances (RPE **7 → 7,5 → 8 → 6,5**).
- **Corbeille :** sur chaque série de la séance (elle ne compte pas), sur un exercice entier, sur un exercice de la séance du jour, et sur une séance du journal (avec confirmation).
- **Course :** km et allure de la semaine dans le Journal, 8 semaines de km dans Stats, dernières sorties.
- **Chacun son compte :** connexion ou **création de compte** dans l'app.
- **Course en saisie rapide :** bouton **+** → Course → km et durée ; l'allure et le niveau (VDOT) sont calculés. Strava n'est pas branché (son API est devenue payante en 2026) et Apple Santé n'est pas lisible depuis une app web.

**Sécurité :** format `duofit:v1` inchangé, seulement des champs ajoutés. Une séance supprimée est **marquée** supprimée (pas effacée), pour qu'un autre appareil ne la fasse pas revenir.

## Nouveautés de la version 1.0 — première version

- **Séance du jour :** un seul mouvement par séance, en rotation **dips → tractions → squat → bench**. Tu peux choisir un autre mouvement le jour même sans casser la rotation.
- **Charges calculées depuis mon historique** (coaching SBD4EVER 2023-2025 + streetlifting début 2026) : dips **+106**, tractions **+48**, squat **241**, bench **136** d'e1RM au départ.
- **Chaque séance saisie recale tout :** charges, reps, RPE et ressenti. L'e1RM = moyenne des 3 dernières séances. Plus dur que prévu ou « fatigué » → −5 % la fois d'après ; « douleur » au squat → reprise légère.
- **Cycles de 4 séances par mouvement :** RPE **7 → 7,5 → 8 → 6,5 (allégée)**. Pas de date, pas de compte à rebours, RPE 8 maximum.
- **Synchro iPhone + PC** avec **le même compte que Kioku** (Profil → Synchronisation).
- **Sauvegarde :** Profil → Sauvegarde → Exporter / Importer.
- **Duo :** le mode à deux arrive plus tard.

**Sécurité :** format `duofit:v1` ; la synchro réunit les séances des deux appareils, elle n'en supprime jamais.

## Comment c'est construit

- Un seul fichier `index.html` (aucune compilation), `manifest.webmanifest` + `sw.js` pour l'installation et le hors-ligne.
- Données : `localStorage` (`duofit:v1`) + table Supabase `duofit_state` dans le projet Kioku (une ligne JSON par compte, protégée par RLS). Schéma : `supabase/schema.sql`.
- Toute la progression (rotation, cycles, e1RM) est **recalculée à partir du journal**, donc deux appareils ne peuvent pas se contredire.
- Déploiement : GitHub Pages, branche `main`, dossier racine.

## v1.10 — calendrier du mois

- Toucher le jour entouré dans la barre des jours ouvre le **calendrier par mois** (comme Calendrier sur iPhone), du premier mois noté jusqu'au mois prochain.
- Jours de muscu marqués d'une **haltère** (ou d'un point, ou rien), course en point bleu, séances du binôme en anneau bleu (interrupteur), totaux du mois. Toucher un jour l'ouvre dans le Journal.

## v1.9 — notifications, fil commun, trophées rangés

- **Notifications iPhone** (iOS 16.4+, app ajoutée à l'écran d'accueil, compte connecté) : Profil → Notifications.
  Rappel du soir si rien n'est noté (heure réglable, 20 h 30 par défaut), séance du binôme, bravo et trophées du binôme, dimanche 18 h « plus qu'une séance ».
  Serveur : fonction Supabase `duofit-push` (web push VAPID, clés générées et gardées côté serveur) + tâche pg_cron toutes les 10 min.
- **Fil commun** : les nouveaux trophées de chacun apparaissent dans le fil ; bouton **Bravo** sur les séances et trophées du binôme.
- **Trophées** : rangés derrière l'icône trophée en haut de l'onglet Duo ; la page Duo garde seulement la carte « Cette semaine ».
- Peaufinage : totaux de la semaine en deux colonnes, grille des trophées alignée, interrupteurs iOS.

## v1.8 — bilan du jour, variantes, trophées

- **Bulle « i » du jour** (en haut du Journal) : prise de muscle, de force et cardio estimées sur un mois au rythme des 7 derniers jours, avec l'apport de la séance du jour. « Détails avancés » : séries par muscle, force par mouvement, variantes du jour, temps estimés en course (VDOT, Riegel, Tanda), forme sur 4 semaines.
  Méthodes : séries par muscle directe/indirecte et rendement décroissant (Pelland et al. 2024–2026), proximité de l'échec (Robinson et al. 2024), rythmes Aragon/Helms ajustés à l'âge (McCulloch), à l'ancienneté et au passé sportif.
- **~50 variantes** dans la recherche (DC prise serrée, Larsen, pauses, tempos, pin, front squat, deficit, block, trap bar, chin-up…) : 1RM propre + équivalent du mouvement de compétition (coefficients de coachs PRS, produit pour les combinaisons).
- **Profil** : objectif de séances par semaine (2–6), années de muscu, ancien sportif.
- **Trophées** (onglet Duo) : semaine faite ✓, série en semaines avec jokers, semaine Duo, jalons relatifs au poids de corps (Strength Level), disques, tonnage, km, premières distances, chrono 5 km, records, découvertes, secrets ; niveau à points ; toast à chaque déblocage.
- **Course** : plus d'option fréquence cardiaque (pas besoin de montre).

## v1.7 — course complète, niveau en direct, fil Duo

- **Saisie course** : distance, durée et **allure modifiable** (± 5 s, ou saisie directe : la durée se recalcule). Effort ressenti 1–10 en couleur (facile → maximal), type de sortie, terrain + dénivelé, cardio (FC moy./max), note.
- **Niveau en direct pendant la saisie** (muscu et course) : piste de niveau + comparaison En salle / Compétition / Record ; chaque case ouvre la bulle « i » sur le bon onglet, puis on revient à la saisie.
- **Duo** : fil commun (tes séances + celles de ton binôme) ; sans binôme, « Ton fil » s'affiche quand même.
- **Plus de zoom** : double-tap et pincement désactivés, champs en 16 px.

## v1.6 — correctifs iPhone

- **Barre d'onglets** : l'app suit la vraie hauteur de la fenêtre (plus de hauteur forcée qui coupait la barre). Contournement du bug iOS en mode app où la fenêtre reste raccourcie après la fermeture du clavier : l'app force iOS à remesurer.
- **En-tête du Journal** : « Aujourd'hui » le jour même, sinon la date (taille ajustée pour tenir sur une ligne). Toucher la date ramène à aujourd'hui. Plus de puce qui déborde.
- **Photo de profil** (Profil → Photo) : recadrée en carré 192 px et compressée (≈ 20–40 Ko), 15 Mo max à l'import. Visible dans la bulle et par le binôme (onglet Duo).
- **Jour de course** : tracé de parcours animé dans l'anneau, distance + durée ; l'anneau se remplit par rapport à ta sortie moyenne.


## v1.11 — Carte du corps et récap du mois
- **Stats → Carte du corps** : silhouette face/dos (homme ou femme selon le profil) qui s'allume selon les séries efficaces par muscle, sur 7 jours ou en moyenne par semaine sur 30 jours. Bascule Moi / binôme (en bleu). Les muscles défilent dans une seule barre et la bulle suit le muscle affiché ; toucher un muscle le sélectionne. En dessous : estimations muscle / force / cardio sur un mois.
- Silhouette : `react-native-body-highlighter` (MIT, © Hicham ELABBASSI), coordonnées arrondies.
- **Récap du mois** (bouton « Ton mois » dans Stats, ou « Récap » sur chaque mois du calendrier) : tonnage, séances, séries, course, calendrier à points, progression du 1RM estimé, records, meilleure allure, semaines Duo. Le mois en cours est comparé au mois précédent au même jour.

## v1.13 — Coach v2
- Séance du jour selon la forme (5 niveaux) et la douleur par zone, même interface Programme pour tous les profils.

## v1.14 — Vitesse par vidéo
- **Bouton « + » à côté du « i »** dans un exercice du Journal : choix de la série, vidéo, point d'ancrage libre (mains, épaules, poids : seul ce carré est suivi), échelle (disque de 45 cm ou longueur connue), puis suivi image par image avec vitesse, hauteur et décalage en cm.
- Donne par répétition : vitesse moyenne et pic, course, montée, descente, pause, trajectoire ; pour la série : perte de vitesse. RPE estimé après 5 séries filmées avec un RPE noté (droite personnelle).
- Tractions et dips : échelle par longueur connue (taille du profil par défaut).
- **Point perdu** : l'analyse se met en pause, on replace le carré, elle reprend. Zoom à deux doigts pour poser le point.
- **Résumé** en 3 lignes : vitesse et perte, régularité et trajectoire, comparaison à charge égale.
- **Onglet Vélocité** (avec « + ») : par exercice, vitesse par charge, blocage habituel (dès 5 reps), RPE personnel (dès 5 séries notées).
- **La vidéo n'est ni envoyée ni enregistrée** : lecture locale (blob), libérée à la fermeture. Seuls les chiffres vont dans la série, en 5e position : `[reps, charge, rpe, repos, {t:2,fps,q,cal,cm,r:[…]}]`, environ 80 octets par rep (`VBT.pack` / `VBT.unpack`).

## v1.15 — Verdict en phrases simples
- Après chaque vidéo, un titre et deux ou trois phrases : exécution, point à corriger (amplitude, trajectoire ou blocage), force du jour (`vbSay`).
- Une mesure douteuse (échelle impossible, mauvais nombre de reps, ralenti, point caché) donne « Mesure à refaire » et l'action à faire, jamais un avis sur la technique.
- Pose des points présentée en deux étapes.
- Max du jour estimé (fourchette) à partir de la vitesse (bench et squat) et du RPE noté : `vbMax`.
- « + » : on choisit l'exercice et la charge, plus de série à désigner. À la fin, « Ajouter à la journée » crée la série (ou complète la même série déjà notée, sans doublon). RPE et date facultatifs.
- Puissance moyenne, max du jour, % du max, montée, décalage. Formules vitesse → % du max : bench, squat, soulevé de terre, tractions ; formule personnelle dès 5 séries filmées avec RPE pour tous les mouvements (dips, muscle-up).
- « Corriger les points bleus » recalcule sans refaire le suivi. Nouvel exercice : muscle-up lesté.

## v1.16 — Tableau RPE corrigé, fatigue et types de séance
- **Tableau RPE** : une répétition compte maintenant pour un RPE entier (3 rép. @7 = 83,7 %, et non 86,3 %). Vérifié case par case de 1 à 12 rép. et de RPE 10 à 6. Les 1RM estimés sont recalculés à l'affichage, les séances enregistrées ne changent pas.
- **Back-offs** : charge lue dans le tableau (RPE du top set − 0,5) au lieu d'un −10 % fixe.
- **Fatigue** : « Fatigué » baisse la charge (≈ −6 à −7 %) en plus du RPE, « Épuisé » ≈ −11 %. Toujours au moins un palier de moins. Marche aussi en touchant le ressenti pendant la séance, pour les séries pas encore faites.
- **Types de séance** : force, hypertrophie, mixte. Le type suit la dernière séance faite sur le mouvement (Journal ou Programme) et n'est jamais le même deux séances de suite ; on peut le changer. Durée estimée affichée, 45 min au plus.
- Champ optionnel ajouté : `style` sur une séance du Programme.
- **Suivi réel, pour tous les profils** : le 1RM du Programme est la moyenne des 3 dernières séances notées (Journal ou Programme) ; la base du profil ne sert qu'avant la première séance. Les variantes proches comptent avec leur coefficient. Une série sans RPE ne fait jamais baisser le 1RM (`calib`). La rotation propose le mouvement fait il y a le plus longtemps.
- **Vidéo enregistrée automatiquement** dès la fin de l'analyse (`vbPut`). Charge, RPE, jour et échelle corrigés ensuite mettent à jour la même série. « Ne pas garder » l'enlève. Une mesure douteuse est gardée mais marquée « à vérifier » et exclue des comparaisons.
- Champs optionnels ajoutés dans s[4] : `id`, `o`, `p`, `k`.

## v1.17 — Barre d'onglets tout en bas, masquée automatiquement
- **Bug iOS 26 (WebKit 301108)** : ouverte depuis l'écran d'accueil, l'app recevait une fenêtre trop courte de la hauteur de la barre de l'heure. La page (`html`) demande maintenant toute la hauteur de l'écran, ce qui fait grandir la fenêtre. Secours `html.short` si iOS ne suit pas.
- **Barre** : plus basse (juste au-dessus du trait d'accueil), plus fine, onglet actif sur fond vert léger. Elle disparaît dès que la page bouge, revient à l'arrêt, et se range après 4 s sans contact ; toucher l'écran la rappelle (`BAR`).

## v1.18 — La barre d'onglets revient toujours dans Duo
- **Bug** : quand Duo se rechargeait pendant que le doigt était posé sur l'écran, la carte touchée était remplacée et l'app ne recevait jamais la fin du toucher. La barre restait cachée jusqu'au toucher suivant. L'app écoute maintenant la fin du toucher aussi sur l'élément touché. Le masquage automatique ne change pas.

## v1.19 — Onglet Duo allégé
- **Anneaux** : une fois les comptes reliés, deux anneaux entrelacés montrent les séances de la semaine de chacun sur son propre objectif, et s'illuminent quand la semaine Duo est réussie. Dessous, la dernière séance du binôme.
- **Une carte par jour** : muscu, course et trophées d'une même journée sont réunis, avec quatre félicitations à toucher (Bravo, En feu, Costaud, Machine). Avant : une carte par trophée, chacune avec son « Bravo ».
- **Conversation** (`sh-conv`) : séances, félicitations et messages écrits dans l'ordre. Les messages sont dans `profile.talk` (`[{id,t,x}]`, supprimé = `del` et `u`), les félicitations dans `profile.kudos` et `profile.kd` ; `mergeStates` réunit les messages des deux appareils. Point bleu sur l'onglet quand il y a du nouveau.
- **La semaine en tresse** (`sh-fil`) : deux brins qui se croisent les jours où vous vous entraînez tous les deux. Toucher un jour ouvre tout le détail.
- **Rangé, pas supprimé** : totaux, série, jokers et niveaux sont dans la fiche de chacun (toucher son nom) ; synchro et déliaison dans « ⋯ ».
- **Une seule notification par séance** : `duofit-push` l'envoie 30 min après la dernière série notée, avec les trophées. L'app n'envoie plus rien elle-même au début d'une séance ni à chaque trophée. Colonne ajoutée : `duofit_push.last_partner`.
- Sans binôme relié, l'écran ne change pas, sauf les trophées, qui rejoignent la carte du jour.

## v1.20 — Vélocité : le compteur
- **Un seul exercice à l'écran**, celui de la dernière série filmée : compteur de vitesse, une touche par répétition, une phrase, trois chiffres. Toucher le nom de l'exercice pour en changer.
- **Repères RPE 7, 8 et 9 sur le cadran** (`veMarks`) : réglés sur ses séries filmées dès 5 séries notées, sinon formule générale du mouvement. Sans formule (dips par exemple), cadran neutre.
- **« Tous les chiffres »** (`sh-velo`) garde le reste : verdict complet, vitesse par charge, blocage habituel, RPE par la vitesse, tracé et détail par rep.

## v1.21 — Programme : le corps qui s'allume
- **Écran** : le corps (homme ou femme selon le profil) avec les muscles du jour allumés, le mouvement, le top set, et les autres mouvements à toucher en bas. Toucher le corps le retourne (face / dos).
- **Curseur « Ma forme »** : on glisse d'« Épuisé » à « Au top », le top set et le corps changent en direct, et une phrase dit ce qui change (kilos et séries en moins).
- **Rangé, rien de supprimé** : les trois points ouvrent « Toute la séance » (échauffement, back-offs, volume, accessoires, e1RM), « Changer la séance » (type, à la place, en plus) et « Forme et douleurs » (douleurs, explications). Un point orange signale une douleur en cours.
- Les calculs de séance n'ont pas changé.

## v1.22 — Programme : toutes les séries à l'écran
- **La séance entière sous le corps** : une ligne par exercice avec séries × répétitions, charge et RPE, et le total de séries. Avant, seul le top set se voyait (« 8 reps »), le reste était dans les trois points.
- **Fatigue visible ligne par ligne** : dès que « Ma forme » change, chaque ligne modifiée dit « au lieu de… », et un exercice supprimé est barré.
- **Mises à jour** : l'app cherche une nouvelle version à chaque retour à l'écran et se recharge seule, jamais pendant une saisie.
- Les calculs de séance n'ont pas changé.

## v1.23 — Contrôle complet de l'app
- **Accessoires** : RPE affiché partout (8, ou 7 quand on est fatigué) et rappel dans la feuille de séance.
- **Échauffement du squat** : la montée suit le top set du jour (avant : 60 → 120 → 170 kg pour tout le monde).
- **Séance en cours** : corriger le top set après l'avoir coché recalcule les back-offs ; une série faite, changée ou retirée à la main est respectée.
- **Corrigé** : poubelle du récap dans Programme, textes superposés dans Vélocité, série ouverte par « Tracé de la barre », allure « 5:60 », 1RM différent entre Profil et Journal, régularité (mêmes chiffres que Duo), première saisie préremplie avec la série du profil.
- **Retiré** : « Minimum / Maximum d'exercices » du questionnaire. Sans effet depuis la v1.13 (un mouvement par séance, plus « En plus »). Les valeurs enregistrées restent.
- **Vérificateur** : `.claude/agents/verificateur.md`, sa liste `.claude/verificateur/fonctions.md` et son parcours des écrans `.claude/verificateur/parcours.mjs`. Rien de tout cela n'est chargé par l'app.

## v1.24 — Reprise, temps compté, séance guidée, dictée, récompense à deux
- **Reprise après une coupure** : après 3 semaines sans muscu ou plus, les charges baissent de 10, 20 ou 30 % selon la durée, avec un RPE visé plus bas, puis reviennent à la normale en quelques séances. Un mouvement pas encore refait depuis la coupure garde la moitié de la baisse. La charge habituelle reste écrite. Une série de reprise légère ne fait pas baisser le 1RM. Calculé depuis le journal (`repCalc`), rien n'est stocké.
- **Mon temps** : 20, 30 ou 45 min dans Programme. On retire les accessoires et le volume, puis des back-offs ; le top set garde sa charge. Le choix vaut pour la journée (`duofit:time`, sur l'appareil).
- **Séance guidée** : montée en charge calculée et à cocher, repos qui se lance à chaque série cochée (− 30 s, + 30 s, série suivante), écran gardé allumé si l'iPhone le permet. Le repos réel est noté avec la série (4e valeur, déjà prévue) ; la montée n'est pas notée.
- **Dictée dans le Journal** : écrire ou dicter (micro du clavier) « bench 4 séries de 5 à 100 RPE 8 » dans la recherche affiche la série comprise, à ajouter ou à modifier. Une phrase pas comprise lance la recherche habituelle (`lireSerie`).
- **Récompense à deux** : dans Duo, un cadeau et un nombre de semaines réussies à deux (2, 4 ou 8). Champ optionnel ajouté : `profile.prize` (`{t,name,n,from}` ou `{t,del}`), la plus récente des deux compte. Aucun changement Supabase.
- **Course** : repère de distance, 10 % de plus au maximum que la plus longue sortie des 30 derniers jours (PMC12421110). Un repère, pas un plan.

## v1.25 — Gains mesurés, pas seulement prévus
- **Force mesurée** (en haut du bilan, bulle « i » du Journal) : la tendance du 1RM estimé sur 8 semaines, mouvement par mouvement, en hausse, stable, en baisse, ou à confirmer quand les séances sont trop irrégulières (`mesure`). Il faut 4 séances du mouvement sur 3 semaines, avec des séries de 10 reps au plus à RPE 6 ou plus (sans assez de RPE : 4 semaines différentes, toutes les séances calculées sans RPE). L'estimation reste dessous, sous le titre « Prévu ». La pastille du Journal montre la mesure dès qu'elle existe.
- **Bilan sur 28 jours** : moyenne des 4 dernières semaines au lieu des 7 derniers jours, avec « Maintien » et « Pause de N jours ». Séries par muscle et force par mouvement restent sur 7 jours.
- **Prise de muscle des femmes** : même pourcentage que les hommes à entraînement égal (avant : 39 % de moins).
- **Courbes** : une séance légère (sans série notée à RPE 6 ou plus, et plus de 10 % sous les dernières à calcul égal, sans RPE) ne fait plus baisser la courbe, et les points sont placés à leur date.
- **Records** (`recAll`) : fêté si la charge ou les reps n'ont jamais été faites, ou si le 1RM estimé est battu sur deux séances. Sinon « à confirmer ». Les séances d'avant le 01/01/2027 gardent l'ancienne règle, donc aucun trophée ne disparaît.
- **Alerte « Performance en baisse »** : tractions et dips comparés poids du corps compris. Avant, réduire l'aide pouvait passer pour une baisse.
- **Poids de corps daté** : `profile.bwh` (`{"AAAA-MM-JJ": kg}`, facultatif). Changer son poids ne modifie plus les anciennes tractions et dips. `mergeStates` réunit les pesées des deux appareils. Le profil affiche la moyenne sur 7 jours et l'évolution sur 30 jours.

## v1.26 — Trois corrections de calcul
- **Alerte « Performance en baisse »** : une perte de poids saisie d'un coup ne déclenche plus l'alerte aux tractions et aux dips. Il faut une baisse avec le poids de chaque séance **et** à poids de corps égal.
- **Records** : plus de record fêté sous la référence déclarée au profil (`recRefs`). La règle vaut pour les séances à partir du 04/01/2027 (`REF_NEW`, à garder postérieur à la mise en ligne) : aucun record déjà fêté ne disparaît. Si la référence change alors que le mouvement est déjà noté, elle est datée dans un champ facultatif, `profile.ex[].refh` (`{"AAAA-MM-JJ": [reps, charge, RPE]}`) : les records déjà gagnés restent, et la nouvelle compte dès le lendemain, à la hausse comme à la baisse.
- **Force mesurée** : les séries allégées d'une reprise (sous RPE 8, ou sans RPE) ne comptent plus. Une série à RPE 8 ou plus compte. Quand il manque des séances, le bilan le dit.
- **Reprise** : la séance allégée du jour est reconnue tout de suite (`repWas`). Avant, elle faisait baisser le 1RM jusqu'au lendemain.

## v1.27 — Objectif de force dans Programme
- **Objectif** : un mouvement du profil, une charge visée et 1 à 3 séances de ce mouvement par semaine (`profile.aim`, facultatif ; `mergeStates` garde le plus récent). Carte avec la progression en haut de Programme, et un panneau pour le plan. Atteint quand la charge est notée dans le Journal.
- **Durée** : toujours une fourchette. Progression selon l'expérience (`RATE_F`, qui ralentit avec les années) et la fréquence, puis la tendance mesurée sur 8 semaines quand elle existe (`aimPace`, `aimMonths`). Repère : 10,5 à 12,8 kg par an au couché chez des compétiteurs (Latella, étude longitudinale). Le max, les paliers et la durée se recalculent depuis le journal, rien n'est stocké.
- **Choix du mouvement** (`aimDue`) : le mouvement visé revient quand c'est son tour, jamais deux séances de suite ni plus que le nombre choisi sur 7 jours. Sans objectif, la rotation ne change pas. Avec un objectif, chaque mouvement prend le type (force, hypertrophie, mixte) qu'il attend depuis le plus de séances, sans répéter la dernière séance et en tenant compte des mouvements qui suivent : aucun type n'est sauté (`nextStyle`). Les charges sont calculées comme avant.
- Pas encore là : test de record selon la forme, exercices choisis d'après le blocage en vidéo.

## v1.29 — Méthode par phases pour un objectif de force

- **Facultatif**, pour tous les mouvements et les deux profils (`profile.aim.m={d,b,v}`). Sans elle, rien ne change.
- **Rôles** (`roleFor`) : simple lourd, volume, puis les variantes choisies. Le rôle est noté avec la séance (`role`, facultatif), une variante est notée sous son propre nom et compte pour le mouvement visé.
- **Phases** (`PHASE`) : volume, charge, pic, test. Les répétitions baissent, la charge monte, la dernière semaine est allégée. Seules les semaines travaillées comptent.
- **Jusqu'à 4 fois par semaine** : 3 les deux premières semaines. Deux séances complètes gardent le lourd et le volume (`meSplit`), les variantes viennent en séances courtes, notées `more` (facultatif). Les séances en plus (`meMore`) sont courtes et se posent sur un mouvement qui ne prend pas les mêmes muscles ; jamais avec fatigue, douleur, reprise ou peu de temps.
- **Bilan tous les 28 jours** (`meAdj`), recalculé depuis le journal : garder, une série de plus, une autre variante, ou une séance de moins. Les seuils sont des choix prudents, pas des résultats d'étude.
- **Charges d'une variante** : coefficient du catalogue, puis tes propres séances dès qu'il y en a deux (`varK`).

## v1.28.2 — Séance du jour : plus rien ne se perd

- **Quitter** : avec au moins une série validée, l'appli demande (continuer, mettre en pause, supprimer). La séance en cours est gardée sur l'appareil (`duofit:cur`) et se reprend dans Programme, même si l'iPhone ferme l'appli. Jamais terminée : au retour un autre jour (plus de 6 h après), ce qui était validé est noté à sa vraie date.
- **Montée** : chaque série cochée compte dans les kilos et le nombre de séries (`it.wu=[[reps,charge],…]`, facultatif), partout : Journal, Stats, trophées, Duo. Jamais dans le 1RM, les records ni le volume utile. Une montée sautée ne compte pas.
- **Vidéo d'une série** : depuis le repos ou la ligne de la série. La mesure reste avec la série, sans doublon, et le repos continue.
- **Ouverture de la vidéo** : la lecture est lancée tout de suite ; après 5 s sans réponse, un bouton relance, et après 45 s un message le dit. Plus d'attente sans fin.

## v1.28.1 — Référence du couché corrigée

- Profil Arnold seulement : la référence de juin 2025 était une faute de frappe, 145 devient 150 @9,5. La base de départ du couché passe de 136 à 141 kg. Dès qu'un couché est noté avec un RPE, ce sont les séances notées qui fixent les charges. La référence reste la barre à dépasser pour fêter un record à partir du 04/01/2027.

## v1.28 — Objectif de course dans Programme
- **Objectif** : 5 km, 10 km, semi ou marathon, un temps visé et 2 à 4 sorties par semaine (`profile.aimRun`, facultatif ; `mergeStates` garde le plus récent). Il vit à côté de l'objectif de force, dans la même carte et le même panneau.
- **Séances** (`raBlock`) : fractionné (≈ 97,5 % de VO2max, ≈ 8 % des km de la semaine, répétitions de 1 à 5 min), seuil (≈ 87 %, ≈ 10 %), sortie longue (+10 % au plus de la plus longue des 30 derniers jours), footing. Allures tirées du VDOT de la meilleure sortie des 90 derniers jours. Repères de volume : Daniels (vdoto2.com). Sous 5 km de sortie longue, on allonge d'abord.
- **Place dans la semaine** (`raDue`, `raNext`) : sorties espacées, la muscu garde une séance sur deux, pas de fractionné à côté d'un squat ou d'un soulevé de terre. Fatigue, douleur ou manque de temps : footing.
- **Durée** (`raSpan`) : fourchette selon le niveau, et au moins le temps d'allonger la sortie longue pour la distance. Repère : 10 km amélioré de 2,9 à 6,2 % en 15 semaines chez des coureurs de loisir (PubMed 35975912). Sans objectif de course, rien ne change.
- **Objectif de force, durée revue** : un ancien record (`profile.aim.pr`, facultatif, ou la charge la plus lourde du journal) compte. Sous ce record, la force revient plus vite qu'elle ne s'est construite (`REGAIN`) ; au-delà, rythme recalé sur des compétiteurs (`AIM_F`). Repères : Staron 1991 (force retrouvée en 6 semaines après 30 à 32 semaines d'arrêt), +4,9 % au couché en 12 semaines chez des powerlifters (PubMed 38804455). Aucune étude trouvée sur d'anciens compétiteurs des années après : la fourchette est un choix. Les séances faites sur 4 semaines sont affichées, avec la durée à ce rythme. Stats ne change pas.
