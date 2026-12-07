import type { NextAuthConfig } from 'next-auth';

// Configuration partagée avec middleware.ts (pas d'accès à la base ici).
export const authConfig = {
  pages: {
    signIn: '/login',
  },
  // Rester connecté 30 jours : l'enseignant ne se reconnecte pas à chaque cours.
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    // Toute l'application est réservée aux comptes connectés, sauf /login et /activer.
    authorized({ auth, request: { nextUrl } }) {
      const connecte = !!auth?.user;
      // Lien d'activation : l'enseignant n'a pas encore de compte utilisable.
      if (nextUrl.pathname.startsWith('/activer/')) return true;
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
