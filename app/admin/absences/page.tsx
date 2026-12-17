import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import {
  getAbsencesAdmin,
  getCoursPourAjout,
  getEtudiantsPourAjout,
} from "@/app/lib/admin-absences";
import { getCompteConnecte } from "@/app/lib/enseignants";
import { CarteAbsenceAdmin } from "@/components/admin/CarteAbsenceAdmin";
import { FiltresAbsencesForm } from "@/components/admin/FiltresAbsencesForm";
import { FormulaireAjoutAbsence } from "@/components/admin/FormulaireAjoutAbsence";
import { EtatVide } from "@/components/EtatVide";

export const metadata: Metadata = { title: "Absences — Administration" };

interface PageProps {
  searchParams: Promise<{
    periode?: string;
    nom?: string;
    ressource?: string;
    etat?: string;
  }>;
}

export default async function AdminAbsencesPage({ searchParams }: PageProps) {
  if ((await getCompteConnecte())?.role !== "admin") notFound();

  const filtres = await searchParams;
  const [{ absences, ressources, stats }, etudiants, cours] = await Promise.all([
    getAbsencesAdmin(filtres),
    getEtudiantsPourAjout(),
    getCoursPourAjout(),
  ]);

  return (
    <div className="space-y-6">
      <section aria-label="Résumé" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Absences affichées</p>
          <p className="mt-1 text-2xl font-semibold">{stats.total}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">En attente (&lt; 48h)</p>
          <p className="mt-1 text-2xl font-semibold text-amber-600">{stats.enAttente}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Non justifiées (&gt; 48h)</p>
          <p className="mt-1 text-2xl font-semibold text-destructive">{stats.expirees}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Justifiées</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700">{stats.justifiees}</p>
        </div>
      </section>

      <FiltresAbsencesForm filtres={filtres} ressources={ressources} />

      <FormulaireAjoutAbsence etudiants={etudiants} cours={cours} />

      <section className="space-y-3">
        <h2 className="font-semibold">
          Liste des absences{" "}
          <span className="font-normal text-muted-foreground">({absences.length})</span>
        </h2>

        {absences.length > 0 ? (
          <ul className="space-y-3">
            {absences.map((absence) => (
              <CarteAbsenceAdmin
                key={`${absence.coursUid}-${absence.etudiantId}-${absence.etatStocke}-${absence.modifieLe?.getTime() ?? 0}`}
                absence={absence}
              />
            ))}
          </ul>
        ) : (
          <EtatVide
            icone={ClipboardCheck}
            titre="Aucune absence trouvée"
            description="Aucune absence ne correspond aux filtres sélectionnés."
          />
        )}
      </section>
    </div>
  );
}
