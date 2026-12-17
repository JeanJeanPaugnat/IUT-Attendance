// Gestion administrative des absences, historique horodaté et export CSV.
// À n'utiliser que côté serveur.

import 'server-only';
import { randomUUID } from 'node:crypto';
import { getCours } from './calendar';
import { sql } from './db';
import type { Annee, EtatAbsenceEffectif, EtatJustification, TypeCours } from './definitions';
import {
  calculerEtatEffectif,
  calculerSemestre,
  estDansDelai48h,
  libelleEtatEffectif,
} from './absences-statuts';

export type FiltresAbsences = {
  /** '' | 'A1' | 'A2' | 'A3' | 'S1'..'S6' */
  periode?: string;
  nom?: string;
  ressource?: string;
  /** '' | EtatAbsenceEffectif */
  etat?: string;
};

export type HistoriqueAbsenceItem = {
  id: string;
  action: 'ajout' | 'changement_etat';
  ancienEtat: string | null;
  nouvelEtat: string;
  texte: string;
  auteurNom: string | null;
  creeLe: Date;
};

export type AbsenceAdmin = {
  coursUid: string;
  coursCode: string;
  coursType: string;
  coursDebut: Date;
  etudiantId: string;
  etudiantNom: string;
  etudiantPrenom: string;
  etudiantEmail: string | null;
  etudiantAnnee: Annee;
  etudiantGroupe: string;
  semestre: string;
  etatStocke: EtatJustification;
  etatEffectif: EtatAbsenceEffectif;
  motifJustification: string | null;
  creeLe: Date;
  modifieLe: Date | null;
  modifieParNom: string | null;
  historique: HistoriqueAbsenceItem[];
};

export type StatsAbsences = {
  total: number;
  nonJustifiees: number;
  enAttente: number;
  expirees: number;
  justifiees: number;
};

type LigneAbsenceSql = {
  coursUid: string;
  coursCode: string;
  coursType: string;
  coursDebut: Date;
  etudiantId: string;
  etudiantNom: string;
  etudiantPrenom: string;
  etudiantEmail: string | null;
  etudiantAnnee: Annee;
  etudiantGroupe: string;
  etatStocke: EtatJustification;
  motifJustification: string | null;
  creeLe: Date;
  modifieLe: Date | null;
  modifieParNom: string | null;
};

type LigneHistoriqueSql = {
  id: string;
  coursUid: string;
  etudiantId: string;
  action: 'ajout' | 'changement_etat';
  ancienEtat: string | null;
  nouvelEtat: string;
  texte: string;
  auteurNom: string | null;
  creeLe: Date;
};

