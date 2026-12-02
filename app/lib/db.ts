// Connexion unique à Supabase PostgreSQL, partagée par toute l'app.
// À n'utiliser que côté serveur (Server Components, Server Actions, routes).

import postgres from 'postgres';

// `prepare: false` : obligatoire avec le pooler de Supabase (mode transaction).
export const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require', prepare: false });
