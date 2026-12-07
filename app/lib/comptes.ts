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

/** L'enseignant à qui appartient ce lien, s'il est encore valide. */
export async function getEnseignantParJeton(jeton: string): Promise<Enseignant | null> {
  const [enseignant] = await sql<Enseignant[]>`
    SELECT id, nom, prenom, email, nom_ics AS "nomIcs", role
    FROM enseignants
    WHERE invitation_hash = ${empreinte(jeton)} AND invitation_expire > now()`;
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
  aMotDePasse: boolean;
  nbPasskeys: number;
  lienEnCours: boolean;
};

export async function getComptes(): Promise<CompteResume[]> {
  return sql<CompteResume[]>`
    SELECT e.id, e.nom, e.prenom, e.email, e.nom_ics AS "nomIcs", e.role,
           e.mot_de_passe IS NOT NULL AS "aMotDePasse",
           (SELECT count(*)::int FROM passkeys p WHERE p.enseignant_id = e.id) AS "nbPasskeys",
           coalesce(e.invitation_expire > now(), false) AS "lienEnCours"
    FROM enseignants e
    ORDER BY e.nom, e.prenom`;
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
