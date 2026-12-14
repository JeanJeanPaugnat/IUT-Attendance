// Heures d'autonomie : appel sans enseignant, par QR code.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).
//
// Déroulé :
//  1. Chaque élève affiche SON QR sur l'accueil (/etudiant). Il contient son identité,
//     signée et datée, et change toutes les 10 s : une capture d'écran envoyée à un
//     camarade ne sert plus à rien quelques secondes plus tard.
//  2. Un élève du groupe ouvre le scanner (/etudiant/scanner/<uid>) : la séance s'ouvre,
//     tout le groupe est noté absent, sauf lui.
//  3. Il scanne les téléphones un par un et voit le nom et la photo de chacun :
//     l'absence est retirée (ou devient un retard après 15 min).

import { createHmac, timingSafeEqual } from 'node:crypto';
import { headers } from 'next/headers';
import { getCoursDuJour, OUVERTURE_AVANT_MS, type CoursActuel } from './calendar';
import { sql } from './db';
import type { Cours, Etudiant, StatutPresence } from './definitions';
import { estCompteDeTest } from './mode-test';

/** Le QR d'un élève change à ce rythme. */
export const ROTATION_QR_MS = 10 * 1000;
/** Un QR scanné plus vieux que ça est refusé (rotation + marge réseau). */
export const VALIDITE_QR_MS = 20 * 1000;
/** Au-delà, un scan compte comme un retard. */
const RETARD_APRES_MS = 15 * 60 * 1000;

type CoursSeance = Pick<Cours, 'uid' | 'code' | 'type' | 'annee' | 'groupes' | 'debut' | 'fin'>;

// ------------------------------------------------------------------
// Créneaux
// ------------------------------------------------------------------

export function estAutonomie(cours: Cours): boolean {
  return !cours.annule && cours.type === 'Autonomie';
}

/** L'élève fait partie du public du cours (pas de groupe dans l'ICS = toute la promo). */
export function concerne(cours: Cours, etudiant: Pick<Etudiant, 'annee' | 'groupe'>): boolean {
  if (cours.annee !== etudiant.annee) return false;
  return !cours.groupes.length || (!!etudiant.groupe && cours.groupes.includes(etudiant.groupe));
}

/**
 * On ne pointe que pendant le créneau (ouvert 15 min avant le début).
 * Un compte de test (voir mode-test.ts) peut pointer à n'importe quelle heure.
 */
export function estOuvert(
  cours: Cours,
  etudiant: Pick<Etudiant, 'email' | 'prenom' | 'nom'>,
  maintenant: Date = new Date(),
): boolean {
  if (estCompteDeTest(etudiant)) return true;
  const t = maintenant.getTime();
  return cours.debut.getTime() - OUVERTURE_AVANT_MS <= t && t < cours.fin.getTime();
}

/** L'heure d'autonomie en cours pour un élève, sinon la prochaine de la journée, sinon null. */
export async function getAutonomieActuelle(
  etudiant: Pick<Etudiant, 'annee' | 'groupe'>,
  maintenant: Date = new Date(),
): Promise<CoursActuel | null> {
  const cours = (await getCoursDuJour(maintenant, etudiant.annee)).filter(
    (c) => estAutonomie(c) && concerne(c, etudiant),
  );
  const t = maintenant.getTime();

  const actuel = cours.find((c) => c.debut.getTime() - OUVERTURE_AVANT_MS <= t && t < c.fin.getTime());
  if (actuel) return { cours: actuel, statut: 'en-cours' };

  const prochain = cours.find((c) => c.debut.getTime() > t);
  return prochain ? { cours: prochain, statut: 'a-venir' } : null;
}

// ------------------------------------------------------------------
// Jeton du QR : « <cours + élève + date d'émission en base64url>.<signature HMAC> »
// ------------------------------------------------------------------

function signer(contenu: string): string {
  return createHmac('sha256', process.env.AUTH_SECRET!).update(`autonomie:${contenu}`).digest('base64url');
}

export function creerJeton(coursUid: string, etudiantId: string): string {
  const contenu = Buffer.from(JSON.stringify([coursUid, etudiantId, Date.now()])).toString('base64url');
  return `${contenu}.${signer(contenu)}`;
}

export type JetonLu = { coursUid: string; etudiantId: string; age: number };

