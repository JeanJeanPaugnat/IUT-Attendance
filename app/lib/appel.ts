// Données de l'appel : le cours actuel d'un enseignant, ses élèves et l'appel déjà saisi.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).

import { getCoursActuel, type CoursActuel } from './calendar';
import { sql } from './db';
import type { Cours, Etudiant, StatutPresence } from './definitions';

export type EleveAppel = Pick<Etudiant, 'id' | 'nom' | 'prenom' | 'groupe' | 'alternant'>;

/**
 * Retards et absences enregistrés (id élève -> statut).
 * Un élève absent de cet objet était présent (seules les exceptions sont stockées).
 */
export type Presences = Record<string, StatutPresence>;

/** L'appel d'un cours : déjà fait ou non, et ses exceptions. */
export type Appel = { fait: boolean; presences: Presences };

export type CoursAvecEleves = CoursActuel & { eleves: EleveAppel[]; appel: Appel };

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

/** L'appel enregistré pour un cours (une seule requête : l'appel + ses exceptions). */
export async function getAppel(coursUid: string): Promise<Appel> {
  const lignes = await sql<{ etudiant_id: string | null; statut: StatutPresence | null }[]>`
    SELECT p.etudiant_id, p.statut
    FROM appels a
    LEFT JOIN presences p USING (cours_uid)
    WHERE a.cours_uid = ${coursUid}`;
  const presences: Presences = {};
  for (const l of lignes) if (l.etudiant_id && l.statut) presences[l.etudiant_id] = l.statut;
  return { fait: lignes.length > 0, presences };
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

  const [eleves, appel] = await Promise.all([
    getElevesDuCours(actuel.cours),
    getAppel(actuel.cours.uid),
  ]);
  return { ...actuel, eleves, appel };
}
