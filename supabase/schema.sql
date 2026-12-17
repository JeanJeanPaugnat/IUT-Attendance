-- =============================================================
--  IUT Attendance — schéma de la base (Supabase / Postgres)
--  À exécuter dans Supabase > SQL Editor > New query > Run.
--  Le script peut être relancé sans erreur (IF NOT EXISTS).
-- =============================================================


-- -------------------------------------------------------------
--  Enseignants (titulaires et vacataires)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enseignants (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom           TEXT NOT NULL,
  prenom        TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,         -- identifiant de connexion
  -- Hash bcrypt, jamais en clair. NULL = compte pas encore activé (ne peut pas se connecter).
  mot_de_passe  TEXT,
  -- Nom exactement tel qu'il apparaît dans l'ICS ADE, ex. 'THARAUD Sébastien'.
  -- C'est cette colonne qui fait le lien entre un cours et un enseignant.
  nom_ics       TEXT UNIQUE,
  role          TEXT NOT NULL DEFAULT 'enseignant'
                CHECK (role IN ('enseignant', 'admin')),
  actif         BOOLEAN NOT NULL DEFAULT true,
  -- Lien d'activation à usage unique : empreinte SHA-256 du jeton (jamais le jeton en clair).
  invitation_hash   TEXT UNIQUE,
  invitation_expire TIMESTAMPTZ,
  cree_le       TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- -------------------------------------------------------------
--  Étudiants
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS etudiants (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom      TEXT NOT NULL,
  prenom   TEXT NOT NULL,
  email    TEXT UNIQUE,
  annee    SMALLINT NOT NULL CHECK (annee BETWEEN 1 AND 3),   -- 1 = BUT1, 2 = BUT2, 3 = BUT3
  groupe   TEXT NOT NULL CHECK (groupe ~ '^G[1-4]$'),         -- 'G1' … 'G4'
  alternant BOOLEAN NOT NULL DEFAULT false,                  -- mention « - CA » des listes
  cree_le  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (nom, prenom, annee)                                -- permet de relancer l'import
);

-- Mises à jour si la table existait déjà avant ces colonnes / contraintes
ALTER TABLE enseignants ALTER COLUMN mot_de_passe DROP NOT NULL;
ALTER TABLE enseignants ADD COLUMN IF NOT EXISTS invitation_hash   TEXT UNIQUE;
ALTER TABLE enseignants ADD COLUMN IF NOT EXISTS invitation_expire TIMESTAMPTZ;
ALTER TABLE enseignants ADD COLUMN IF NOT EXISTS actif             BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE etudiants ADD COLUMN IF NOT EXISTS alternant BOOLEAN NOT NULL DEFAULT false;
DO $$ BEGIN
  ALTER TABLE etudiants ADD CONSTRAINT etudiants_nom_prenom_annee_key UNIQUE (nom, prenom, annee);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

-- Requête principale : « les élèves de BUT3 en G1 ou G2 »
CREATE INDEX IF NOT EXISTS etudiants_annee_groupe_idx ON etudiants (annee, groupe);


-- -------------------------------------------------------------
--  Appels : 1 ligne par cours dont l'appel a été fait.
--  Les cours ne sont pas stockés : ils sont lus à la volée dans l'ICS.
--  On garde une copie (code, type, début) au moment de l'appel pour
--  que l'historique reste lisible si le cours change ou disparaît d'ADE.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appels (
  cours_uid    TEXT PRIMARY KEY,               -- UID de l'événement ICS
  cours_code   TEXT NOT NULL,                  -- ex. 'R5.DWeb-DI.06'
  cours_type   TEXT NOT NULL,                  -- 'CM' | 'TD' | 'TP'
  cours_debut  TIMESTAMPTZ NOT NULL,
  saisi_par    UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  -- Heure d'autonomie : l'élève qui a ouvert la séance en affichant le QR (saisi_par reste NULL).
  ouvert_par   UUID REFERENCES etudiants (id) ON DELETE SET NULL,
  saisi_le     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE appels ADD COLUMN IF NOT EXISTS ouvert_par UUID REFERENCES etudiants (id) ON DELETE SET NULL;

-- Bilans : « absences de la semaine »
CREATE INDEX IF NOT EXISTS appels_debut_idx ON appels (cours_debut);


-- -------------------------------------------------------------
--  Présences : UNIQUEMENT les exceptions (retards et absences).
--  Un élève inscrit au cours sans ligne ici était présent.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS presences (
  cours_uid           TEXT NOT NULL REFERENCES appels (cours_uid) ON DELETE CASCADE,
  etudiant_id         UUID NOT NULL REFERENCES etudiants (id) ON DELETE CASCADE,
  statut              TEXT NOT NULL
                      CHECK (statut IN ('absent', 'retard', 'excuse')),
  etat_justification  TEXT NOT NULL DEFAULT 'non_justifiee'
                      CHECK (etat_justification IN ('non_justifiee', 'en_attente', 'justifiee')),
  motif_justification TEXT,
  cree_le                TIMESTAMPTZ NOT NULL DEFAULT now(),
  cree_par               UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  modifie_le             TIMESTAMPTZ,
  modifie_par            UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  dernier_rappel_le      TIMESTAMPTZ,
  nb_rappels             INTEGER NOT NULL DEFAULT 0,
  mail_expire_envoye_le  TIMESTAMPTZ,
  PRIMARY KEY (cours_uid, etudiant_id)        -- un seul statut par élève et par cours
);

ALTER TABLE presences
  ADD COLUMN IF NOT EXISTS etat_justification TEXT NOT NULL DEFAULT 'non_justifiee'
    CHECK (etat_justification IN ('non_justifiee', 'en_attente', 'justifiee')),
  ADD COLUMN IF NOT EXISTS motif_justification TEXT,
  ADD COLUMN IF NOT EXISTS cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS cree_par UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS modifie_le TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS modifie_par UUID REFERENCES enseignants (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS dernier_rappel_le TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS nb_rappels INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mail_expire_envoye_le TIMESTAMPTZ;

-- Bilans : « toutes les absences d'un élève »
CREATE INDEX IF NOT EXISTS presences_etudiant_idx ON presences (etudiant_id);
CREATE INDEX IF NOT EXISTS presences_etat_justification_idx ON presences (statut, etat_justification);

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


-- -------------------------------------------------------------
--  Paramètres et journaux des rappels automatiques (48h)
-- -------------------------------------------------------------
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


-- -------------------------------------------------------------
--  Passkeys : 1 ligne par appareil avec lequel un enseignant se connecte
--  sans mot de passe (Face ID, empreinte, code du téléphone…).
--  On ne stocke que la clé PUBLIQUE : la clé privée reste sur l'appareil.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS passkeys (
  id             TEXT PRIMARY KEY,               -- identifiant de la passkey (base64url)
  enseignant_id  UUID NOT NULL REFERENCES enseignants (id) ON DELETE CASCADE,
  cle_publique   BYTEA NOT NULL,
  compteur       BIGINT NOT NULL DEFAULT 0,      -- anti-clonage
  transports     TEXT[] NOT NULL DEFAULT '{}',   -- 'internal', 'hybrid', 'usb'…
  cree_le        TIMESTAMPTZ NOT NULL DEFAULT now(),
  utilise_le     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS passkeys_enseignant_idx ON passkeys (enseignant_id);


-- -------------------------------------------------------------
--  Sécurité : on bloque l'API publique de Supabase sur ces tables.
--  RLS activé SANS aucune policy = personne n'y accède via l'API REST
--  (clé anon). L'app Next.js se connecte en Postgres direct et n'est
--  pas concernée : elle garde un accès complet.
-- -------------------------------------------------------------
ALTER TABLE enseignants ENABLE ROW LEVEL SECURITY;
ALTER TABLE etudiants   ENABLE ROW LEVEL SECURITY;
ALTER TABLE appels      ENABLE ROW LEVEL SECURITY;
ALTER TABLE presences   ENABLE ROW LEVEL SECURITY;
ALTER TABLE presences_historique ENABLE ROW LEVEL SECURITY;
ALTER TABLE parametres_admin     ENABLE ROW LEVEL SECURITY;
ALTER TABLE journaux_rappels     ENABLE ROW LEVEL SECURITY;
ALTER TABLE passkeys             ENABLE ROW LEVEL SECURITY;
