// Étudiants : connexion simplifiée et compte connecté.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).

import { cache } from 'react';
import { auth } from '@/auth';
import { sql } from './db';
import type { Etudiant } from './definitions';

const COLONNES = sql`id, nom, prenom, email, annee, groupe, alternant`;

/**
 * Retrouve un étudiant par son nom et son prénom (majuscules ignorées, accents compris).
 * VERSION DE TEST : aucun secret, n'importe qui peut se connecter au nom d'un autre.
 */
export async function trouverEtudiant(nom: string, prenom: string): Promise<Etudiant | null> {
  const etudiants = await sql<Etudiant[]>`
    SELECT ${COLONNES} FROM etudiants
    WHERE lower(nom) = lower(${nom}) AND lower(prenom) = lower(${prenom})`;
  // Deux homonymes dans deux promos : impossible de savoir lequel, on refuse.
  return etudiants.length === 1 ? etudiants[0] : null;
}

export async function getEtudiantParId(id: string): Promise<Etudiant | null> {
  const [etudiant] = await sql<Etudiant[]>`SELECT ${COLONNES} FROM etudiants WHERE id = ${id}`;
  return etudiant ?? null;
}

/** L'étudiant connecté (session NextAuth au profil « etudiant »), ou null. */
export const getEtudiantConnecte = cache(async function getEtudiantConnecte(): Promise<Etudiant | null> {
  const utilisateur = (await auth())?.user;
  if (utilisateur?.profil !== 'etudiant' || !utilisateur.id) return null;
  return getEtudiantParId(utilisateur.id);
});
