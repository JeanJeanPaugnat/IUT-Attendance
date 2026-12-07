'use server';

import { revalidatePath } from 'next/cache';
import { AuthError } from 'next-auth';
import { z } from 'zod';
import { signIn, signOut } from '@/auth';
import { getElevesDuCours } from './appel';
import { estAppelable, getCoursParUid } from './calendar';
import { sql } from './db';
import { STATUTS_PRESENCE, type StatutPresence } from './definitions';
import { getCompteConnecte } from './enseignants';

// ------------------------------------------------------------------
// Appel
// ------------------------------------------------------------------

export type EtatAppel = { succes: boolean; message: string } | null;

const StatutSchema = z.enum(STATUTS_PRESENCE);

/**
 * Enregistre (ou met à jour) l'appel d'un cours.
 * Le formulaire envoie un champ `statut-<id élève>` = present | retard | absent par élève.
 * En base : 1 ligne dans `appels` + 1 ligne dans `presences` par retard ou absence
 * (les présents ne sont pas stockés).
 */
export async function enregistrerAppel(
  coursUid: string,
  _etatPrecedent: EtatAppel,
  formData: FormData,
): Promise<EtatAppel> {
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
    // Tout ou rien : l'appel et ses exceptions sont remplacés ensemble.
    await sql.begin(async (tx) => {
      await tx`
        INSERT INTO appels ${tx(appel)}
        ON CONFLICT (cours_uid) DO UPDATE SET
          saisi_par = EXCLUDED.saisi_par,
          saisi_le  = now()`;
      await tx`DELETE FROM presences WHERE cours_uid = ${cours.uid}`;
      if (exceptions.length) await tx`INSERT INTO presences ${tx(exceptions)}`;
    });
  } catch (erreur) {
    console.error('Enregistrement de l’appel impossible :', erreur);
    return { succes: false, message: 'Erreur de base de données : l’appel n’a pas été enregistré.' };
  }

  revalidatePath('/accueil');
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
