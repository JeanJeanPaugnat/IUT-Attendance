'use server';

import { revalidatePath } from 'next/cache';
import bcrypt from 'bcrypt';
import { AuthError } from 'next-auth';
import { z } from 'zod';
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/types';
import { signIn, signOut } from '@/auth';
import {
  ajouterAbsenceManuelle,
  changerEtatAbsence,
  supprimerAbsence,
} from './admin-absences';
import { executerRappelsAutomatiques, majParametresRappels } from './rappels';
import { getElevesDuCours } from './appel';
import { estAppelable, getCoursParUid, lireDateParis } from './calendar';
import {
  consommerLienActivation,
  creerCompte,
  creerLienActivation,
  getEnseignantParJeton,
  majEmailEtudiant,
  modifierCompte,
  revoquerAccesCompte,
  supprimerCompte,
} from './comptes';
import { sql } from './db';
import {
  ETATS_JUSTIFICATION,
  STATUTS_PRESENCE,
  type StatutPresence,
  type TypeCours,
} from './definitions';
import { getCompteConnecte } from './enseignants';
import { enregistrerCreation, optionsConnexion, optionsCreation } from './passkeys';

/** Résultat affiché sous un formulaire (null = rien encore envoyé). */
export type EtatAction = { succes: boolean; message: string } | null;

// ------------------------------------------------------------------
// Appel
// ------------------------------------------------------------------

const StatutSchema = z.enum(STATUTS_PRESENCE);

/**
 * Enregistre (ou met à jour) l'appel d'un cours.
 * Le formulaire envoie un champ `statut-<id élève>` = present | retard | absent par élève.
 * En base : 1 ligne dans `appels` + 1 ligne dans `presences` par retard ou absence
 * (les présents ne sont pas stockés).
 */
export async function enregistrerAppel(
  coursUid: string,
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const compte = await getCompteConnecte();
  if (!compte) return { succes: false, message: 'Session expirée : reconnectez-vous.' };

  const cours = await getCoursParUid(coursUid);
  if (!cours || !estAppelable(cours) || !cours.enseignant) {
    return { succes: false, message: 'Ce cours est introuvable ou ne permet pas d’appel.' };
  }

  // Seul l'enseignant du cours (ou un admin) peut faire l'appel.
  if (compte.role !== 'admin' && compte.nomIcs !== cours.enseignant) {
    return { succes: false, message: 'Ce cours n’est pas le vôtre.' };
  }

  // On n'accepte que les élèves inscrits à ce cours, avec un statut valide.
  const eleves = await getElevesDuCours(cours);
  if (!eleves.length) return { succes: false, message: 'Aucun élève pour ce cours.' };

  const exceptions: { cours_uid: string; etudiant_id: string; statut: StatutPresence }[] = [];
  for (const eleve of eleves) {
    const statut = StatutSchema.safeParse(formData.get(`statut-${eleve.id}`));
    if (!statut.success) {
      return { succes: false, message: `Statut manquant pour ${eleve.prenom} ${eleve.nom}.` };
    }
    if (statut.data !== 'present') {
      exceptions.push({ cours_uid: cours.uid, etudiant_id: eleve.id, statut: statut.data });
    }
  }

  const appel = {
    cours_uid: cours.uid,
    cours_code: cours.code,
    cours_type: cours.type,
    cours_debut: cours.debut,
    saisi_par: compte.id,
  };

  try {
    // Tout ou rien : l'appel et ses exceptions sont mis à jour sans effacer les justifications admin.
    await sql.begin(async (tx) => {
      await tx`
        INSERT INTO appels ${tx(appel)}
        ON CONFLICT (cours_uid) DO UPDATE SET
          saisi_par = EXCLUDED.saisi_par,
          saisi_le  = now()`;

      if (exceptions.length) {
        const idsExceptions = exceptions.map((e) => e.etudiant_id);
        await tx`
          DELETE FROM presences
          WHERE cours_uid = ${cours.uid}
            AND NOT (etudiant_id = ANY(${idsExceptions}))`;

        for (const exception of exceptions) {
          await tx`
            INSERT INTO presences ${tx(exception)}
            ON CONFLICT (cours_uid, etudiant_id) DO UPDATE SET
              statut = EXCLUDED.statut`;
        }
      } else {
        await tx`DELETE FROM presences WHERE cours_uid = ${cours.uid}`;
      }
    });
  } catch (erreur) {
    console.error('Enregistrement de l’appel impossible :', erreur);
    return { succes: false, message: 'Erreur de base de données : l’appel n’a pas été enregistré.' };
  }

  revalidatePath('/accueil');
  revalidatePath('/admin/absences');
  return { succes: true, message: 'Appel enregistré.' };
}

