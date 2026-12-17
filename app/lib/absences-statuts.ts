// Règles métier pures autour des états de justification et des semestres (client & serveur).

import type { EtatAbsenceEffectif, EtatJustification } from './definitions';

export const DELAI_JUSTIFICATION_HEURES = 48;
const HEURE_MS = 60 * 60 * 1000;

/** Indique si la fenêtre de 48h depuis le début du cours est encore ouverte. */
export function estDansDelai48h(coursDebut: Date, maintenant: Date = new Date()): boolean {
  return maintenant.getTime() - coursDebut.getTime() <= DELAI_JUSTIFICATION_HEURES * HEURE_MS;
}

/** Calcule l'état affiché et filtrable à partir de l'état stocké et du délai de 48h. */
export function calculerEtatEffectif(
  etatStocke: EtatJustification,
  coursDebut: Date,
  maintenant: Date = new Date(),
): EtatAbsenceEffectif {
  if (etatStocke === 'justifiee') return 'justifiee';
  if (!estDansDelai48h(coursDebut, maintenant)) return 'non_justifiee_expiree';
  return etatStocke === 'en_attente' ? 'en_attente' : 'non_justifiee';
}

export function libelleEtatEffectif(etat: EtatAbsenceEffectif): string {
  switch (etat) {
    case 'non_justifiee':
      return 'Non justifiée (< 48h)';
    case 'en_attente':
      return 'En attente de justification (< 48h)';
    case 'non_justifiee_expiree':
      return 'Non justifiée (> 48h)';
    case 'justifiee':
      return 'Justifiée';
  }
}

export function libelleEtatStocke(etat: EtatJustification): string {
  switch (etat) {
    case 'non_justifiee':
      return 'Non justifiée';
    case 'en_attente':
      return 'En attente de justification (< 48h)';
    case 'justifiee':
      return 'Justifiée';
  }
}

const formateurMois = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Paris',
  month: 'numeric',
});

/**
 * Déduit le semestre (S1..S6) à partir du code ressource/SAÉ (« R5.DWeb... », « PORTFOLIO S3 »)
 * ou, à défaut, de l'année de BUT et du mois du cours.
 */
export function calculerSemestre(annee: number, coursCode: string, coursDebut: Date): string {
  const match = coursCode.match(/^(?:R|SA[EÉ]\s*|PORTFOLIO(?:\.[^.\s]+)?\.?\s*S?)([1-6])\b/i);
  if (match) return `S${match[1]}`;

  const mois = Number(formateurMois.format(coursDebut));
  const impair = mois >= 9 || mois === 1;
  const numero = impair ? (annee - 1) * 2 + 1 : annee * 2;
  return `S${Math.min(6, Math.max(1, numero))}`;
}
