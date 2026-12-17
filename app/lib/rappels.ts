// Rappels automatiques par email (délai de 48h, intervalle X heures paramétrable).
// À n'utiliser que côté serveur.

import 'server-only';
import { DELAI_JUSTIFICATION_HEURES } from './absences-statuts';
import { sql } from './db';
import type { EtatJustification } from './definitions';
import { envoyerEmail, getFournisseurMail } from './mail';

export type ParametresRappels = {
  intervalleHeures: number;
  actifs: boolean;
  modifieLe: Date;
  modifieParNom: string | null;
};

export type JournalRappel = {
  id: string;
  coursUid: string;
  etudiantNom: string;
  etudiantPrenom: string;
  coursCode: string;
  type: 'rappel_48h' | 'expiration_48h';
  destinataire: string;
  statut: 'envoye' | 'ignore_sans_email' | 'erreur';
  detail: string | null;
  creeLe: Date;
};

export type ResumeExecutionRappels = {
  execute: boolean;
  raison?: string;
  rappelsEnvoyes: number;
  expirationsEnvoyees: number;
  ignoresSansEmail: number;
  erreurs: number;
};

const formateurDateHeure = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  dateStyle: 'full',
  timeStyle: 'short',
});

export async function getParametresRappels(): Promise<ParametresRappels> {
  const [ligne] = await sql<ParametresRappels[]>`
    SELECT
      p.rappel_intervalle_heures AS "intervalleHeures",
      p.rappels_actifs           AS "actifs",
      p.modifie_le               AS "modifieLe",
      CASE
        WHEN e.id IS NOT NULL THEN e.prenom || ' ' || e.nom
        ELSE NULL
      END                        AS "modifieParNom"
    FROM parametres_admin p
    LEFT JOIN enseignants e ON e.id = p.modifie_par
    WHERE p.id = 1`;

  if (ligne) {
    return {
      ...ligne,
      modifieLe: new Date(ligne.modifieLe),
    };
  }

  return {
    intervalleHeures: 12,
    actifs: true,
    modifieLe: new Date(),
    modifieParNom: null,
  };
}

export async function majParametresRappels(params: {
  intervalleHeures: number;
  actifs: boolean;
  adminId: string;
}): Promise<void> {
  await sql`
    INSERT INTO parametres_admin (id, rappel_intervalle_heures, rappels_actifs, modifie_le, modifie_par)
    VALUES (1, ${params.intervalleHeures}, ${params.actifs}, now(), ${params.adminId})
    ON CONFLICT (id) DO UPDATE SET
      rappel_intervalle_heures = EXCLUDED.rappel_intervalle_heures,
      rappels_actifs = EXCLUDED.rappels_actifs,
      modifie_le = now(),
      modifie_par = EXCLUDED.modifie_par`;
}

export async function getJournauxRappels(limite: number = 40): Promise<JournalRappel[]> {
  const lignes = await sql<JournalRappel[]>`
    SELECT
      j.id,
      j.cours_uid   AS "coursUid",
      e.nom         AS "etudiantNom",
      e.prenom      AS "etudiantPrenom",
      a.cours_code  AS "coursCode",
      j.type,
      j.destinataire,
      j.statut,
      j.detail,
      j.cree_le     AS "creeLe"
    FROM journaux_rappels j
    JOIN etudiants e ON e.id = j.etudiant_id
    JOIN appels a ON a.cours_uid = j.cours_uid
    ORDER BY j.cree_le DESC
    LIMIT ${limite}`;

  return lignes.map((l) => ({ ...l, creeLe: new Date(l.creeLe) }));
}

export async function getIndicateursRappels(): Promise<{
  enFenetre48h: number;
  expireesSansMail: number;
  sansEmailActives: number;
}> {
  const [stats] = await sql<{
    enFenetre48h: number;
    expireesSansMail: number;
    sansEmailActives: number;
  }[]>`
    SELECT
      count(*) FILTER (
        WHERE a.cours_debut >= now() - interval '48 hours'
      )::int AS "enFenetre48h",
      count(*) FILTER (
        WHERE a.cours_debut < now() - interval '48 hours'
          AND p.mail_expire_envoye_le IS NULL
      )::int AS "expireesSansMail",
      count(*) FILTER (
        WHERE e.email IS NULL
          AND (a.cours_debut >= now() - interval '48 hours' OR p.mail_expire_envoye_le IS NULL)
      )::int AS "sansEmailActives"
    FROM presences p
    JOIN appels a ON a.cours_uid = p.cours_uid
    JOIN etudiants e ON e.id = p.etudiant_id
    WHERE p.statut = 'absent'
      AND p.etat_justification <> 'justifiee'`;

  return stats ?? { enFenetre48h: 0, expireesSansMail: 0, sansEmailActives: 0 };
}

type AbsenceCandidatSql = {
  coursUid: string;
  coursCode: string;
  coursType: string;
  coursDebut: Date;
  etudiantId: string;
  etudiantNom: string;
  etudiantPrenom: string;
  etudiantEmail: string | null;
  etatStocke: EtatJustification;
  dernierRappelLe: Date | null;
  nbRappels: number;
};

