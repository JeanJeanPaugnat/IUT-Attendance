import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { authConfig } from './auth.config';
import type { AuthenticationResponseJSON } from '@simplewebauthn/types';
import { sql } from '@/app/lib/db';
import { verifierConnexion } from '@/app/lib/passkeys';
import { trouverEtudiant } from '@/app/lib/etudiants';

type CompteEnseignant = { id: string; email: string; name: string; password: string | null };

const IdentifiantsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6),
});

const IdentiteEtudiantSchema = z.object({
  nom: z.string().trim().min(1),
  prenom: z.string().trim().min(1),
});

async function getCompte(email: string): Promise<CompteEnseignant | undefined> {
  const [compte] = await sql<CompteEnseignant[]>`
    SELECT id, email, prenom || ' ' || nom AS name, mot_de_passe AS password
    FROM enseignants
    WHERE lower(email) = ${email} AND actif = true`;
  return compte;
}

async function getCompteParId(id: string): Promise<CompteEnseignant | undefined> {
  const [compte] = await sql<CompteEnseignant[]>`
    SELECT id, email, prenom || ' ' || nom AS name, mot_de_passe AS password
    FROM enseignants
    WHERE id = ${id} AND actif = true`;
  return compte;
}

// La réponse de l'appareil arrive en JSON ; @simplewebauthn vérifie ensuite tout son contenu.
const ReponsePasskeySchema = z
  .string()
  .transform((texte, ctx) => {
    try {
      return JSON.parse(texte) as AuthenticationResponseJSON;
    } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom });
      return z.NEVER;
    }
  })
  .refine((reponse) => typeof reponse?.id === 'string');

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        const identifiants = IdentifiantsSchema.safeParse(credentials);
        if (!identifiants.success) return null;

        const { email, password } = identifiants.data;
        const compte = await getCompte(email);
        // Pas de mot de passe en base = compte pas encore activé.
        if (!compte?.password) return null;
        if (!(await bcrypt.compare(password, compte.password))) return null;

        return { id: compte.id, email: compte.email, name: compte.name };
      },
    }),
    // Connexion par passkey : le navigateur a fait signer le challenge par l'appareil.
    Credentials({
      id: 'passkey',
      async authorize(credentials) {
        const reponse = ReponsePasskeySchema.safeParse(credentials?.reponse);
        if (!reponse.success) return null;

        const enseignantId = await verifierConnexion(reponse.data);
        const compte = enseignantId ? await getCompteParId(enseignantId) : undefined;
        if (!compte) return null;

        return { id: compte.id, email: compte.email, name: compte.name };
      },
    }),
    // Étudiants (heures d'autonomie) — VERSION DE TEST : nom + prénom, sans secret.
    Credentials({
      id: 'etudiant',
      async authorize(credentials) {
        const identite = IdentiteEtudiantSchema.safeParse(credentials);
        if (!identite.success) return null;

        const etudiant = await trouverEtudiant(identite.data.nom, identite.data.prenom);
        if (!etudiant) return null;

        return { id: etudiant.id, name: `${etudiant.prenom} ${etudiant.nom}`, profil: 'etudiant' };
      },
    }),
  ],
});
