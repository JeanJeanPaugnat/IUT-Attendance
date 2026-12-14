# Suivi du projet

## Étape 1 — Cours actuel et élèves ✅
- Page `/accueil` : cours en cours (ou prochain du jour) du prof, lu dans les ICS.
- Liste des élèves du cours, récupérée depuis Supabase (année + groupes).
- Squelette de chargement et messages « plus de cours » / « aucun élève ».
- `/` redirige vers `/accueil`.

## Étape 2 — Appel ✅
- Chaque élève : Présent / Retard / Absent (tous présents par défaut).
- Compteurs en direct et bouton « Valider l'appel » collé en bas de l'écran.
- L'appel peut être rouvert et modifié (« Mettre à jour l'appel »).

## Étape 3 — Connexion ✅
- Page `/login` : email + mot de passe, un seul écran, compatible gestionnaire de mots de passe.
- On reste connecté **30 jours** : l'enseignant ne se reconnecte pas à chaque cours.
- Toute l'app est réservée aux comptes connectés (`middleware.ts`), photos comprises.
- Bouton de déconnexion dans l'en-tête.
- Un enseignant ne peut faire l'appel que de **ses** cours ; un admin peut faire tous les cours.
- `appels.saisi_par` = le compte qui a réellement saisi l'appel.
- Activer un compte : `node --env-file=.env scripts/definir-mot-de-passe.mjs <email> <mot de passe> [--admin]`.

## Comptes et passkeys ✅
- **Créer un compte** : un admin va sur `/admin/comptes` (icône en haut de l'accueil), crée le compte
  ou clique « Lien d'activation » sur un enseignant existant, puis transmet le lien (Teams, email…).
- Le lien est **à usage unique, valable 7 jours** ; en base on ne garde que son empreinte SHA-256.
- Sur `/activer/<jeton>`, l'enseignant choisit : **passkey** (recommandé) ou mot de passe.
- **Passkey** = connexion avec Face ID / empreinte / code du téléphone, sans rien taper.
  Bouton « Se connecter avec une passkey » sur `/login`, et carte « Connexion express » sur l'accueil
  pour en ajouter une quand on est connecté par mot de passe.
- Appareil perdu ou mot de passe oublié : l'admin génère un « Nouveau lien ».
- Table `passkeys` (clé publique uniquement) : migration `supabase/migrations/2026-12-07_passkeys_invitations.sql`.
- Les passkeys sont liées au domaine de `AUTH_URL` : celles créées sur localhost ne marchent pas en ligne.
  En production, mettre `AUTH_URL=https://<domaine>` (HTTPS obligatoire, sauf localhost).

## Étape 4 — Heures d'autonomie (version de test) ✅
- Pas d'enseignant : **chaque élève a son QR**, **un élève scanne tout le monde**.
- **Connexion étudiant** sur `/etudiant/connexion` : prénom + nom, sans mot de passe
  (⚠️ version de test : n'importe qui peut se connecter au nom d'un autre).
- `/etudiant` : l'heure d'autonomie en cours (ou la prochaine du jour) et **le QR personnel** de l'élève.
  - Le QR contient l'identité de l'élève, signée avec `AUTH_SECRET` et datée, et **change toutes les 10 s** :
    une capture d'écran envoyée à un camarade est refusée (QR de plus de 20 s).
  - Dès que l'élève a été scanné, le QR laisse place à « Présence enregistrée ».
- **Un élève du groupe** clique « Je scanne pour le groupe » (`/etudiant/scanner/<uid>`) :
  - la séance s'ouvre, **tout le groupe est noté absent**, sauf lui ;
  - il scanne les téléphones un par un avec la caméra (dans l'app) et voit **le nom et la photo** de chacun
    pour vérifier que c'est la bonne personne ;
  - compteur « 12 / 24 présents » et liste des élèves scannés. Retard après 15 min.
- Pas de validation par un enseignant : le scan fait foi.
- **Wi-Fi de l'IUT (eduroam)** : `AUTONOMIE_RESEAUX=164.81.,…` (débuts d'IP autorisés) dans le `.env`.
  Vérifié pour afficher son QR ET pour scanner : impossible d'afficher son QR depuis chez soi. Vide = pas de contrôle.
- Un étudiant ne voit que les photos de sa promo. Chacun son espace : un étudiant ne peut pas aller sur les pages enseignant.
- En base : `appels.ouvert_par` = l'élève qui scanne (`saisi_par` reste vide) —
  migration `supabase/migrations/2026-12-08_autonomie.sql`.
- **Tester** : la caméra exige HTTPS (ou `localhost`) → passer par un tunnel
  (`npx cloudflared tunnel --url http://localhost:3000` et mettre l'adresse dans `AUTH_URL`).
  En développement, le créneau n'est pas vérifié (test à toute heure), `/etudiant?quand=2026-12-08T10:05`.
- Effacer les tests : `DELETE FROM appels WHERE cours_type = 'Autonomie';`

## Base de données
- On ne stocke que les retards et les absences (moins de lignes en base).
- Table `appels` : 1 ligne par cours où l'appel a été fait.
- Table `presences` : 1 ligne par élève en retard ou absent.
- `supabase/schema.sql` et `supabase/migrations/` sont versionnés (`seed.sql` reste ignoré).

## Photos des étudiants
- Photos dans le bucket Supabase **privé** `photos-etudiant` (fichiers `<uuid étudiant>.png`).
- Affichées via la route `/photos/<id>` : le navigateur ne voit jamais l'adresse Supabase ni la clé.
- Pas de photo = initiales à la place.
- Nécessite `SUPABASE_URL` et `SUPABASE_SECRET_KEY` dans le `.env` (clé secrète : serveur uniquement).

## Pour tester (mode test)
- Compte de test : MORA Frédéric (admin).
- Panneau « Mode test » en haut de `/accueil` : choisir le prof, la date et l'heure.
- Ou directement dans l'URL : `/accueil?prof=MORA Frédéric&quand=2026-12-03T10:05`.
- En développement : visible pour tout admin.
- En production : visible seulement pour les emails listés dans `COMPTES_MODE_TEST`
  (variable d'environnement, séparés par des virgules), ex. `COMPTES_MODE_TEST=demo@iut.fr`.
- Côté élève : même liste, mais avec « Prénom Nom » (les élèves n'ont pas d'email en base). Panneau « Mode test » en haut de `/etudiant`
  pour se placer à une heure d'autonomie ; le créneau n'est alors plus vérifié (QR et scan).
  Pour une démo : 2 comptes élèves de test du même groupe (l'un affiche son QR, l'autre scanne).

## À venir
- Étape 4 (suite) : vraie connexion étudiant (passkey liée au téléphone), récap des heures d'autonomie pour les enseignants.
- Étape 5 : refonte UI à partir des maquettes Figma.