// ------------------------------------------------------------------
// Connexion / déconnexion
// ------------------------------------------------------------------

export async function seConnecter(
  _etatPrecedent: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  try {
    await signIn('credentials', formData);
  } catch (erreur) {
    // En cas de succès, signIn lève une redirection : elle doit remonter.
    if (erreur instanceof AuthError) {
      return erreur.type === 'CredentialsSignin'
        ? 'Email ou mot de passe incorrect.'
        : 'Une erreur est survenue, réessayez.';
    }
    throw erreur;
  }
}

export async function seDeconnecter() {
  await signOut({ redirectTo: '/login' });
}

// ------------------------------------------------------------------
// Passkeys
// ------------------------------------------------------------------

/** Étape 1 de la connexion : le serveur prépare un challenge que l'appareil devra signer. */
export async function demarrerConnexionPasskey(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  return optionsConnexion();
}

/** Étape 2 : NextAuth vérifie la signature (provider « passkey » dans auth.ts) et ouvre la session. */
export async function seConnecterAvecPasskey(
  reponse: AuthenticationResponseJSON,
  redirectTo: string,
): Promise<string | undefined> {
  try {
    await signIn('passkey', { reponse: JSON.stringify(reponse), redirectTo });
  } catch (erreur) {
    if (erreur instanceof AuthError) {
      return 'Passkey non reconnue. Utilisez votre mot de passe ou demandez un nouveau lien à un admin.';
    }
    throw erreur;
  }
}

/** Le titulaire de la future passkey : via le lien d'activation, sinon le compte connecté. */
async function getTitulaire(jeton: string | null) {
  return jeton ? getEnseignantParJeton(jeton) : getCompteConnecte();
}

export async function demarrerCreationPasskey(
  jeton: string | null,
): Promise<PublicKeyCredentialCreationOptionsJSON | null> {
  const titulaire = await getTitulaire(jeton);
  return titulaire ? optionsCreation(titulaire) : null;
}

export async function terminerCreationPasskey(
  jeton: string | null,
  reponse: RegistrationResponseJSON,
): Promise<EtatAction> {
  const titulaire = await getTitulaire(jeton);
  if (!titulaire) return { succes: false, message: 'Lien expiré ou session terminée.' };

  if (!(await enregistrerCreation(titulaire.id, reponse))) {
    return { succes: false, message: 'La passkey n’a pas pu être créée, réessayez.' };
  }
  if (jeton) await consommerLienActivation(titulaire.id);
  revalidatePath('/accueil');
  return { succes: true, message: 'Passkey créée.' };
}

// ------------------------------------------------------------------
// Activation d'un compte avec un mot de passe (alternative à la passkey)
// ------------------------------------------------------------------

const MotDePasseSchema = z.string().min(8, 'Le mot de passe doit faire au moins 8 caractères.');

export async function activerAvecMotDePasse(
  jeton: string,
  _etatPrecedent: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  const enseignant = await getEnseignantParJeton(jeton);
  if (!enseignant) return 'Ce lien a expiré. Demandez-en un nouveau à un admin.';

  const motDePasse = MotDePasseSchema.safeParse(formData.get('password'));
  if (!motDePasse.success) return motDePasse.error.issues[0].message;

  await sql`
    UPDATE enseignants SET mot_de_passe = ${await bcrypt.hash(motDePasse.data, 10)}
    WHERE id = ${enseignant.id}`;
  await consommerLienActivation(enseignant.id);
  // Connexion directe : pas besoin de retaper ses identifiants.
  await signIn('credentials', {
    email: enseignant.email,
    password: motDePasse.data,
    redirectTo: '/accueil',
  });
}

