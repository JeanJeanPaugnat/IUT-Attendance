-- =============================================================
--  Migration du 2026-12-03 : on ne stocke plus que les exceptions
--
--  Avant : presences = 1 ligne par élève et par cours (présents compris).
--  Après : appels     = 1 ligne par cours dont l'appel a été fait ;
--          presences  = 1 ligne par élève EN RETARD ou ABSENT seulement.
--  Un élève inscrit au cours sans ligne dans presences était présent.
--
--  À exécuter UNE fois dans Supabase > SQL Editor (tout ou rien).
-- =============================================================
BEGIN;

CREATE TABLE IF NOT EXISTS appels (
  cours_uid    TEXT PRIMARY KEY,               -- UID de l'événement ICS
  cours_code   TEXT NOT NULL,                  -- ex. 'R5.DWeb-DI.06'
  cours_type   TEXT NOT NULL,                  -- 'CM' | 'TD' | 'TP'
  cours_debut  TIMESTAMPTZ NOT NULL,
  saisi_par    UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  saisi_le     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS appels_debut_idx ON appels (cours_debut);
ALTER TABLE appels ENABLE ROW LEVEL SECURITY;

-- 1. Les appels déjà saisis deviennent des lignes d'appels.
INSERT INTO appels (cours_uid, cours_code, cours_type, cours_debut, saisi_par, saisi_le)
SELECT DISTINCT ON (cours_uid) cours_uid, cours_code, cours_type, cours_debut, saisi_par, saisi_le
FROM presences
ORDER BY cours_uid, saisi_le DESC
ON CONFLICT (cours_uid) DO NOTHING;

-- 2. On retire les présents.
DELETE FROM presences WHERE statut = 'present';

-- 3. presences ne garde que l'élève et son statut.
ALTER TABLE presences DROP CONSTRAINT IF EXISTS presences_statut_check;
ALTER TABLE presences ADD CONSTRAINT presences_statut_check
  CHECK (statut IN ('absent', 'retard', 'excuse'));
ALTER TABLE presences
  DROP COLUMN cours_code,
  DROP COLUMN cours_type,
  DROP COLUMN cours_debut,     -- supprime aussi presences_debut_idx
  DROP COLUMN saisi_par,
  DROP COLUMN saisi_le;
ALTER TABLE presences ADD CONSTRAINT presences_cours_uid_fkey
  FOREIGN KEY (cours_uid) REFERENCES appels (cours_uid) ON DELETE CASCADE;

COMMIT;