/** Le cours et l'élève du jeton, et son âge en ms, ou null si le jeton est faux ou modifié. */
export function lireJeton(jeton: string): JetonLu | null {
  const [contenu, signature] = jeton.split('.');
  if (!contenu || !signature) return null;

  const attendue = Buffer.from(signer(contenu));
  const recue = Buffer.from(signature);
  if (attendue.length !== recue.length || !timingSafeEqual(attendue, recue)) return null;

  const [coursUid, etudiantId, emisLe]: unknown[] = JSON.parse(Buffer.from(contenu, 'base64url').toString());
  if (typeof coursUid !== 'string' || typeof etudiantId !== 'string' || typeof emisLe !== 'number') return null;
  return { coursUid, etudiantId, age: Date.now() - emisLe };
}

// ------------------------------------------------------------------
// Réseau de l'IUT
// ------------------------------------------------------------------

/**
 * Le téléphone est-il sur le Wi-Fi de l'IUT (eduroam) ?
 * `AUTONOMIE_RESEAUX` = débuts d'adresses IP autorisés, séparés par des virgules
 * (ex. « 164.81.,2001:660:6101: »). Vide = pas de contrôle.
 * L'IP vient de `x-forwarded-for`, fiable seulement derrière un hébergeur qui le réécrit (Vercel).
 */
export async function estSurLeReseauIut(): Promise<boolean> {
  const prefixes = (process.env.AUTONOMIE_RESEAUX ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!prefixes.length) return true;

  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? '';
  return prefixes.some((prefixe) => ip.startsWith(prefixe));
}

// ------------------------------------------------------------------
// Séance et pointage en base
// ------------------------------------------------------------------

function filtreGroupes(cours: Pick<Cours, 'groupes'>) {
  return cours.groupes.length ? sql`AND e.groupe = ANY(${cours.groupes})` : sql``;
}

/**
 * Ouvre la séance si ce n'est pas déjà fait : 1 ligne dans `appels` et tout le groupe absent
 * (une seule requête, donc tout ou rien). Puis pointe l'élève qui scanne.
 */
export async function ouvrirSeance(cours: CoursSeance, etudiantId: string): Promise<void> {
  const appel = {
    cours_uid: cours.uid,
    cours_code: cours.code,
    cours_type: cours.type,
    cours_debut: cours.debut,
    ouvert_par: etudiantId,
  };
  await sql`
    WITH appel AS (
      INSERT INTO appels ${sql(appel)}
      ON CONFLICT (cours_uid) DO NOTHING
      RETURNING cours_uid
    )
    INSERT INTO presences (cours_uid, etudiant_id, statut)
    SELECT appel.cours_uid, e.id, 'absent'
    FROM appel, etudiants e
    WHERE e.annee = ${cours.annee} ${filtreGroupes(cours)}`;
  await pointer(cours, etudiantId);
}

/** Retire l'absence d'un élève (retard après 15 min). Un statut déjà meilleur n'est pas touché. */
export async function pointer(cours: CoursSeance, etudiantId: string): Promise<void> {
  const enRetard = Date.now() > cours.debut.getTime() + RETARD_APRES_MS;
  if (enRetard) {
    await sql`
      UPDATE presences SET statut = 'retard'
      WHERE cours_uid = ${cours.uid} AND etudiant_id = ${etudiantId} AND statut = 'absent'`;
  } else {
    await sql`
      DELETE FROM presences
      WHERE cours_uid = ${cours.uid} AND etudiant_id = ${etudiantId} AND statut = 'absent'`;
  }
}

/** Le statut d'un élève pour une séance, ou null si personne ne l'a encore ouverte. */
export async function getStatut(coursUid: string, etudiantId: string): Promise<StatutPresence | null> {
  const [ligne] = await sql<{ statut: StatutPresence | null }[]>`
    SELECT p.statut
    FROM appels a
    LEFT JOIN presences p ON p.cours_uid = a.cours_uid AND p.etudiant_id = ${etudiantId}
    WHERE a.cours_uid = ${coursUid}`;
  if (!ligne) return null;
  return ligne.statut ?? 'present';
}

/** Combien d'élèves du groupe ont déjà pointé (affiché sur le scanner). */
export async function compterPresents(cours: CoursSeance): Promise<{ presents: number; total: number }> {
  const [compte] = await sql<{ presents: number; total: number }[]>`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE p.statut IS DISTINCT FROM 'absent')::int AS presents
    FROM etudiants e
    LEFT JOIN presences p ON p.cours_uid = ${cours.uid} AND p.etudiant_id = e.id
    WHERE e.annee = ${cours.annee} ${filtreGroupes(cours)}`;
  return compte;
}
