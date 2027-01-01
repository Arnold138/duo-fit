# Tout ce que Duo Fit doit savoir faire

Liste de contrôle du sous-agent `verificateur`. Elle dit ce que l'appli **doit** faire, pas comment c'est codé.
Une fonction ajoutée, déplacée ou modifiée se note ici dans la même pull request. On n'enlève une ligne que si Arnold a demandé de retirer la fonction.
Dépôt public : ne rien écrire de personnel ici.

Chaque ligne se vérifie pour les **deux profils**, sauf indication contraire :
- **Préchargé** (`kind:"arnold"`) : rotation de quatre mouvements, historique long.
- **Perso** (`kind:"custom"`) : créé par le questionnaire, exercices choisis, peu ou pas d'historique. À essayer aussi en femme, avec la course.

## Règles d'Arnold, valables partout

- **Une prescription est toujours complète là où on la lit : séries × répétitions × charge, RPE.** Même pour une seule série. Un « 8 reps » seul est une erreur.
- Rien ne se perd dans une refonte : une info retirée d'un écran doit rester accessible, en peu de touches.
- Écrans épurés, agréables et intuitifs ; thème sombre, vert lime ; pas de phrases de motivation.
- Quand on est fatigué, la **charge** baisse, pas seulement le RPE, et on le voit.
- Même interface Programme pour tous les profils.
- Une vidéo analysée est enregistrée toute seule (les chiffres, jamais la vidéo).
- L'onglet Stats ne change pas sans demande.
- Aucune séance perdue, jamais (règles « Données » de `CLAUDE.md`).

## Accueil et profil
- Premier lancement : Arnold, nouveau profil, ou connexion à un compte.
- Questionnaire : prénom, sexe, poids, âge, taille, exercices (catalogue ou ajoutés à la main), une série récente par exercice, course. Modifiable ensuite.
- Profil : photo (ajout, retrait), objectif de séances par semaine (2 à 6), années de pratique, ancien sportif.
- Synchro : connexion, création de compte, état, synchro sur deux appareils sans perte. Export et import d'une sauvegarde.
- Notifications : activation, rappel du soir et son heure, binôme, dimanche.

## Journal
- Jour vide : une haltère et « Touche », qui ouvre la recherche.
- Barre des jours (glisser, toucher), retour à aujourd'hui par le titre, calendrier du mois, récap depuis le calendrier.
- Recherche : récents d'abord, variantes, création d'un exercice manquant, course.
- Dictée ou phrase dans la recherche (« bench 4 séries de 5 à 100 RPE 8 », « couru 5 km en 30 min ») : aperçu, Ajouter ou Modifier ; rien n'est noté sans toucher.
- Saisie muscu : poids, séries, reps préremplis avec la dernière fois ; RPE et repos facultatifs ; variantes ; niveau en direct ; modifier et supprimer.
- Saisie course : distance, durée, allure modifiable, effort, type, terrain, dénivelé, note ; niveau en direct ; modifier et supprimer.
- Jour rempli : total, liste, détail des séries, 1RM estimé, record, mini-courbe, piste de niveau, bulle « i », vidéo « + ».
- Résumé de séance ; courbe d'un exercice (1 mois, 3 mois, 1 an) ; bulle « i » (salle, compétition, record).
- Bilan du jour : force mesurée sur 8 semaines (en hausse, stable, en baisse, à confirmer, ou ce qu'il manque pour mesurer ; séries allégées d'une reprise non comptées), puis muscle, force et cardio prévus sur un mois d'après les 28 derniers jours (« Maintien », « Pause de N jours »), « Détails avancés » sur 7 jours. Même gain de muscle en % pour homme et femme.
- Record : fêté pour une charge ou des reps jamais faites, ou un 1RM estimé battu sur deux séances ; sinon « à confirmer ». Jamais fêté sous la référence déclarée au profil (séances à partir du 04/01/2027). Changer sa référence n'efface pas les records déjà gagnés ; la nouvelle compte dès le lendemain.
- Une séance nettement plus légère et sans série à RPE 6 ou plus ne fait pas chuter une courbe. Sans RPE, ou RPE noté de temps en temps : toutes les autres séances restent dessus. Trois séances légères de suite, ou 21 jours sans le mouvement : c'est le nouveau niveau, il s'affiche.
- Changer son poids de corps ne modifie pas les séances passées ; moyenne 7 jours et évolution 30 jours dans le Profil.
- Un mouvement lesté affiche le lest, et le calcul ajoute le poids du corps.

