import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import bcrypt from 'bcrypt';
import { sql } from '@/app/lib/db';

// À revoir à l'étape 3 (connexion) : méthode d'authentification à choisir.
type CompteEnseignant = { id: string; email: string; name: string; password: string | null };

async function getUser(email: string): Promise<CompteEnseignant | undefined> {
  try {
    const user = await sql<CompteEnseignant[]>`
      SELECT id, email, prenom || ' ' || nom AS name, mot_de_passe AS password
      FROM enseignants WHERE email = ${email}`;
    return user[0];
  } catch (error) {
    console.error('Failed to fetch user:', error);
    throw new Error('Failed to fetch user.');
  }
}
 
export const { auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
        async authorize(credentials) {
            const parsedCredentials = z
            .object({ email: z.string().email(), password: z.string().min(6) })
            .safeParse(credentials);
 
        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;
          const user = await getUser(email);
          if (!user?.password) return null;
          const passwordsMatch  = await bcrypt.compare(password, user.password);
          if (passwordsMatch) return { id: user.id, email: user.email, name: user.name };
        }
        console.log('Invalid credentials');
        return null;
    },
    })
],
});