// ------------------------------------------------------------------
// Administration des comptes (admins uniquement)
// ------------------------------------------------------------------

export type EtatLien = { succes: boolean; message: string; lien?: string } | null;

async function getAdminConnecte() {
  const compte = await getCompteConnecte();
  return compte?.role === 'admin' ? compte : null;
}

async function estAdmin(): Promise<boolean> {
  return (await getAdminConnecte()) !== null;
}

const NouveauCompteSchema = z.object({
  prenom: z.string().trim().min(1, 'Le prénom est obligatoire.'),
  nom: z.string().trim().min(1, 'Le nom est obligatoire.'),
  email: z.string().trim().toLowerCase().email('Email invalide.'),
  nomIcs: z.string().trim(),
  admin: z.boolean(),
});

export async function creerCompteEnseignant(
  _etatPrecedent: EtatLien,
  formData: FormData,
): Promise<EtatLien> {
  if (!(await estAdmin())) return { succes: false, message: 'Réservé aux administrateurs.' };

  const donnees = NouveauCompteSchema.safeParse({
    prenom: formData.get('prenom') ?? '',
    nom: formData.get('nom') ?? '',
    email: formData.get('email') ?? '',
    nomIcs: formData.get('nomIcs') ?? '',
    admin: formData.get('admin') === 'on',
  });
  if (!donnees.success) return { succes: false, message: donnees.error.issues[0].message };

  const { prenom, email, admin } = donnees.data;
  const nom = donnees.data.nom.toUpperCase();
  const id = await creerCompte({
    prenom,
    nom,
    email,
    // Dans ADE, les enseignants sont écrits « NOM Prénom ».
    nomIcs: donnees.data.nomIcs || `${nom} ${prenom}`,
    role: admin ? 'admin' : 'enseignant',
  });
  if (!id) return { succes: false, message: 'Un compte existe déjà avec cet email ou ce nom ADE.' };

  revalidatePath('/admin/comptes');
  return {
    succes: true,
    message: `Compte créé. Envoyez ce lien à ${prenom} (valable 7 jours) :`,
    lien: await creerLienActivation(id),
  };
}

export async function genererLienActivation(
  enseignantId: string,
  _etatPrecedent: EtatLien,
): Promise<EtatLien> {
  if (!(await estAdmin())) return { succes: false, message: 'Réservé aux administrateurs.' };

  const id = z.string().uuid().safeParse(enseignantId);
  if (!id.success) return { succes: false, message: 'Compte introuvable.' };

  const lien = await creerLienActivation(id.data);
  revalidatePath('/admin/comptes');
  return { succes: true, message: 'Lien valable 7 jours, à usage unique :', lien };
}

// ------------------------------------------------------------------
// Administration des absences (admins uniquement)
// ------------------------------------------------------------------

const EtatJustificationSchema = z.enum(ETATS_JUSTIFICATION);

const ChangerEtatSchema = z.object({
  coursUid: z.string().min(1),
  etudiantId: z.string().uuid(),
  nouvelEtat: EtatJustificationSchema,
  texte: z.string().trim().min(1, 'Un texte justificatif est obligatoire.'),
});

export async function changerEtatAbsenceAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const donnees = ChangerEtatSchema.safeParse({
    coursUid: formData.get('coursUid') ?? '',
    etudiantId: formData.get('etudiantId') ?? '',
    nouvelEtat: formData.get('nouvelEtat') ?? '',
    texte: formData.get('texte') ?? '',
  });
  if (!donnees.success) return { succes: false, message: donnees.error.issues[0].message };

  const resultat = await changerEtatAbsence({
    ...donnees.data,
    adminId: admin.id,
  });
  if (resultat.succes) revalidatePath('/admin/absences');
  return resultat;
}

const SupprimerAbsenceSchema = z.object({
  coursUid: z.string().min(1),
  etudiantId: z.string().uuid(),
});

