// Routes internes de NextAuth (/api/auth/session, /api/auth/csrf, …).
import { handlers } from '@/auth';

export const { GET, POST } = handlers;
