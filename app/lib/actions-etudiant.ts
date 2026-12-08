'use server';

import { revalidatePath } from 'next/cache';
import { AuthError } from 'next-auth';
import { signIn, signOut } from '@/auth';
import {
  compterPresents,
  concerne,
  creerJeton,
  estAutonomie,
  estOuvert,
  estSurLeReseauIut,
  getStatut,
  lireJeton,
  pointer,
  VALIDITE_CONFIRMATION_MS,
} from './autonomie';
import { getCoursParUid } from './calendar';
import type { Cours, Etudiant, StatutPresence } from './definitions';
import { getEtudiantConnecte } from './etudiants';

// ------------------------------------------------------------------
// Connexion / déconnexion
// ------------------------------------------------------------------

/** Seules les pages de l'espace étudiant sont acceptées comme retour après connexion. */
function retourEtudiant(url: FormDataEntryValue | null): string {
  return typeof url === 'string' && url.startsWith('/etudiant') ? url : '/etudiant';
}

export async function connecterEtudiant(
  _etatPrecedent: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  try {
    await signIn('etudiant', {
      nom: formData.get('nom'),
      prenom: formData.get('prenom'),
      redirectTo: retourEtudiant(formData.get('redirectTo')),
    });
  } catch (erreur) {
    // En cas de succès, signIn lève une redirection : elle doit remonter.
    if (erreur instanceof AuthError) {
      return erreur.type === 'CredentialsSignin'
        ? 'Élève introuvable : vérifiez l’orthographe, accents compris.'
        : 'Une erreur est survenue, réessayez.';
    }
    throw erreur;
  }
}

export async function deconnecterEtudiant() {
  await signOut({ redirectTo: '/etudiant/connexion' });
}

// ------------------------------------------------------------------
// Heures d'autonomie
// ------------------------------------------------------------------

/** L'heure d'autonomie d'un uid, si l'élève y a droit maintenant. Sinon le message d'erreur. */
async function getSeance(
  coursUid: string,
  etudiant: Etudiant,
): Promise<{ cours: Cours } | { erreur: string }> {
  const cours = await getCoursParUid(coursUid);
  if (!cours || !estAutonomie(cours)) return { erreur: 'Cette heure d’autonomie est introuvable.' };
  if (!concerne(cours, etudiant)) return { erreur: 'Cette heure d’autonomie n’est pas celle de ton groupe.' };
  if (!estOuvert(cours)) return { erreur: 'Cette heure d’autonomie n’a pas lieu maintenant.' };
  if (!(await estSurLeReseauIut())) {
    return { erreur: 'Connecte-toi au Wi-Fi de l’IUT (eduroam) puis réessaie.' };
  }
  return { cours };
}

export type QrSeance = { jeton: string; presents: number; total: number } | { erreur: string };

/** Un nouveau jeton pour le QR affiché (appelé toutes les 10 s) et le nombre de présents. */
export async function genererQr(coursUid: string): Promise<QrSeance> {
  const etudiant = await getEtudiantConnecte();
  if (!etudiant) return { erreur: 'Session expirée : reconnecte-toi.' };

  const seance = await getSeance(coursUid, etudiant);
  if ('erreur' in seance) return seance;

  return { jeton: creerJeton(coursUid), ...(await compterPresents(seance.cours)) };
}

export type EtatPointage = { succes: true; statut: StatutPresence } | { succes: false; message: string } | null;

/** L'élève qui a scanné le QR confirme sa présence. */
export async function confirmerPresence(jeton: string, _etatPrecedent: EtatPointage): Promise<EtatPointage> {
  const etudiant = await getEtudiantConnecte();
  if (!etudiant) return { succes: false, message: 'Session expirée : reconnecte-toi puis rescanne le QR.' };

  const lu = lireJeton(jeton);
  if (!lu) return { succes: false, message: 'QR code invalide.' };
  if (lu.age > VALIDITE_CONFIRMATION_MS) {
    return { succes: false, message: 'Trop tard : rescanne le QR affiché dans la salle.' };
  }

  const seance = await getSeance(lu.coursUid, etudiant);
  if ('erreur' in seance) return { succes: false, message: seance.erreur };

  try {
    await pointer(seance.cours, etudiant.id);
  } catch (erreur) {
    console.error('Pointage impossible :', erreur);
    return { succes: false, message: 'Erreur de base de données : réessaie.' };
  }

  // La séance est forcément ouverte : le QR n'existe qu'après son ouverture.
  const statut = (await getStatut(seance.cours.uid, etudiant.id)) ?? 'present';
  revalidatePath('/etudiant');
  return { succes: true, statut };
}
