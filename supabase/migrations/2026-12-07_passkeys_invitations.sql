-- =============================================================
--  Migration du 2026-12-07 : passkeys et liens d'activation
--
--  passkeys    : 1 ligne par appareil (téléphone, ordinateur…) avec lequel
--                un enseignant peut se connecter sans mot de passe.
--  enseignants : + un lien d'activation à usage unique (créé par un admin).
--
--  À exécuter UNE fois dans Supabase > SQL Editor (peut être relancé).
-- =============================================================
BEGIN;

CREATE TABLE IF NOT EXISTS passkeys (
  id             TEXT PRIMARY KEY,               -- identifiant de la passkey (base64url), donné par l'appareil
  enseignant_id  UUID NOT NULL REFERENCES enseignants (id) ON DELETE CASCADE,
  cle_publique   BYTEA NOT NULL,                 -- clé PUBLIQUE : la clé privée ne quitte jamais l'appareil
  compteur       BIGINT NOT NULL DEFAULT 0,      -- anti-clonage (augmente à chaque usage sur certains appareils)
  transports     TEXT[] NOT NULL DEFAULT '{}',   -- 'internal', 'hybrid', 'usb'… (aide le navigateur)
  cree_le        TIMESTAMPTZ NOT NULL DEFAULT now(),
  utilise_le     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS passkeys_enseignant_idx ON passkeys (enseignant_id);
ALTER TABLE passkeys ENABLE ROW LEVEL SECURITY;

-- Lien d'activation : on ne stocke que l'empreinte SHA-256 du jeton, jamais le jeton lui-même.
ALTER TABLE enseignants ADD COLUMN IF NOT EXISTS invitation_hash   TEXT UNIQUE;
ALTER TABLE enseignants ADD COLUMN IF NOT EXISTS invitation_expire TIMESTAMPTZ;

COMMIT;
