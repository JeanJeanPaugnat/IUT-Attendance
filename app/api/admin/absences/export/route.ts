import type { NextRequest } from 'next/server';
import { genererCsvAbsences, getAbsencesAdmin } from '@/app/lib/admin-absences';
import { getCompteConnecte } from '@/app/lib/enseignants';

export async function GET(request: NextRequest) {
  const compte = await getCompteConnecte();
  if (compte?.role !== 'admin') {
    return Response.json({ erreur: 'Accès réservé aux administrateurs.' }, { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const { absences } = await getAbsencesAdmin({
    periode: params.get('periode') ?? undefined,
    nom: params.get('nom') ?? undefined,
    ressource: params.get('ressource') ?? undefined,
    etat: params.get('etat') ?? undefined,
  });

  const csv = genererCsvAbsences(absences);
  const dateJour = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="absences-${dateJour}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
