// Enseignants : qui est connecté et ses informations.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).

import { sql } from './db';
import type { Enseignant } from './definitions';

export async function getEnseignantParNomIcs(nomIcs: string): Promise<Enseignant | null> {
  const [enseignant] = await sql<Enseignant[]>`
    SELECT id, nom, prenom, email, nom_ics AS "nomIcs"
    FROM enseignants
    WHERE nom_ics = ${nomIcs}`;
  return enseignant ?? null;
}

/**
 * L'enseignant connecté.
 *
 * PROVISOIRE (en attendant l'étape 3 — connexion) : c'est l'enseignant
 * `ENSEIGNANT_DEMO` du .env (« NOM Prénom » tel que dans l'ICS).
 * En développement, `?prof=NOM Prénom` dans l'URL permet d'en changer.
 */
export async function getEnseignantConnecte(prof?: string): Promise<Enseignant | null> {
  const nomIcs =
    (process.env.NODE_ENV !== 'production' && prof) || process.env.ENSEIGNANT_DEMO;
  return nomIcs ? getEnseignantParNomIcs(nomIcs) : null;
}

/** Tous les enseignants présents dans l'ICS, triés par nom (ex. pour le panneau de test). */
export async function getEnseignants(): Promise<Enseignant[]> {
  return sql<Enseignant[]>`
    SELECT id, nom, prenom, email, nom_ics AS "nomIcs"
    FROM enseignants
    WHERE nom_ics IS NOT NULL
    ORDER BY nom, prenom`;
}
