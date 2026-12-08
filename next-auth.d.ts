import type { DefaultSession } from 'next-auth';

/** Qui est connecté : un enseignant (appel, admin) ou un étudiant (heures d'autonomie). */
type Profil = 'enseignant' | 'etudiant';

declare module 'next-auth' {
  interface User {
    profil?: Profil;
  }
  interface Session {
    user: { profil: Profil } & DefaultSession['user'];
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    profil?: Profil;
  }
}
