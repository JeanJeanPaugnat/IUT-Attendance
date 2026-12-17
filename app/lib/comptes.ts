// Comptes enseignants : création par un admin et liens d'activation.
// À n'utiliser que côté serveur.
//
// Pourquoi un lien d'activation plutôt qu'une inscription libre ?
// Sans vérification, n'importe qui pourrait « créer » le compte d'un collègue en tapant son email.
// Ici, seul un admin crée le lien et le transmet à l'enseignant (Teams, email…).

import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { sql } from './db';
import type { Enseignant } from './definitions';
import { getSiteWeb } from './passkeys';

const DUREE_INVITATION = '7 days';

/** Seule l'empreinte du jeton est stockée : une fuite de la base ne donne aucun lien utilisable. */
function empreinte(jeton: string): string {
  return createHash('sha256').update(jeton).digest('hex');
}

/** Crée (ou remplace) le lien d'activation d'un enseignant et renvoie son URL complète. */
export async function creerLienActivation(enseignantId: string): Promise<string> {
  const jeton = randomBytes(32).toString('base64url');
  await sql`
    UPDATE enseignants
    SET invitation_hash = ${empreinte(jeton)},
        invitation_expire = now() + ${DUREE_INVITATION}::interval
    WHERE id = ${enseignantId}`;
  return `${getSiteWeb().origine}/activer/${jeton}`;
}

/** L'enseignant à qui appartient ce lien, s'il est encore valide et actif. */
export async function getEnseignantParJeton(jeton: string): Promise<Enseignant | null> {
  const [enseignant] = await sql<Enseignant[]>`
    SELECT id, nom, prenom, email, nom_ics AS "nomIcs", role
    FROM enseignants
    WHERE invitation_hash = ${empreinte(jeton)}
      AND invitation_expire > now()
      AND actif = true`;
  return enseignant ?? null;
}

/** Le lien a servi : il ne fonctionne plus. */
export async function consommerLienActivation(enseignantId: string) {
  await sql`
    UPDATE enseignants SET invitation_hash = NULL, invitation_expire = NULL
    WHERE id = ${enseignantId}`;
}

// ------------------------------------------------------------------
// Administration
// ------------------------------------------------------------------

export type CompteResume = Enseignant & {
  actif: boolean;
  aMotDePasse: boolean;
  nbPasskeys: number;
  lienEnCours: boolean;
};

export async function getComptes(): Promise<CompteResume[]> {
  return sql<CompteResume[]>`
    SELECT e.id, e.nom, e.prenom, e.email, e.nom_ics AS "nomIcs", e.role, e.actif,
           e.mot_de_passe IS NOT NULL AS "aMotDePasse",
           (SELECT count(*)::int FROM passkeys p WHERE p.enseignant_id = e.id) AS "nbPasskeys",
           coalesce(e.invitation_expire > now(), false) AS "lienEnCours"
    FROM enseignants e
    ORDER BY e.role DESC, e.nom, e.prenom`;
}

export type NouveauCompte = {
  prenom: string;
  nom: string;
  email: string;
  nomIcs: string;
  role: Enseignant['role'];
};

/** Crée le compte (sans mot de passe) et renvoie son id, ou null si l'email / le nom ICS existe déjà. */
export async function creerCompte(compte: NouveauCompte): Promise<string | null> {
  const [cree] = await sql<{ id: string }[]>`
    INSERT INTO enseignants ${sql({
      prenom: compte.prenom,
      nom: compte.nom,
      email: compte.email,
      nom_ics: compte.nomIcs,
      role: compte.role,
    })}
    ON CONFLICT DO NOTHING
    RETURNING id`;
  return cree?.id ?? null;
}

async function compterAdminsActifsSauf(exclusId: string): Promise<number> {
  const [res] = await sql<{ total: number }[]>`
    SELECT count(*)::int AS total
    FROM enseignants
    WHERE role = 'admin' AND actif = true AND id <> ${exclusId}`;
  return res?.total ?? 0;
}

export async function modifierCompte(params: {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  nomIcs: string | null;
  role: Enseignant['role'];
  actif: boolean;
  adminCourantId: string;
}): Promise<{ succes: boolean; message: string }> {
  if (params.id === params.adminCourantId && (params.role !== 'admin' || !params.actif)) {
    return {
      succes: false,
      message: 'Vous ne pouvez pas retirer vos propres droits ou bloquer votre propre compte.',
    };
  }

  if (params.role !== 'admin' || !params.actif) {
    const autresAdmins = await compterAdminsActifsSauf(params.id);
    if (autresAdmins === 0) {
      return {
        succes: false,
        message: 'Impossible : il doit rester au moins un administrateur actif.',
      };
    }
  }

  try {
    const maj = await sql<{ id: string }[]>`
      UPDATE enseignants
      SET prenom = ${params.prenom},
          nom = ${params.nom},
          email = ${params.email},
          nom_ics = ${params.nomIcs},
          role = ${params.role},
          actif = ${params.actif}
      WHERE id = ${params.id}
      RETURNING id`;
    if (!maj.length) return { succes: false, message: 'Compte introuvable.' };
    return { succes: true, message: 'Compte mis à jour.' };
  } catch {
    return {
      succes: false,
      message: 'Un autre compte utilise déjà cet email ou ce nom ADE.',
    };
  }
}

export async function revoquerAccesCompte(id: string): Promise<boolean> {
  return sql.begin(async (tx) => {
    const maj = await tx<{ id: string }[]>`
      UPDATE enseignants
      SET mot_de_passe = NULL,
          invitation_hash = NULL,
          invitation_expire = NULL
      WHERE id = ${id}
      RETURNING id`;
    if (!maj.length) return false;
    await tx`DELETE FROM passkeys WHERE enseignant_id = ${id}`;
    return true;
  });
}

export async function supprimerCompte(
  id: string,
  adminCourantId: string,
): Promise<{ succes: boolean; message: string }> {
  if (id === adminCourantId) {
    return { succes: false, message: 'Vous ne pouvez pas supprimer votre propre compte.' };
  }
  const autresAdmins = await compterAdminsActifsSauf(id);
  const [cible] = await sql<{ role: Enseignant['role']; actif: boolean }[]>`
    SELECT role, actif FROM enseignants WHERE id = ${id}`;
  if (!cible) return { succes: false, message: 'Compte introuvable.' };
  if (cible.role === 'admin' && cible.actif && autresAdmins === 0) {
    return {
      succes: false,
      message: 'Impossible de supprimer le dernier administrateur actif.',
    };
  }

  await sql`DELETE FROM enseignants WHERE id = ${id}`;
  return { succes: true, message: 'Compte supprimé.' };
}

export type EtudiantEmailResume = {
  id: string;
  nom: string;
  prenom: string;
  annee: number;
  groupe: string;
  email: string | null;
};

export async function getEtudiantsEmails(): Promise<EtudiantEmailResume[]> {
  return sql<EtudiantEmailResume[]>`
    SELECT id, nom, prenom, annee, groupe, email
    FROM etudiants
    ORDER BY annee, nom, prenom`;
}

export async function majEmailEtudiant(
  etudiantId: string,
  email: string | null,
): Promise<{ succes: boolean; message: string }> {
  try {
    const maj = await sql<{ id: string }[]>`
      UPDATE etudiants SET email = ${email} WHERE id = ${etudiantId} RETURNING id`;
    if (!maj.length) return { succes: false, message: 'Étudiant introuvable.' };
    return { succes: true, message: email ? 'Email enregistré.' : 'Email supprimé.' };
  } catch {
    return { succes: false, message: 'Cet email est déjà attribué à un autre étudiant.' };
  }
}
