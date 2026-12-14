// Enseignants : qui est connecté et ses informations.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).

import { cache } from 'react';
import { auth } from '@/auth';
import { sql } from './db';
import type { Enseignant } from './definitions';

export async function getEnseignantParNomIcs(nomIcs: string): Promise<Enseignant | null> {
  const [enseignant] = await sql<Enseignant[]>`
    SELECT id, nom, prenom, email, nom_ics AS "nomIcs", role
    FROM enseignants
    WHERE nom_ics = ${nomIcs}`;
  return enseignant ?? null;
}

/**
 * Le compte réellement connecté (session NextAuth), ou null.
 * `cache` : une seule requête par rendu, même si plusieurs composants l'appellent.
 */
export const getCompteConnecte = cache(async function getCompteConnecte(): Promise<Enseignant | null> {
  const id = (await auth())?.user?.id;
  if (!id) return null;
  const [enseignant] = await sql<Enseignant[]>`
    SELECT id, nom, prenom, email, nom_ics AS "nomIcs", role
    FROM enseignants
    WHERE id = ${id}`;
  return enseignant ?? null;
});

/**
 * Le mode test (choix du prof et de l'heure) :
 *  - en développement : tout admin ;
 *  - en production : seulement les emails listés dans COMPTES_MODE_TEST (séparés par des virgules).
 */
export function peutTester(compte: Enseignant | null): boolean {
  if (!compte) return false;
  if (process.env.NODE_ENV !== 'production') return compte.role === 'admin';
  const autorises = (process.env.COMPTES_MODE_TEST ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase());
  return autorises.includes(compte.email.toLowerCase());
}

/**
 * L'enseignant dont on affiche les cours : le compte connecté,
 * ou, en mode test (admin en développement), celui choisi via `?prof=NOM Prénom`.
 */
export async function getEnseignantAffiche(prof?: string): Promise<Enseignant | null> {
  const compte = await getCompteConnecte();
  if (prof && peutTester(compte)) return getEnseignantParNomIcs(prof);
  return compte;
}

/** Tous les enseignants présents dans l'ICS, triés par nom (ex. pour le panneau de test). */
export async function getEnseignants(): Promise<Enseignant[]> {
  return sql<Enseignant[]>`
    SELECT id, nom, prenom, email, nom_ics AS "nomIcs", role
    FROM enseignants
    WHERE nom_ics IS NOT NULL
    ORDER BY nom, prenom`;
}