function construireMailRappel48h(c: AbsenceCandidatSql, dateLimite: Date) {
  const dateCours = formateurDateHeure.format(new Date(c.coursDebut));
  const limiteStr = formateurDateHeure.format(dateLimite);
  const sujet = `[IUT MMI] Rappel : justification d'absence requise (${c.coursCode})`;
  const texte = [
    `Bonjour ${c.etudiantPrenom} ${c.etudiantNom},`,
    '',
    `Vous avez été enregistré(e) absent(e) au cours ${c.coursCode} (${c.coursType}) du ${dateCours}.`,
    `Vous disposez de ${DELAI_JUSTIFICATION_HEURES} heures pour justifier cette absence (jusqu'au ${limiteStr}).`,
    `Passé ce délai, votre absence ne sera plus justifiable.`,
    '',
    `Merci de transmettre votre justificatif à l'administration dans les plus brefs délais.`,
  ].join('\n');

  return { sujet, texte };
}

function construireMailExpiration48h(c: AbsenceCandidatSql) {
  const dateCours = formateurDateHeure.format(new Date(c.coursDebut));
  const sujet = `[IUT MMI] Délai de 48h dépassé : absence non justifiable (${c.coursCode})`;
  const texte = [
    `Bonjour ${c.etudiantPrenom} ${c.etudiantNom},`,
    '',
    `Le délai de ${DELAI_JUSTIFICATION_HEURES} heures pour justifier votre absence au cours ${c.coursCode} (${c.coursType}) du ${dateCours} est désormais dépassé.`,
    `Cette absence n'est plus justifiable et reste enregistrée comme « non justifiée ».`,
  ].join('\n');

  return { sujet, texte };
}

async function enregistrerJournal(params: {
  coursUid: string;
  etudiantId: string;
  type: 'rappel_48h' | 'expiration_48h';
  destinataire: string;
  statut: 'envoye' | 'ignore_sans_email' | 'erreur';
  detail?: string;
}) {
  await sql`
    INSERT INTO journaux_rappels ${sql({
      cours_uid: params.coursUid,
      etudiant_id: params.etudiantId,
      type: params.type,
      destinataire: params.destinataire,
      statut: params.statut,
      detail: params.detail ?? null,
    })}`;
}

/**
 * Traite les rappels automatiques (< 48h toutes les X heures) et les notifications
 * de dépassement des 48h (> 48h : passage en non justifiée + mail d'expiration).
 */
