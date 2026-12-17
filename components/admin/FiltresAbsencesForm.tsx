import Link from "next/link";
import { Download, Filter, RotateCcw } from "lucide-react";
import type { FiltresAbsences } from "@/app/lib/admin-absences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FiltresAbsencesFormProps {
  filtres: FiltresAbsences;
  ressources: string[];
}

const SELECT_CLASSE =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function construireUrlExport(filtres: FiltresAbsences): string {
  const params = new URLSearchParams();
  if (filtres.periode) params.set("periode", filtres.periode);
  if (filtres.nom) params.set("nom", filtres.nom);
  if (filtres.ressource) params.set("ressource", filtres.ressource);
  if (filtres.etat) params.set("etat", filtres.etat);
  const requete = params.toString();
  return requete ? `/api/admin/absences/export?${requete}` : "/api/admin/absences/export";
}

export function FiltresAbsencesForm({ filtres, ressources }: FiltresAbsencesFormProps) {
  const aDesFiltres = Boolean(filtres.periode || filtres.nom || filtres.ressource || filtres.etat);
  const urlExport = construireUrlExport(filtres);

  return (
    <form method="GET" action="/admin/absences" className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Filter className="size-4 text-primary" aria-hidden="true" />
          Filtrer les absences
        </h2>
        <a
          href={urlExport}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted"
        >
          <Download className="size-4" aria-hidden="true" />
          Exporter CSV
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <label htmlFor="filtre-nom" className="text-xs font-medium text-muted-foreground">
            Nom / Prénom
          </label>
          <Input
            id="filtre-nom"
            name="nom"
            defaultValue={filtres.nom ?? ""}
            placeholder="Rechercher un étudiant…"
            className="h-11 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="filtre-periode" className="text-xs font-medium text-muted-foreground">
            Semestre / Année
          </label>
          <select id="filtre-periode" name="periode" defaultValue={filtres.periode ?? ""} className={SELECT_CLASSE}>
            <option value="">Toutes les périodes</option>
            <optgroup label="Années de BUT">
              <option value="A1">BUT 1</option>
              <option value="A2">BUT 2</option>
              <option value="A3">BUT 3</option>
            </optgroup>
            <optgroup label="Semestres">
              <option value="S1">Semestre 1 (S1)</option>
              <option value="S2">Semestre 2 (S2)</option>
              <option value="S3">Semestre 3 (S3)</option>
              <option value="S4">Semestre 4 (S4)</option>
              <option value="S5">Semestre 5 (S5)</option>
              <option value="S6">Semestre 6 (S6)</option>
            </optgroup>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="filtre-ressource" className="text-xs font-medium text-muted-foreground">
            Ressource / SAÉ
          </label>
          <select
            id="filtre-ressource"
            name="ressource"
            defaultValue={filtres.ressource ?? ""}
            className={SELECT_CLASSE}
          >
            <option value="">Toutes les ressources</option>
            {ressources.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="filtre-etat" className="text-xs font-medium text-muted-foreground">
            État
          </label>
          <select id="filtre-etat" name="etat" defaultValue={filtres.etat ?? ""} className={SELECT_CLASSE}>
            <option value="">Tous les états</option>
            <option value="non_justifiee">Non justifiée (défaut, &lt; 48h)</option>
            <option value="en_attente">En attente de justification (&lt; 48h)</option>
            <option value="non_justifiee_expiree">Non justifiée (&gt; 48h)</option>
            <option value="justifiee">Justifiée</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="h-10 px-4">
          Appliquer les filtres
        </Button>
        {aDesFiltres && (
          <Link
            href="/admin/absences"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-muted"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Réinitialiser
          </Link>
        )}
      </div>
    </form>
  );
}