export async function supprimerAbsenceAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const donnees = SupprimerAbsenceSchema.safeParse({
    coursUid: formData.get('coursUid') ?? '',
    etudiantId: formData.get('etudiantId') ?? '',
  });
  if (!donnees.success) return { succes: false, message: 'Absence invalide.' };

  const ok = await supprimerAbsence(donnees.data.coursUid, donnees.data.etudiantId);
  if (!ok) return { succes: false, message: 'Absence introuvable.' };

  revalidatePath('/admin/absences');
  revalidatePath('/accueil');
  return { succes: true, message: 'Absence supprimée définitivement (aucune trace conservée).' };
}

const AjouterAbsenceSchema = z.object({
  etudiantId: z.string().uuid('Sélectionnez un étudiant.'),
  modeCours: z.enum(['existant', 'manuel']),
  coursUidExistant: z.string().trim().optional(),
  coursCode: z.string().trim().optional(),
  coursType: z.enum(['CM', 'TD', 'TP', 'Autonomie', 'Autre']).optional(),
  coursDebut: z.string().trim().optional(),
  etat: EtatJustificationSchema,
  texte: z.string().trim().min(1, 'Un texte d’accompagnement est obligatoire.'),
});

export async function ajouterAbsenceAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const donnees = AjouterAbsenceSchema.safeParse({
    etudiantId: formData.get('etudiantId') ?? '',
    modeCours: formData.get('modeCours') === 'manuel' ? 'manuel' : 'existant',
    coursUidExistant: formData.get('coursUidExistant') ?? '',
    coursCode: formData.get('coursCode') ?? '',
    coursType: formData.get('coursType') || 'TD',
    coursDebut: formData.get('coursDebut') ?? '',
    etat: formData.get('etat') || 'non_justifiee',
    texte: formData.get('texte') ?? '',
  });
  if (!donnees.success) return { succes: false, message: donnees.error.issues[0].message };

  const { modeCours, coursUidExistant, coursCode, coursType, coursDebut, ...reste } = donnees.data;
  if (modeCours === 'existant' && !coursUidExistant) {
    return { succes: false, message: 'Sélectionnez un cours ou choisissez la saisie manuelle.' };
  }

  const resultat = await ajouterAbsenceManuelle({
    ...reste,
    coursUidExistant: modeCours === 'existant' ? coursUidExistant : undefined,
    coursCode: modeCours === 'manuel' ? coursCode : undefined,
    coursType: modeCours === 'manuel' ? (coursType as TypeCours) : undefined,
    coursDebut: modeCours === 'manuel' && coursDebut ? lireDateParis(coursDebut) : undefined,
    adminId: admin.id,
  });

  if (resultat.succes) {
    revalidatePath('/admin/absences');
    revalidatePath('/accueil');
  }
  return resultat;
}

// ------------------------------------------------------------------
// Rappels automatiques (admins uniquement)
// ------------------------------------------------------------------

const ParametresRappelsSchema = z.object({
  intervalleHeures: z.coerce
    .number()
    .int('L’intervalle doit être un nombre entier d’heures.')
    .min(1, 'Minimum 1 heure.')
    .max(48, 'Maximum 48 heures.'),
  actifs: z.boolean(),
});

export async function enregistrerParametresRappelsAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const donnees = ParametresRappelsSchema.safeParse({
    intervalleHeures: formData.get('intervalleHeures'),
    actifs: formData.get('actifs') === 'on',
  });
  if (!donnees.success) return { succes: false, message: donnees.error.issues[0].message };

  await majParametresRappels({
    intervalleHeures: donnees.data.intervalleHeures,
    actifs: donnees.data.actifs,
    adminId: admin.id,
  });

  revalidatePath('/admin/rappels');
  return {
    succes: true,
    message: `Paramètres enregistrés (rappel toutes les ${donnees.data.intervalleHeures} h).`,
  };
}

