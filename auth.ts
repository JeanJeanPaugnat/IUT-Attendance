import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { authConfig } from './auth.config';
import { sql } from '@/app/lib/db';

type CompteEnseignant = { id: string; email: string; name: string; password: string | null };

const IdentifiantsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6),
});

async function getCompte(email: string): Promise<CompteEnseignant | undefined> {
  const [compte] = await sql<CompteEnseignant[]>`
    SELECT id, email, prenom || ' ' || nom AS name, mot_de_passe AS password
    FROM enseignants
    WHERE lower(email) = ${email}`;
  return compte;
}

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
  ],
});
