// GET /photos/<uuid étudiant> : renvoie la photo d'un étudiant depuis le bucket privé.
// Le navigateur ne voit jamais l'adresse Supabase ni la clé secrète.

import { z } from 'zod';
import { getCompteConnecte } from '@/app/lib/enseignants';
import { getEtudiantConnecte, getEtudiantParId } from '@/app/lib/etudiants';
import { getPhotoEtudiant } from '@/app/lib/photos';

const IdSchema = z.string().uuid();

/**
 * Enseignants : toutes les photos. Étudiants : celles de leur promo seulement
 * (l'élève qui scanne en heure d'autonomie vérifie que le visage correspond).
 */
async function peutVoir(etudiantId: string): Promise<boolean> {
  if (await getCompteConnecte()) return true;
  const lecteur = await getEtudiantConnecte();
  if (!lecteur) return false;
  return (await getEtudiantParId(etudiantId))?.annee === lecteur.annee;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = IdSchema.safeParse((await params).id);
  if (!id.success) return new Response('Not found', { status: 404 });

  if (!(await peutVoir(id.data))) return new Response('Unauthorized', { status: 401 });

  try {
    const photo = await getPhotoEtudiant(id.data);
    if (!photo) return new Response('Not found', { status: 404 });

    return new Response(photo.body, {
      headers: {
        'Content-Type': photo.headers.get('Content-Type') ?? 'image/png',
        // « private » : gardée en cache par le navigateur de l'enseignant, jamais par un CDN.
        'Cache-Control': 'private, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (erreur) {
    console.error(`Photo ${id.data} indisponible :`, erreur);
    return new Response('Photo indisponible', { status: 502 });
  }
}