export async function executerRappelsMaintenantAction(
  _etatPrecedent: EtatAction,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const resume = await executerRappelsAutomatiques({ forcer: true });
  revalidatePath('/admin/rappels');
  revalidatePath('/admin/absences');

  const parties = [
    `${resume.rappelsEnvoyes} rappel(s) < 48h envoyé(s)`,
    `${resume.expirationsEnvoyees} avis > 48h envoyé(s)`,
  ];
  if (resume.ignoresSansEmail) parties.push(`${resume.ignoresSansEmail} sans email`);
  if (resume.erreurs) parties.push(`${resume.erreurs} erreur(s)`);

  return {
    succes: resume.erreurs === 0,
    message: parties.join(' · '),
  };
}

// ------------------------------------------------------------------
// Gestion avancée des utilisateurs (admins & enseignants) + emails étudiants
// ------------------------------------------------------------------

const ModifierCompteSchema = z.object({
  id: z.string().uuid(),
  prenom: z.string().trim().min(1, 'Le prénom est obligatoire.'),
  nom: z.string().trim().min(1, 'Le nom est obligatoire.'),
  email: z.string().trim().toLowerCase().email('Email invalide.'),
  nomIcs: z.string().trim(),
  role: z.enum(['enseignant', 'admin']),
  actif: z.boolean(),
});

export async function modifierCompteAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const donnees = ModifierCompteSchema.safeParse({
    id: formData.get('id') ?? '',
    prenom: formData.get('prenom') ?? '',
    nom: formData.get('nom') ?? '',
    email: formData.get('email') ?? '',
    nomIcs: formData.get('nomIcs') ?? '',
    role: formData.get('role') === 'admin' ? 'admin' : 'enseignant',
    actif: formData.get('actif') === 'on',
  });
  if (!donnees.success) return { succes: false, message: donnees.error.issues[0].message };

  const resultat = await modifierCompte({
    id: donnees.data.id,
    prenom: donnees.data.prenom,
    nom: donnees.data.nom.toUpperCase(),
    email: donnees.data.email,
    nomIcs: donnees.data.nomIcs || null,
    role: donnees.data.role,
    actif: donnees.data.actif,
    adminCourantId: admin.id,
  });

  if (resultat.succes) revalidatePath('/admin/comptes');
  return resultat;
}

export async function revoquerAccesCompteAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const id = z.string().uuid().safeParse(formData.get('id'));
  if (!id.success) return { succes: false, message: 'Compte introuvable.' };

  const ok = await revoquerAccesCompte(id.data);
  if (!ok) return { succes: false, message: 'Compte introuvable.' };

  revalidatePath('/admin/comptes');
  return {
    succes: true,
    message: 'Identifiants révoqués (mot de passe et passkeys supprimés). Générez un nouveau lien pour réactiver.',
  };
}

export async function supprimerCompteAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const id = z.string().uuid().safeParse(formData.get('id'));
  if (!id.success) return { succes: false, message: 'Compte introuvable.' };

  const resultat = await supprimerCompte(id.data, admin.id);
  if (resultat.succes) revalidatePath('/admin/comptes');
  return resultat;
}

const EmailEtudiantSchema = z.object({
  etudiantId: z.string().uuid(),
  email: z.string().trim().toLowerCase(),
});

export async function majEmailEtudiantAction(
  _etatPrecedent: EtatAction,
  formData: FormData,
): Promise<EtatAction> {
  const admin = await getAdminConnecte();
  if (!admin) return { succes: false, message: 'Réservé aux administrateurs.' };

  const donnees = EmailEtudiantSchema.safeParse({
    etudiantId: formData.get('etudiantId') ?? '',
    email: formData.get('email') ?? '',
  });
  if (!donnees.success) return { succes: false, message: 'Étudiant invalide.' };

  if (donnees.data.email && !z.string().email().safeParse(donnees.data.email).success) {
    return { succes: false, message: 'Format d’email invalide.' };
  }

  const resultat = await majEmailEtudiant(donnees.data.etudiantId, donnees.data.email || null);
  if (resultat.succes) {
    revalidatePath('/admin/comptes');
    revalidatePath('/admin/rappels');
    revalidatePath('/admin/absences');
  }
  return resultat;
}
