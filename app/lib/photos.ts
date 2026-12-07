// Photos des étudiants, stockées dans un bucket Supabase PRIVÉ.
// À n'utiliser que côté serveur : la clé secrète ne doit jamais arriver au navigateur.
// Le navigateur passe par la route /photos/[id], qui vérifie les droits.

import 'server-only';
import { sql } from './db';

export const BUCKET_PHOTOS = 'photos-etudiant';

/** Nom du fichier de la photo d'un étudiant (« <uuid>.png »), ou null s'il n'en a pas. */
async function getNomFichier(etudiantId: string): Promise<string | null> {
  const [objet] = await sql<{ name: string }[]>`
    SELECT name FROM storage.objects
    WHERE bucket_id = ${BUCKET_PHOTOS} AND name LIKE ${`${etudiantId}.%`}
    LIMIT 1`;
  return objet?.name ?? null;
}

/** Télécharge la photo d'un étudiant depuis Supabase Storage, ou null s'il n'en a pas. */
export async function getPhotoEtudiant(etudiantId: string): Promise<Response | null> {
  const nom = await getNomFichier(etudiantId);
  if (!nom) return null;

  const url = process.env.SUPABASE_URL;
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (!url || !cle) throw new Error('SUPABASE_URL ou SUPABASE_SECRET_KEY manquant dans le .env');

  const reponse = await fetch(`${url}/storage/v1/object/${BUCKET_PHOTOS}/${nom}`, {
    headers: { apikey: cle, Authorization: `Bearer ${cle}` },
    cache: 'no-store',
  });
  if (!reponse.ok) throw new Error(`Supabase Storage : HTTP ${reponse.status}`);
  return reponse;
}
