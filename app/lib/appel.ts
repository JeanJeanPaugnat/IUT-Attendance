// Données de l'appel : le cours actuel d'un enseignant, ses élèves et l'appel déjà saisi.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).

import { getCoursActuel, type CoursActuel } from './calendar';
import { sql } from './db';
import { BUCKET_PHOTOS } from './photos';
import type { Cours, Etudiant, StatutPresence } from './definitions';

export type EleveAppel = Pick<Etudiant, 'id' | 'nom' | 'prenom' | 'groupe' | 'alternant'> & {
  /** Une photo existe dans le bucket privé (affichée via /photos/<id>). */
  aPhoto: boolean;
};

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
  return sql<EleveAppel[]>`
    SELECT e.id, e.nom, e.prenom, e.groupe, e.alternant,
      EXISTS (
        SELECT 1 FROM storage.objects o
        WHERE o.bucket_id = ${BUCKET_PHOTOS} AND o.name LIKE e.id || '.%'
      ) AS "aPhoto"
    FROM etudiants e
    WHERE e.annee = ${cours.annee}
      ${cours.groupes.length ? sql`AND e.groupe = ANY(${cours.groupes})` : sql``}
    ORDER BY e.nom, e.prenom`;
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
  nomIcs: string | null,
  maintenant: Date = new Date(),
): Promise<CoursAvecEleves | null> {
  if (!nomIcs) return null;
  const actuel = await getCoursActuel(nomIcs, maintenant);
  if (!actuel) return null;

  const [eleves, appel] = await Promise.all([
    getElevesDuCours(actuel.cours),
    getAppel(actuel.cours.uid),
  ]);
  return { ...actuel, eleves, appel };
}
