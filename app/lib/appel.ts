// Données de l'appel : le cours actuel d'un enseignant, ses élèves et l'appel déjà saisi.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).

import { getCoursActuel, type CoursActuel } from './calendar';
import { sql } from './db';
import type { Cours, Etudiant, StatutPresence } from './definitions';

export type EleveAppel = Pick<Etudiant, 'id' | 'nom' | 'prenom' | 'groupe' | 'alternant'>;

/** Statut déjà enregistré de chaque élève (id -> statut). Vide si l'appel n'a pas été fait. */
export type Presences = Record<string, StatutPresence>;

export type CoursAvecEleves = CoursActuel & { eleves: EleveAppel[]; presences: Presences };

/** Les élèves concernés par un cours. Pas de groupe dans l'ICS = toute la promo (CM). */
export async function getElevesDuCours(cours: Pick<Cours, 'annee' | 'groupes'>): Promise<EleveAppel[]> {
  return cours.groupes.length
    ? sql<EleveAppel[]>`
        SELECT id, nom, prenom, groupe, alternant
        FROM etudiants
        WHERE annee = ${cours.annee} AND groupe = ANY(${cours.groupes})
        ORDER BY nom, prenom`
    : sql<EleveAppel[]>`
        SELECT id, nom, prenom, groupe, alternant
        FROM etudiants
        WHERE annee = ${cours.annee}
        ORDER BY nom, prenom`;
}

/** L'appel déjà enregistré pour un cours. */
export async function getPresences(coursUid: string): Promise<Presences> {
  const lignes = await sql<{ etudiant_id: string; statut: StatutPresence }[]>`
    SELECT etudiant_id, statut FROM presences WHERE cours_uid = ${coursUid}`;
  return Object.fromEntries(lignes.map((l) => [l.etudiant_id, l.statut]));
}

/**
 * Le cours à mettre en avant pour un enseignant (« NOM Prénom » de l'ICS)
 * avec ses élèves et l'appel déjà saisi, ou null s'il n'a plus de cours aujourd'hui.
 */
export async function getCoursAvecEleves(
  nomIcs: string,
  maintenant: Date = new Date(),
): Promise<CoursAvecEleves | null> {
  const actuel = await getCoursActuel(nomIcs, maintenant);
  if (!actuel) return null;

  const [eleves, presences] = await Promise.all([
    getElevesDuCours(actuel.cours),
    getPresences(actuel.cours.uid),
  ]);
  return { ...actuel, eleves, presences };
}
