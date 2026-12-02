// Formatage des dates et libellés pour l'affichage (fonctions pures, utilisables partout).

import type { Cours } from './definitions';

const formateurHeure = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  minute: '2-digit',
});

const formateurDate = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** « 10:00 » en heure de Paris. */
export function formaterHeure(date: Date): string {
  return formateurHeure.format(date);
}

/** « mercredi 3 décembre » en heure de Paris. */
export function formaterDate(date: Date): string {
  return formateurDate.format(date);
}

/** « BUT3 · G1, G2 » ou « BUT3 · Promo entière » (CM). */
export function formaterPublic(cours: Pick<Cours, 'annee' | 'groupes'>): string {
  const groupes = cours.groupes.length ? cours.groupes.join(', ') : 'Promo entière';
  return `BUT${cours.annee} · ${groupes}`;
}

/** Initiales pour les avatars : « Huzeyfe CAKIR » -> « HC ». */
export function initiales(prenom: string, nom: string): string {
  return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
}

const formateurDateHeureLocale = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** « 2026-12-03T10:05 » en heure de Paris (valeur d'un <input type="datetime-local">). */
export function formaterDateHeureLocale(date: Date): string {
  return formateurDateHeureLocale.format(date).replace(' ', 'T');
}