export async function executerRappelsAutomatiques(
  options: { forcer?: boolean } = {},
): Promise<ResumeExecutionRappels> {
  const parametres = await getParametresRappels();
  if (!parametres.actifs && !options.forcer) {
    return {
      execute: false,
      raison: 'Rappels automatiques désactivés dans les paramètres admin.',
      rappelsEnvoyes: 0,
      expirationsEnvoyees: 0,
      ignoresSansEmail: 0,
      erreurs: 0,
    };
  }

  const serviceMailPret = getFournisseurMail() !== 'aucun';
  let rappelsEnvoyes = 0;
  let expirationsEnvoyees = 0;
  let ignoresSansEmail = 0;
  let erreurs = 0;

  // 1. Absences > 48h : bascule éventuelle 'en_attente' -> 'non_justifiee' + envoi mail expiration.
  const expirees = await sql<AbsenceCandidatSql[]>`
    SELECT
      p.cours_uid         AS "coursUid",
      a.cours_code        AS "coursCode",
      a.cours_type        AS "coursType",
      a.cours_debut       AS "coursDebut",
      e.id                AS "etudiantId",
      e.nom               AS "etudiantNom",
      e.prenom            AS "etudiantPrenom",
      e.email             AS "etudiantEmail",
      p.etat_justification AS "etatStocke",
      p.dernier_rappel_le AS "dernierRappelLe",
      p.nb_rappels        AS "nbRappels"
    FROM presences p
    JOIN appels a ON a.cours_uid = p.cours_uid
    JOIN etudiants e ON e.id = p.etudiant_id
    WHERE p.statut = 'absent'
      AND p.etat_justification <> 'justifiee'
      AND a.cours_debut < now() - interval '48 hours'
      AND p.mail_expire_envoye_le IS NULL`;

  for (const absence of expirees) {
    if (absence.etatStocke === 'en_attente') {
      await sql.begin(async (tx) => {
        await tx`
          UPDATE presences
          SET etat_justification = 'non_justifiee',
              modifie_le = now(),
              modifie_par = NULL
          WHERE cours_uid = ${absence.coursUid} AND etudiant_id = ${absence.etudiantId}`;

        await tx`
          INSERT INTO presences_historique ${tx({
            cours_uid: absence.coursUid,
            etudiant_id: absence.etudiantId,
            action: 'changement_etat',
            ancien_etat: 'en_attente',
            nouvel_etat: 'non_justifiee',
            texte: 'Délai de 48h dépassé : passage automatique en non justifiée.',
            auteur_id: null,
          })}`;
      });
    }

    if (!absence.etudiantEmail) {
      await sql`
        UPDATE presences
        SET mail_expire_envoye_le = now()
        WHERE cours_uid = ${absence.coursUid} AND etudiant_id = ${absence.etudiantId}`;
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'expiration_48h',
        destinataire: '(aucun email)',
        statut: 'ignore_sans_email',
        detail: 'Adresse email étudiant manquante.',
      });
      ignoresSansEmail++;
      continue;
    }

    if (!serviceMailPret) {
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'expiration_48h',
        destinataire: absence.etudiantEmail,
        statut: 'erreur',
        detail: 'Service mail non configuré.',
      });
      erreurs++;
      continue;
    }

    try {
      const contenu = construireMailExpiration48h(absence);
      await envoyerEmail({
        destinataire: absence.etudiantEmail,
        sujet: contenu.sujet,
        texte: contenu.texte,
      });
      await sql`
        UPDATE presences
        SET mail_expire_envoye_le = now()
        WHERE cours_uid = ${absence.coursUid} AND etudiant_id = ${absence.etudiantId}`;
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'expiration_48h',
        destinataire: absence.etudiantEmail,
        statut: 'envoye',
      });
      expirationsEnvoyees++;
    } catch (erreur) {
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'expiration_48h',
        destinataire: absence.etudiantEmail,
        statut: 'erreur',
        detail: erreur instanceof Error ? erreur.message : 'Erreur inconnue',
      });
      erreurs++;
    }
  }

  // 2. Absences < 48h : rappel toutes les X heures.
  const intervalleSql = `${parametres.intervalleHeures} hours`;
  const aRappeler = await sql<AbsenceCandidatSql[]>`
    SELECT
      p.cours_uid         AS "coursUid",
      a.cours_code        AS "coursCode",
      a.cours_type        AS "coursType",
      a.cours_debut       AS "coursDebut",
      e.id                AS "etudiantId",
      e.nom               AS "etudiantNom",
      e.prenom            AS "etudiantPrenom",
      e.email             AS "etudiantEmail",
      p.etat_justification AS "etatStocke",
      p.dernier_rappel_le AS "dernierRappelLe",
      p.nb_rappels        AS "nbRappels"
    FROM presences p
    JOIN appels a ON a.cours_uid = p.cours_uid
    JOIN etudiants e ON e.id = p.etudiant_id
    WHERE p.statut = 'absent'
      AND p.etat_justification <> 'justifiee'
      AND a.cours_debut <= now()
      AND a.cours_debut >= now() - interval '48 hours'
      AND (
        p.dernier_rappel_le IS NULL
        OR p.dernier_rappel_le <= now() - ${intervalleSql}::interval
      )`;

  for (const absence of aRappeler) {
    if (!absence.etudiantEmail) {
      // On marque dernier_rappel_le pour ne pas saturer le journal si l'email reste absent.
      await sql`
        UPDATE presences
        SET dernier_rappel_le = now()
        WHERE cours_uid = ${absence.coursUid} AND etudiant_id = ${absence.etudiantId}`;
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'rappel_48h',
        destinataire: '(aucun email)',
        statut: 'ignore_sans_email',
        detail: 'Adresse email étudiant manquante.',
      });
      ignoresSansEmail++;
      continue;
    }

    if (!serviceMailPret) {
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'rappel_48h',
        destinataire: absence.etudiantEmail,
        statut: 'erreur',
        detail: 'Service mail non configuré.',
      });
      erreurs++;
      continue;
    }

    try {
      const dateLimite = new Date(
        new Date(absence.coursDebut).getTime() + DELAI_JUSTIFICATION_HEURES * 60 * 60 * 1000,
      );
      const contenu = construireMailRappel48h(absence, dateLimite);
      await envoyerEmail({
        destinataire: absence.etudiantEmail,
        sujet: contenu.sujet,
        texte: contenu.texte,
      });
      await sql`
        UPDATE presences
        SET dernier_rappel_le = now(),
            nb_rappels = nb_rappels + 1
        WHERE cours_uid = ${absence.coursUid} AND etudiant_id = ${absence.etudiantId}`;
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'rappel_48h',
        destinataire: absence.etudiantEmail,
        statut: 'envoye',
      });
      rappelsEnvoyes++;
    } catch (erreur) {
      await enregistrerJournal({
        coursUid: absence.coursUid,
        etudiantId: absence.etudiantId,
        type: 'rappel_48h',
        destinataire: absence.etudiantEmail,
        statut: 'erreur',
        detail: erreur instanceof Error ? erreur.message : 'Erreur inconnue',
      });
      erreurs++;
    }
  }

  return {
    execute: true,
    rappelsEnvoyes,
    expirationsEnvoyees,
    ignoresSansEmail,
    erreurs,
  };
}