function normaliserRecherche(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

export async function getAbsencesAdmin(filtres: FiltresAbsences = {}): Promise<{
  absences: AbsenceAdmin[];
  ressources: string[];
  stats: StatsAbsences;
}> {
  const maintenant = new Date();

  const [lignes, ressourcesRows, historiquesRows] = await Promise.all([
    sql<LigneAbsenceSql[]>`
      SELECT
        p.cours_uid            AS "coursUid",
        a.cours_code           AS "coursCode",
        a.cours_type           AS "coursType",
        a.cours_debut          AS "coursDebut",
        e.id                   AS "etudiantId",
        e.nom                  AS "etudiantNom",
        e.prenom               AS "etudiantPrenom",
        e.email                AS "etudiantEmail",
        e.annee                AS "etudiantAnnee",
        e.groupe               AS "etudiantGroupe",
        p.etat_justification   AS "etatStocke",
        p.motif_justification  AS "motifJustification",
        p.cree_le              AS "creeLe",
        p.modifie_le           AS "modifieLe",
        CASE
          WHEN m.id IS NOT NULL THEN m.prenom || ' ' || m.nom
          ELSE NULL
        END                    AS "modifieParNom"
      FROM presences p
      JOIN appels a ON a.cours_uid = p.cours_uid
      JOIN etudiants e ON e.id = p.etudiant_id
      LEFT JOIN enseignants m ON m.id = p.modifie_par
      WHERE p.statut = 'absent'
      ORDER BY a.cours_debut DESC, e.nom ASC, e.prenom ASC`,
    sql<{ coursCode: string }[]>`
      SELECT DISTINCT a.cours_code AS "coursCode"
      FROM presences p
      JOIN appels a ON a.cours_uid = p.cours_uid
      WHERE p.statut = 'absent'
      ORDER BY a.cours_code ASC`,
    sql<LigneHistoriqueSql[]>`
      SELECT
        h.id,
        h.cours_uid    AS "coursUid",
        h.etudiant_id  AS "etudiantId",
        h.action,
        h.ancien_etat  AS "ancienEtat",
        h.nouvel_etat  AS "nouvelEtat",
        h.texte,
        CASE
          WHEN ens.id IS NOT NULL THEN ens.prenom || ' ' || ens.nom
          ELSE 'Système'
        END            AS "auteurNom",
        h.cree_le      AS "creeLe"
      FROM presences_historique h
      LEFT JOIN enseignants ens ON ens.id = h.auteur_id
      ORDER BY h.cree_le DESC`,
  ]);

  const historiqueMap = new Map<string, HistoriqueAbsenceItem[]>();
  for (const h of historiquesRows) {
    const cle = `${h.coursUid}::${h.etudiantId}`;
    const liste = historiqueMap.get(cle) ?? [];
    liste.push({
      id: h.id,
      action: h.action,
      ancienEtat: h.ancienEtat,
      nouvelEtat: h.nouvelEtat,
      texte: h.texte,
      auteurNom: h.auteurNom,
      creeLe: new Date(h.creeLe),
    });
    historiqueMap.set(cle, liste);
  }

  const toutes: AbsenceAdmin[] = lignes.map((l) => {
    const coursDebut = new Date(l.coursDebut);
    const semestre = calculerSemestre(l.etudiantAnnee, l.coursCode, coursDebut);
    const etatEffectif = calculerEtatEffectif(l.etatStocke, coursDebut, maintenant);
    return {
      coursUid: l.coursUid,
      coursCode: l.coursCode,
      coursType: l.coursType,
      coursDebut,
      etudiantId: l.etudiantId,
      etudiantNom: l.etudiantNom,
      etudiantPrenom: l.etudiantPrenom,
      etudiantEmail: l.etudiantEmail,
      etudiantAnnee: l.etudiantAnnee,
      etudiantGroupe: l.etudiantGroupe,
      semestre,
      etatStocke: l.etatStocke,
      etatEffectif,
      motifJustification: l.motifJustification,
      creeLe: new Date(l.creeLe),
      modifieLe: l.modifieLe ? new Date(l.modifieLe) : null,
      modifieParNom: l.modifieParNom,
      historique: historiqueMap.get(`${l.coursUid}::${l.etudiantId}`) ?? [],
    };
  });

  const periode = filtres.periode?.trim() ?? '';
  const nomRecherche = normaliserRecherche(filtres.nom ?? '');
  const ressource = filtres.ressource?.trim() ?? '';
  const etatFiltre = filtres.etat?.trim() ?? '';

  const filtrees = toutes.filter((a) => {
    if (periode) {
      if (periode.startsWith('A')) {
        if (`A${a.etudiantAnnee}` !== periode) return false;
      } else if (periode.startsWith('S')) {
        if (a.semestre !== periode) return false;
      }
    }
    if (nomRecherche) {
      const complet = normaliserRecherche(`${a.etudiantPrenom} ${a.etudiantNom} ${a.etudiantNom} ${a.etudiantPrenom}`);
      if (!complet.includes(nomRecherche)) return false;
    }
    if (ressource && a.coursCode !== ressource) return false;
    if (etatFiltre && a.etatEffectif !== etatFiltre) return false;
    return true;
  });

  const stats: StatsAbsences = {
    total: filtrees.length,
    nonJustifiees: filtrees.filter((a) => a.etatEffectif === 'non_justifiee').length,
    enAttente: filtrees.filter((a) => a.etatEffectif === 'en_attente').length,
    expirees: filtrees.filter((a) => a.etatEffectif === 'non_justifiee_expiree').length,
    justifiees: filtrees.filter((a) => a.etatEffectif === 'justifiee').length,
  };

  return {
    absences: filtrees,
    ressources: ressourcesRows.map((r) => r.coursCode),
    stats,
  };
}

export type EtudiantOption = {
  id: string;
  nom: string;
  prenom: string;
  annee: Annee;
  groupe: string;
};

export async function getEtudiantsPourAjout(): Promise<EtudiantOption[]> {
  return sql<EtudiantOption[]>`
    SELECT id, nom, prenom, annee, groupe
    FROM etudiants
    ORDER BY annee ASC, nom ASC, prenom ASC`;
}

export type CoursOption = {
  uid: string;
  code: string;
  type: string;
  debut: string;
  annee: Annee | null;
};

/** Cours récents issus des appels en base et de l'ICS pour faciliter l'ajout manuel d'une absence. */
export async function getCoursPourAjout(): Promise<CoursOption[]> {
  const [appelsDb, coursIcs] = await Promise.all([
    sql<{ uid: string; code: string; type: string; debut: Date }[]>`
      SELECT cours_uid AS uid, cours_code AS code, cours_type AS type, cours_debut AS debut
      FROM appels
      ORDER BY cours_debut DESC
      LIMIT 150`,
    getCours().catch(() => []),
  ]);

  const vus = new Map<string, CoursOption>();
  for (const a of appelsDb) {
    vus.set(a.uid, {
      uid: a.uid,
      code: a.code,
      type: a.type,
      debut: new Date(a.debut).toISOString(),
      annee: null,
    });
  }

  const maintenantMs = Date.now();
  const fenetrePasseMs = 30 * 24 * 60 * 60 * 1000;
  for (const c of coursIcs) {
    const t = c.debut.getTime();
    if (t > maintenantMs || maintenantMs - t > fenetrePasseMs || c.annule) continue;
    if (!vus.has(c.uid)) {
      vus.set(c.uid, {
        uid: c.uid,
        code: c.code,
        type: c.type,
        debut: c.debut.toISOString(),
        annee: c.annee,
      });
    }
  }

  return [...vus.values()].sort((a, b) => b.debut.localeCompare(a.debut)).slice(0, 150);
}

export async function changerEtatAbsence(params: {
  coursUid: string;
  etudiantId: string;
  nouvelEtat: EtatJustification;
  texte: string;
  adminId: string;
}): Promise<{ succes: boolean; message: string }> {
  const { coursUid, etudiantId, nouvelEtat, texte, adminId } = params;

  const [courante] = await sql<{ etatStocke: EtatJustification; coursDebut: Date }[]>`
    SELECT p.etat_justification AS "etatStocke", a.cours_debut AS "coursDebut"
    FROM presences p
    JOIN appels a ON a.cours_uid = p.cours_uid
    WHERE p.cours_uid = ${coursUid}
      AND p.etudiant_id = ${etudiantId}
      AND p.statut = 'absent'`;

  if (!courante) {
    return { succes: false, message: 'Absence introuvable.' };
  }

  if (nouvelEtat === 'en_attente' && !estDansDelai48h(new Date(courante.coursDebut))) {
    return {
      succes: false,
      message: 'Délai de 48h dépassé : cette absence ne peut plus passer en attente de justification.',
    };
  }

  await sql.begin(async (tx) => {
    await tx`
      UPDATE presences
      SET etat_justification = ${nouvelEtat},
          motif_justification = ${texte},
          modifie_le = now(),
          modifie_par = ${adminId}
      WHERE cours_uid = ${coursUid} AND etudiant_id = ${etudiantId}`;

    await tx`
      INSERT INTO presences_historique ${tx({
        cours_uid: coursUid,
        etudiant_id: etudiantId,
        action: 'changement_etat',
        ancien_etat: courante.etatStocke,
        nouvel_etat: nouvelEtat,
        texte,
        auteur_id: adminId,
      })}`;
  });

  return { succes: true, message: 'État de l’absence mis à jour.' };
}

export async function supprimerAbsence(coursUid: string, etudiantId: string): Promise<boolean> {
  return sql.begin(async (tx) => {
    const supprimes = await tx<{ cours_uid: string }[]>`
      DELETE FROM presences
      WHERE cours_uid = ${coursUid}
        AND etudiant_id = ${etudiantId}
        AND statut = 'absent'
      RETURNING cours_uid`;

    if (!supprimes.length) return false;

    // Si le cours a été créé manuellement uniquement pour cette absence, on nettoie aussi la ligne d'appel.
    if (coursUid.startsWith('admin-')) {
      await tx`
        DELETE FROM appels a
        WHERE a.cours_uid = ${coursUid}
          AND NOT EXISTS (SELECT 1 FROM presences p WHERE p.cours_uid = a.cours_uid)`;
    }
    return true;
  });
}

export async function ajouterAbsenceManuelle(params: {
  etudiantId: string;
  coursUidExistant?: string;
  coursCode?: string;
  coursType?: TypeCours;
  coursDebut?: Date;
  etat: EtatJustification;
  texte: string;
  adminId: string;
}): Promise<{ succes: boolean; message: string }> {
  const { etudiantId, coursUidExistant, coursCode, coursType, coursDebut, etat, texte, adminId } = params;

  const [etudiant] = await sql<{ id: string }[]>`
    SELECT id FROM etudiants WHERE id = ${etudiantId}`;
  if (!etudiant) return { succes: false, message: 'Étudiant introuvable.' };

  let coursUid = coursUidExistant?.trim() || '';
  let code = coursCode?.trim() || '';
  let type: string = coursType || 'TD';
  let debut = coursDebut;

  if (coursUid) {
    const [appelDb] = await sql<{ cours_uid: string; cours_debut: Date }[]>`
      SELECT cours_uid, cours_debut FROM appels WHERE cours_uid = ${coursUid}`;

    if (appelDb) {
      debut = new Date(appelDb.cours_debut);
    } else {
      const ics = await getCours().catch(() => []);
      const coursIcs = ics.find((c) => c.uid === coursUid);
      if (!coursIcs) return { succes: false, message: 'Cours introuvable.' };
      code = coursIcs.code;
      type = coursIcs.type;
      debut = coursIcs.debut;
    }
  } else {
    if (!code || !debut || Number.isNaN(debut.getTime())) {
      return { succes: false, message: 'Renseignez la ressource et la date/heure du cours.' };
    }
    coursUid = `admin-${randomUUID()}`;
  }

  if (etat === 'en_attente' && debut && !estDansDelai48h(debut)) {
    return {
      succes: false,
      message: 'Ce cours date de plus de 48h : impossible de le placer en attente de justification.',
    };
  }

  const [dejaAbsent] = await sql<{ statut: string }[]>`
    SELECT statut FROM presences WHERE cours_uid = ${coursUid} AND etudiant_id = ${etudiantId}`;
  if (dejaAbsent?.statut === 'absent') {
    return { succes: false, message: 'Cet étudiant est déjà marqué absent sur ce cours.' };
  }

  await sql.begin(async (tx) => {
    await tx`
      INSERT INTO appels ${tx({
        cours_uid: coursUid,
        cours_code: code || 'Cours',
        cours_type: type,
        cours_debut: debut!,
        saisi_par: adminId,
      })}
      ON CONFLICT (cours_uid) DO NOTHING`;

    await tx`
      INSERT INTO presences ${tx({
        cours_uid: coursUid,
        etudiant_id: etudiantId,
        statut: 'absent',
        etat_justification: etat,
        motif_justification: texte,
        cree_par: adminId,
        modifie_le: new Date(),
        modifie_par: adminId,
      })}
      ON CONFLICT (cours_uid, etudiant_id) DO UPDATE SET
        statut = 'absent',
        etat_justification = EXCLUDED.etat_justification,
        motif_justification = EXCLUDED.motif_justification,
        modifie_le = EXCLUDED.modifie_le,
        modifie_par = EXCLUDED.modifie_par`;

    await tx`
      INSERT INTO presences_historique ${tx({
        cours_uid: coursUid,
        etudiant_id: etudiantId,
        action: 'ajout',
        ancien_etat: null,
        nouvel_etat: etat,
        texte,
        auteur_id: adminId,
      })}`;
  });

  return { succes: true, message: 'Absence ajoutée et horodatée.' };
}

// ------------------------------------------------------------------
// Export CSV
// ------------------------------------------------------------------

const formateurDateCsv = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const formateurHeureCsv = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  minute: '2-digit',
});

