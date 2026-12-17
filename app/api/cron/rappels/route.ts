import type { NextRequest } from 'next/server';
import { executerRappelsAutomatiques } from '@/app/lib/rappels';

export const dynamic = 'force-dynamic';

/**
 * Route déclenchée périodiquement (Vercel Cron toutes les heures).
 * Sécurisée par `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const entete = request.headers.get('authorization');

  if (!secret || entete !== `Bearer ${secret}`) {
    return Response.json({ erreur: 'Non autorisé.' }, { status: 401 });
  }

  const resume = await executerRappelsAutomatiques();
  return Response.json(resume);
}
