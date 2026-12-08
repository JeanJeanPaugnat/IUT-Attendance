import type { NextAuthConfig } from 'next-auth';

// Configuration partagée avec middleware.ts (pas d'accès à la base ici).
export const authConfig = {
  pages: {
    signIn: '/login',
  },
  // Rester connecté 30 jours : l'enseignant ne se reconnecte pas à chaque cours.
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    /**
     * Toute l'application est réservée aux comptes connectés, sauf les pages de connexion
     * et /activer. Chacun reste dans son espace : /etudiant pour les étudiants, le reste
     * pour les enseignants.
     */
    authorized({ auth, request: { nextUrl } }) {
      const chemin = nextUrl.pathname;
      const profil = auth?.user ? auth.user.profil : null;
      const accueil = profil === 'etudiant' ? '/etudiant' : '/accueil';

      // Lien d'activation : l'enseignant n'a pas encore de compte utilisable.
      if (chemin.startsWith('/activer/')) return true;

      if (chemin.startsWith('/login') || chemin.startsWith('/etudiant/connexion')) {
        return profil ? Response.redirect(new URL(accueil, nextUrl)) : true;
      }

      const espaceEtudiant = chemin.startsWith('/etudiant');
      if (!profil) {
        if (!espaceEtudiant) return false; // false = redirection vers /login
        // On revient sur la page demandée après la connexion.
        const connexion = new URL('/etudiant/connexion', nextUrl);
        connexion.searchParams.set('callbackUrl', chemin + nextUrl.search);
        return Response.redirect(connexion);
      }

      // Photos : partagées, la route vérifie elle-même qui peut voir quoi.
      if (chemin.startsWith('/photos/')) return true;

      if (espaceEtudiant !== (profil === 'etudiant')) {
        return Response.redirect(new URL(accueil, nextUrl));
      }
      return true;
    },
    // Le profil est gardé dans le jeton à la connexion (absent = ancien jeton enseignant).
    jwt({ token, user }) {
      if (user) token.profil = user.profil ?? 'enseignant';
      return token;
    },
    // L'id du compte (token.sub) et son profil sont exposés dans la session.
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.profil = token.profil ?? 'enseignant';
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
