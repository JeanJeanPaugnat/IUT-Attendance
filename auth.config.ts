import type { NextAuthConfig } from 'next-auth';

// Configuration partagée avec le proxy (pas d'accès à la base ici).
export const authConfig = {
  pages: {
    signIn: '/login',
  },
  // Rester connecté 30 jours : l'enseignant ne se reconnecte pas à chaque cours.
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    // Toute l'application est réservée aux comptes connectés, sauf /login.
    authorized({ auth, request: { nextUrl } }) {
      const connecte = !!auth?.user;
      if (nextUrl.pathname.startsWith('/login')) {
        return connecte ? Response.redirect(new URL('/accueil', nextUrl)) : true;
      }
      return connecte; // false = redirection vers /login
    },
    // L'id de l'enseignant (token.sub) est exposé dans la session.
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
