'use server';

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
  VALIDITE_QR_MS,
} from './autonomie';
import { getCoursParUid } from './calendar';
import type { Cours, Etudiant, StatutPresence } from './definitions';
import { getEtudiantConnecte, getEtudiantParId } from './etudiants';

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
  if (!estOuvert(cours, etudiant)) return { erreur: 'Cette heure d’autonomie n’a pas lieu maintenant.' };
  if (!(await estSurLeReseauIut())) {
    return { erreur: 'Connecte-toi au Wi-Fi de l’IUT (eduroam) puis réessaie.' };
  }
  return { cours };
}

export type MonQr = { jeton: string; statut: StatutPresence | null } | { erreur: string };

/**
 * Le QR de l'élève connecté (appelé toutes les 10 s) et son statut, pour afficher
 * « Présence enregistrée » dès qu'il a été scanné.
 */
export async function genererMonQr(coursUid: string): Promise<MonQr> {
  const etudiant = await getEtudiantConnecte();
  if (!etudiant) return { erreur: 'Session expirée : reconnecte-toi.' };

  // Même contrôle que le scanner (dont le Wi-Fi de l'IUT) : on ne génère pas de QR depuis chez soi.
  const seance = await getSeance(coursUid, etudiant);
  if ('erreur' in seance) return seance;

  return { jeton: creerJeton(coursUid, etudiant.id), statut: await getStatut(coursUid, etudiant.id) };
}

export type ResultatScan =
  | {
      succes: true;
      eleve: Pick<Etudiant, 'id' | 'prenom' | 'nom'>;
      statut: StatutPresence;
      /** L'élève avait déjà été scanné : rien n'a changé. */
      dejaScanne: boolean;
      presents: number;
      total: number;
    }
  | { succes: false; message: string };

/** L'élève qui scanne vient de lire le QR d'un camarade. */
export async function scannerQr(coursUid: string, jeton: string): Promise<ResultatScan> {
  const scanneur = await getEtudiantConnecte();
  if (!scanneur) return { succes: false, message: 'Session expirée : reconnecte-toi.' };

  const seance = await getSeance(coursUid, scanneur);
  if ('erreur' in seance) return { succes: false, message: seance.erreur };

  const lu = lireJeton(jeton);
  if (!lu || lu.coursUid !== coursUid) return { succes: false, message: 'Ce QR n’est pas celui de cette heure d’autonomie.' };
  if (lu.age > VALIDITE_QR_MS) return { succes: false, message: 'QR trop ancien : capture d’écran ?' };

  const eleve = await getEtudiantParId(lu.etudiantId);
  if (!eleve || !concerne(seance.cours, eleve)) {
    return { succes: false, message: 'Cet élève n’est pas dans ce groupe.' };
  }

  try {
    const avant = await getStatut(coursUid, eleve.id);
    await pointer(seance.cours, eleve.id);
    const [statut, compte] = await Promise.all([
      getStatut(coursUid, eleve.id),
      compterPresents(seance.cours),
    ]);
    return {
      succes: true,
      eleve: { id: eleve.id, prenom: eleve.prenom, nom: eleve.nom },
      statut: statut ?? 'present',
      dejaScanne: avant !== 'absent',
      ...compte,
    };
  } catch (erreur) {
    console.error('Scan impossible :', erreur);
    return { succes: false, message: 'Erreur de base de données : rescanne.' };
  }
}
