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

## Pour tester (dev uniquement)
- Panneau « Mode test » en haut de `/accueil` : choisir le prof, la date et l'heure.
- Ou directement dans l'URL : `/accueil?prof=MORA Frédéric&quand=2026-12-03T10:05`.

## Provisoire
- Pas encore de connexion : le prof affiché vient de `ENSEIGNANT_DEMO` dans le `.env`.
- N'importe qui peut donc enregistrer un appel ou voir les photos pour l'instant (à corriger à l'étape 3).

## À venir
- Étape 3 : connexion simple et rapide (proposition : Magic Link, puis Passkeys).
- Étape 4 : refonte UI à partir des maquettes Figma.
