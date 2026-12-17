-- =============================================================
--  Migration du 2026-12-17 : gestion administrative des absences
--
--  - États de justification sur `presences` (non_justifiee, en_attente, justifiee)
--  - Texte justificatif + horodatage + auteur
--  - Historique horodaté des ajouts et changements d'état (CASCADE à la suppression)
--
--  À exécuter UNE fois dans Supabase > SQL Editor (peut être relancé).
-- =============================================================
BEGIN;

ALTER TABLE presences
  ADD COLUMN IF NOT EXISTS etat_justification TEXT NOT NULL DEFAULT 'non_justifiee'
    CHECK (etat_justification IN ('non_justifiee', 'en_attente', 'justifiee')),
  ADD COLUMN IF NOT EXISTS motif_justification TEXT,
  ADD COLUMN IF NOT EXISTS cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS cree_par UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS modifie_le TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS modifie_par UUID REFERENCES enseignants (id) ON DELETE SET NULL;

-- Les anciens statuts 'excuse' deviennent des absences justifiées.
UPDATE presences
SET etat_justification = 'justifiee',
    statut = 'absent',
    modifie_le = COALESCE(modifie_le, now())
WHERE statut = 'excuse';

CREATE INDEX IF NOT EXISTS presences_etat_justification_idx
  ON presences (statut, etat_justification);

-- Historique horodaté des actions admin (supprimé en cascade si l'absence est supprimée : aucune trace conservée).
CREATE TABLE IF NOT EXISTS presences_historique (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cours_uid    TEXT NOT NULL,
  etudiant_id  UUID NOT NULL,
  action       TEXT NOT NULL CHECK (action IN ('ajout', 'changement_etat')),
  ancien_etat  TEXT,
  nouvel_etat  TEXT NOT NULL,
  texte        TEXT NOT NULL,
  auteur_id    UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  cree_le      TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (cours_uid, etudiant_id)
    REFERENCES presences (cours_uid, etudiant_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS presences_historique_presence_idx
  ON presences_historique (cours_uid, etudiant_id, cree_le DESC);

ALTER TABLE presences_historique ENABLE ROW LEVEL SECURITY;

COMMIT;
