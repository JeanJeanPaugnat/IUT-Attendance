-- =============================================================
--  Migration du 2026-12-17 : rappels automatiques des absences
--
--  - Suivi des rappels envoyés (< 48h) et du mail d'expiration (> 48h) sur `presences`
--  - Table `parametres_admin` pour configurer l'intervalle X heures
--  - Table `journaux_rappels` (CASCADE à la suppression d'une absence)
--
--  À exécuter UNE fois dans Supabase > SQL Editor (peut être relancé).
-- =============================================================
BEGIN;

ALTER TABLE presences
  ADD COLUMN IF NOT EXISTS dernier_rappel_le TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS nb_rappels INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mail_expire_envoye_le TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS parametres_admin (
  id                       SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  rappel_intervalle_heures SMALLINT NOT NULL DEFAULT 12
                           CHECK (rappel_intervalle_heures BETWEEN 1 AND 48),
  rappels_actifs           BOOLEAN NOT NULL DEFAULT true,
  modifie_le               TIMESTAMPTZ NOT NULL DEFAULT now(),
  modifie_par              UUID REFERENCES enseignants (id) ON DELETE SET NULL
);

INSERT INTO parametres_admin (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS journaux_rappels (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cours_uid    TEXT NOT NULL,
  etudiant_id  UUID NOT NULL,
  type         TEXT NOT NULL CHECK (type IN ('rappel_48h', 'expiration_48h')),
  destinataire TEXT NOT NULL,
  statut       TEXT NOT NULL CHECK (statut IN ('envoye', 'ignore_sans_email', 'erreur')),
  detail       TEXT,
  cree_le      TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (cours_uid, etudiant_id)
    REFERENCES presences (cours_uid, etudiant_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS journaux_rappels_cree_le_idx
  ON journaux_rappels (cree_le DESC);

ALTER TABLE parametres_admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE journaux_rappels ENABLE ROW LEVEL SECURITY;

COMMIT;
