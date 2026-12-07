// Passkeys, côté NAVIGATEUR : utilisé par les composants 'use client'.
// Chaque opération fait un aller-retour serveur → appareil → serveur :
//   1. le serveur prépare un challenge (Server Action « demarrer… ») ;
//   2. le navigateur demande à l'appareil de le signer (Face ID, empreinte, code…) ;
//   3. le serveur vérifie la signature (Server Action « terminer… » / « seConnecter… »).

import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/types';
import {
  demarrerConnexionPasskey,
  demarrerCreationPasskey,
  seConnecterAvecPasskey,
  terminerCreationPasskey,
  type EtatAction,
} from './actions';

/** Message lisible pour les erreurs du navigateur (annulation, passkey déjà présente…). */
function messageErreur(erreur: unknown): string {
  const nom = erreur instanceof Error ? erreur.name : '';
  if (nom === 'NotAllowedError' || nom === 'AbortError') return 'Opération annulée.';
  if (nom === 'InvalidStateError') return 'Cet appareil a déjà une passkey pour ce compte.';
  return 'Votre appareil n’a pas pu utiliser de passkey.';
}

/** Connexion. En cas de succès, la page est redirigée : la promesse ne renvoie qu'un message d'erreur. */
export async function connexionParPasskey(redirectTo: string): Promise<string | undefined> {
  const options = await demarrerConnexionPasskey();
  let reponse: AuthenticationResponseJSON;
  try {
    reponse = await startAuthentication(options);
  } catch (erreur) {
    return messageErreur(erreur);
  }
  // Hors du try : la redirection de Next.js en cas de succès ne doit pas être interceptée.
  return seConnecterAvecPasskey(reponse, redirectTo);
}

/** Création d'une passkey : avec le jeton d'un lien d'activation, ou pour le compte connecté (null). */
export async function creationDePasskey(jeton: string | null): Promise<EtatAction> {
  const options = await demarrerCreationPasskey(jeton);
  if (!options) return { succes: false, message: 'Lien expiré ou session terminée.' };
  let reponse: RegistrationResponseJSON;
  try {
    reponse = await startRegistration(options);
  } catch (erreur) {
    return { succes: false, message: messageErreur(erreur) };
  }
  return terminerCreationPasskey(jeton, reponse);
}
