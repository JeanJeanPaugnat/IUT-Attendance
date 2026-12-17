-- =============================================================
--  Migration du 2026-12-17 : gestion des accès utilisateurs (admins & enseignants)
--
--  - Colonne `actif` sur `enseignants` pour suspendre / réactiver un accès
--
--  À exécuter UNE fois dans Supabase > SQL Editor (peut être relancé).
-- =============================================================
BEGIN;

ALTER TABLE enseignants
  ADD COLUMN IF NOT EXISTS actif BOOLEAN NOT NULL DEFAULT true;

COMMIT;
