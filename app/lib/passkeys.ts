// Passkeys (WebAuthn) : se connecter avec Face ID, l'empreinte ou le code du téléphone.
// À n'utiliser que côté serveur.
//
// Principe (cryptographie à clé publique) :
//   - À la création, l'appareil fabrique une paire de clés. La clé PRIVÉE reste
//     dans l'appareil (protégée par la biométrie), on ne stocke que la clé PUBLIQUE.
//   - À la connexion, le serveur envoie un « challenge » (nombre aléatoire à usage unique).
//     L'appareil le signe avec sa clé privée ; le serveur vérifie la signature avec
//     la clé publique. Rien de secret ne transite : rien à voler, rien à hameçonner.

import 'server-only';
import { cookies } from 'next/headers';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { isoBase64URL } from '@simplewebauthn/server/helpers';
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransportFuture,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/types';
import { sql } from './db';
import type { Enseignant } from './definitions';

/**
 * Le site auquel les passkeys sont liées (pris dans AUTH_URL).
 * Une passkey créée pour « localhost » ne marchera pas sur le site en ligne, et inversement :
 * c'est ce qui rend l'hameçonnage impossible.
 */
export function getSiteWeb() {
  const url = new URL(process.env.AUTH_URL ?? 'http://localhost:3000');
  return { rpID: url.hostname, origine: url.origin, nom: 'IUT Attendance' };
}

// ------------------------------------------------------------------
// Challenge : gardé 5 minutes dans un cookie httpOnly (illisible par le JavaScript de la page).
// ------------------------------------------------------------------

const COOKIE_CHALLENGE = 'passkey-challenge';

async function memoriserChallenge(challenge: string) {
  (await cookies()).set(COOKIE_CHALLENGE, challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 5 * 60,
    path: '/',
  });
}

/** Lit le challenge et l'efface aussitôt : il ne peut servir qu'une fois. */
async function reprendreChallenge(): Promise<string | null> {
  const store = await cookies();
  const challenge = store.get(COOKIE_CHALLENGE)?.value ?? null;
  store.delete(COOKIE_CHALLENGE);
  return challenge;
}

// ------------------------------------------------------------------
// Création d'une passkey (activation du compte, ou ajout depuis l'accueil)
// ------------------------------------------------------------------

export async function optionsCreation(
  enseignant: Enseignant,
): Promise<PublicKeyCredentialCreationOptionsJSON> {
  const { rpID, nom } = getSiteWeb();
  const existantes = await sql<{ id: string; transports: AuthenticatorTransportFuture[] }[]>`
    SELECT id, transports FROM passkeys WHERE enseignant_id = ${enseignant.id}`;

  const options = await generateRegistrationOptions({
    rpName: nom,
    rpID,
    userID: enseignant.id,
    userName: enseignant.email,
    userDisplayName: `${enseignant.prenom} ${enseignant.nom}`,
    attestationType: 'none',
    // Évite de créer deux passkeys sur le même appareil.
    excludeCredentials: existantes.map((p) => ({
      id: isoBase64URL.toBuffer(p.id),
      type: 'public-key' as const,
      transports: p.transports,
    })),
    authenticatorSelection: {
      // « Passkey découvrable » : on se connecte sans même taper son email.
      residentKey: 'required',
      // Face ID / empreinte / code obligatoire : avoir le téléphone ne suffit pas.
      userVerification: 'required',
    },
  });

  await memoriserChallenge(options.challenge);
  return options;
}

/** Vérifie la réponse de l'appareil et enregistre la clé publique. */
export async function enregistrerCreation(
  enseignantId: string,
  reponse: RegistrationResponseJSON,
): Promise<boolean> {
  const challenge = await reprendreChallenge();
  if (!challenge) return false;

  const { rpID, origine } = getSiteWeb();
  try {
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response: reponse,
      expectedChallenge: challenge,
      expectedOrigin: origine,
      expectedRPID: rpID,
    });
    if (!verified || !registrationInfo) return false;

    await sql`
      INSERT INTO passkeys ${sql({
        id: isoBase64URL.fromBuffer(registrationInfo.credentialID),
        enseignant_id: enseignantId,
        cle_publique: Buffer.from(registrationInfo.credentialPublicKey),
        compteur: registrationInfo.counter,
        transports: reponse.response.transports ?? [],
      })}`;
    return true;
  } catch (erreur) {
    console.error('Création de passkey refusée :', erreur);
    return false;
  }
}

// ------------------------------------------------------------------
// Connexion avec une passkey
// ------------------------------------------------------------------

export async function optionsConnexion(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  // Pas de liste de passkeys autorisées : l'appareil propose celles qu'il connaît pour ce site.
  const options = await generateAuthenticationOptions({
    rpID: getSiteWeb().rpID,
    userVerification: 'required',
  });
  await memoriserChallenge(options.challenge);
  return options;
}

type PasskeyEnBase = {
  id: string;
  enseignantId: string;
  clePublique: Buffer;
  compteur: string; // BIGINT => chaîne avec le client postgres
  transports: AuthenticatorTransportFuture[];
};

/** Vérifie la signature de l'appareil. Renvoie l'id de l'enseignant, ou null si refusé. */
export async function verifierConnexion(reponse: AuthenticationResponseJSON): Promise<string | null> {
  const challenge = await reprendreChallenge();
  if (!challenge) return null;

  const [passkey] = await sql<PasskeyEnBase[]>`
    SELECT id, enseignant_id AS "enseignantId", cle_publique AS "clePublique", compteur, transports
    FROM passkeys WHERE id = ${reponse.id}`;
  if (!passkey) return null;

  const { rpID, origine } = getSiteWeb();
  try {
    const { verified, authenticationInfo } = await verifyAuthenticationResponse({
      response: reponse,
      expectedChallenge: challenge,
      expectedOrigin: origine,
      expectedRPID: rpID,
      authenticator: {
        credentialID: isoBase64URL.toBuffer(passkey.id),
        credentialPublicKey: new Uint8Array(passkey.clePublique),
        counter: Number(passkey.compteur),
        transports: passkey.transports,
      },
    });
    if (!verified) return null;

    await sql`
      UPDATE passkeys SET compteur = ${authenticationInfo.newCounter}, utilise_le = now()
      WHERE id = ${passkey.id}`;
    return passkey.enseignantId;
  } catch (erreur) {
    console.error('Connexion par passkey refusée :', erreur);
    return null;
  }
}

export async function compterPasskeys(enseignantId: string): Promise<number> {
  const [{ total }] = await sql<{ total: number }[]>`
    SELECT count(*)::int AS total FROM passkeys WHERE enseignant_id = ${enseignantId}`;
  return total;
}