const formateurHorodatageCsv = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  dateStyle: 'short',
  timeStyle: 'short',
});

function echapperCsv(valeur: string | number | null | undefined): string {
  const brut = String(valeur ?? '');
  // Protection contre l'injection de formules Excel (=, +, -, @)
  const securise = /^[=+\-@\t\r]/.test(brut) ? `'${brut}` : brut;
  return `"${securise.replace(/"/g, '""')}"`;
}

export function genererCsvAbsences(absences: AbsenceAdmin[]): string {
  const entetes = [
    'Date',
    'Heure',
    'Semestre',
    'Annee',
    'Groupe',
    'Ressource',
    'Type',
    'Nom',
    'Prenom',
    'Email',
    'Etat',
    'Texte justificatif',
    'Derniere modification',
    'Modifie par',
  ];

  const lignes = absences.map((a) =>
    [
      formateurDateCsv.format(a.coursDebut),
      formateurHeureCsv.format(a.coursDebut),
      a.semestre,
      `BUT${a.etudiantAnnee}`,
      a.etudiantGroupe,
      a.coursCode,
      a.coursType,
      a.etudiantNom,
      a.etudiantPrenom,
      a.etudiantEmail ?? '',
      libelleEtatEffectif(a.etatEffectif),
      a.motifJustification ?? '',
      a.modifieLe ? formateurHorodatageCsv.format(a.modifieLe) : formateurHorodatageCsv.format(a.creeLe),
      a.modifieParNom ?? '',
    ]
      .map(echapperCsv)
      .join(';'),
  );

  // BOM UTF-8 pour ouverture directe dans Excel avec accents préservés.
  return `\uFEFF${[entetes.map(echapperCsv).join(';'), ...lignes].join('\r\n')}`;
}
