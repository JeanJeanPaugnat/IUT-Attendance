import NextAuth from 'next-auth';
import { authConfig } from './auth.config';

// Next 15 : « middleware.ts » (renommé « proxy.ts » à partir de Next 16).
export default NextAuth(authConfig).auth;

export const config = {
  // Tout passe par le contrôle de connexion, sauf les routes API et les fichiers statiques.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
};