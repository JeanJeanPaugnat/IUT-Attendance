-- =============================================================
--  Migration du 2026-12-08 : appel des heures d'autonomie par QR code
--
--  Pas d'enseignant : un élève du groupe ouvre la séance en affichant le QR.
--  appels.saisi_par reste NULL, appels.ouvert_par = l'élève qui a ouvert la séance.
--  À l'ouverture, tout le groupe est noté absent ; chaque scan retire l'absence.
--
--  À exécuter UNE fois dans Supabase > SQL Editor (peut être relancé).
-- =============================================================
BEGIN;

ALTER TABLE appels
  ADD COLUMN IF NOT EXISTS ouvert_par UUID REFERENCES etudiants (id) ON DELETE SET NULL;

COMMIT;