## Programme
- Corps homme ou femme, muscles du jour allumés, face et dos.
- Mouvement du jour : celui fait il y a le plus longtemps ; choix d'un autre mouvement, ou course si le profil court.
- Objectif de force (un seul à la fois) : mouvement, charge visée (le lest pour un mouvement lesté), 1 à 3 séances de ce mouvement par semaine ; modifier, retirer, atteint quand la charge est vraiment soulevée.
- Ancien record facultatif (ou charge la plus lourde du journal) : la durée est plus courte jusqu'à ce record, au rythme normal au-delà. Régularité : séances faites sur celles prévues depuis 4 semaines, et durée à ce rythme.
- Plan de l'objectif : durée en fourchette (jamais une date), paliers, séances types complètes (force, hypertrophie, mixte) ; carte avec la progression en haut de Programme, même une fois la séance du jour faite.
- Avec un objectif, le mouvement visé revient plus souvent, sans dépasser le nombre choisi sur 7 jours ni deux séances de suite, et jamais si une douleur le bloque. Sans objectif : rotation inchangée.
- Objectif de course (en plus de celui de force, un seul à la fois) : 5 km, 10 km, semi ou marathon, temps visé, 2 à 4 sorties par semaine ; modifier, retirer, atteint quand la course est notée à la distance et à l'allure visées.
- Objectif de force, méthode par phases (facultative) : rôles (simple lourd, volume, variantes choisies), phases avec semaine allégée, jusqu'à 4 fois par semaine dont des séances courtes posées sur un autre mouvement (retirables d'un toucher), bilan tous les 28 jours qui change une seule chose. Débutant : 5 reps au moins, RPE 8 au plus. Fatigue, douleur, reprise : allégée ou séance habituelle.
- Plan de course : durée en fourchette, paliers, semaine complète (fractionné, seuil, sortie longue, footing avec 4 sorties) avec allures et récupérations ; fractionné et seuil seulement quand la sortie longue atteint 5 km.
- Avec un objectif de course : la course revient à son tour, la muscu garde une séance sur deux ; jamais le même type rapide ou long deux fois de suite ; pas de fractionné la veille ni le lendemain d'un squat ou d'un soulevé de terre ; footing si fatigué, douleur légère ou manque de temps. « Noter ma course » remplit le type et la distance prévus. Course notée sans type : elle compte pour la séance attendue, ou comme footing si elle est nettement plus courte et à allure facile. « Mon temps » affiche « Libre » quand la sortie prévue dépasse 45 min.
- Séances force, hypertrophie, mixte ; jamais deux fois de suite le même type ; type modifiable ; 45 min au plus, durée affichée.
- Top set, back-offs, volume et accessoires, chacun avec séries, reps, charge et RPE (accessoires : charge libre) ; échauffement dont la montée suit le top set ; e1RM et cycle.
- Curseur « Ma forme », de « Épuisé » à « Au top » : charge, séries et phrase changent en direct ; choix gardé pour la journée.
- Douleur par zone de 0 à 10 : charge réduite, test léger ou mouvement bloqué, seulement pour les exercices concernés ; point orange ; levée de la douleur.
- À la place, en plus (version réduite), retour à la séance prévue. « Pourquoi cette séance ? ».
- Commencer la séance : cocher, modifier reps, charge et RPE, back-offs recalculés sur le top set réel, même corrigé après coup, accessoires rappelés, ressenti, supprimer une série ou un exercice, terminer : tout arrive dans le Journal.
- « Mon temps » (20, 30, 45 min) : la séance se raccourcit, le top set garde sa charge ; choix gardé pour la journée.
- Reprise après 3 semaines sans muscu ou plus : charges (−10, −20, −30 %) et RPE plus bas, charge habituelle affichée, retour à la normale en 5 séances au plus (un mouvement pas encore refait reste allégé de moitié), 1RM intact.
- Séance guidée : montée à cocher (notée à part, compte dans les kilos et les séries, jamais dans le 1RM, les records ou le volume utile), repos lancé à chaque série cochée, − 30 s, + 30 s, série suivante, réduire pour corriger sa série ; repos réel noté avec la série.
- Quitter une séance avec des séries validées : question (continuer, pause, supprimer) ; « Reprendre ma séance » dans Programme. Oubliée en pause : notée à sa vraie date au retour.
- Vidéo d'une série en cours, depuis le repos ou la ligne : mesure gardée avec la série, retour à la séance, repos qui continue.
- Course : repère de distance (+10 % au plus de la plus longue sortie sur 30 jours), absent sans sortie de 3 km ou plus.
- Charges selon le tableau RPE (3 reps à RPE 7 = 83,7 %), recalées sur les 3 dernières séances, Journal compris.

## Stats
- Alerte « Performance en baisse » : jamais à cause d'un simple changement de poids de corps, pour les mouvements lestés comme avec aide.
- Semaine, niveaux, courbe par mouvement, forme et fatigue, records, régularité, volume, course.
- Carte du corps (7 jours, 30 jours ; moi, binôme ; muscle par muscle). « Ton mois » et mois précédents.

## Vélocité
- « + » : exercice, charge, vidéo, échelle, point suivi, point perdu puis replacé, correction, verdict simple.
- Résultat enregistré seul dans la journée, sans doublon ; « Ne pas garder » ; mesure douteuse signalée et exclue des comparaisons.
- Compteur, repères RPE 7, 8, 9, une touche par rep, changement d'exercice.
- « Tous les chiffres » : vitesse par charge, max du jour, puissance, trajectoire, blocage, RPE par la vitesse.
- Sans vidéo : un écran qui dit quoi faire.

## Duo
- Sans binôme : code à partager, code à saisir, son propre fil.
- Relié : deux anneaux sur l'objectif de chacun, ce qu'il manque, dernière séance du binôme.
- Fiche de chacun : totaux, série de semaines, jokers, niveaux. Options : recharger, délier.
- Récompense à deux : choix d'un cadeau et de 2, 4 ou 8 semaines réussies ensemble, progression, gagné, modifier, retirer ; une semaine ratée ne remet pas à zéro.
- Conversation : une carte par jour, quatre félicitations, messages, suppression, point bleu si nouveau.
- Fil de la semaine en tresse, jour par jour, semaines précédentes. Trophées et leur page.
- Une seule notification par séance du binôme.

## Autour
- Barre d'onglets : cachée quand la page bouge, de retour à l'arrêt, dans tous les onglets.
- Hors ligne ; mise à jour reçue sur les téléphones (`CACHE` changé dans `sw.js`).
- Noms saisis affichés comme du texte, jamais comme du HTML.
