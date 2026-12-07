import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { estAppelable, getCoursEnseignant } from "@/app/lib/calendar";
import { getEnseignants } from "@/app/lib/enseignants";
import { formaterDateHeureLocale, formaterHeure } from "@/app/lib/format";
import { cn } from "@/lib/utils";

interface PanneauTestProps {
  /** « NOM Prénom » de l'enseignant affiché (null s'il est introuvable). */
  prof: string | null;
  maintenant: Date;
}

/**
 * DÉVELOPPEMENT UNIQUEMENT, pour les admins : choisir l'enseignant et le moment simulés
 * (remplit ?prof= et ?quand= dans l'URL). N'est jamais affiché en production.
 */
export async function PanneauTest({ prof, maintenant }: PanneauTestProps) {
  if (process.env.NODE_ENV === "production") return null;

  const [enseignants, coursDuJour] = await Promise.all([
    getEnseignants(),
    prof ? getCoursEnseignant(prof, maintenant) : [],
  ]);

  function lien(quand: Date) {
    const params = new URLSearchParams({ quand: formaterDateHeureLocale(quand) });
    if (prof) params.set("prof", prof);
    return `/accueil?${params}`;
  }

  return (
    <details className="rounded-2xl border border-dashed border-amber-400 bg-amber-50 text-sm dark:bg-amber-950/30">
      <summary className="flex cursor-pointer items-center gap-2 p-3 font-medium">
        <FlaskConical className="size-4 text-amber-600" aria-hidden="true" />
        <span className="shrink-0">Mode test</span>
        <span className="truncate font-normal text-muted-foreground">
          {prof ?? "?"} · {formaterDateHeureLocale(maintenant).replace("T", " ")}
        </span>
      </summary>

      <div className="space-y-3 border-t border-dashed border-amber-400 p-3">
        <form action="/accueil" className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <select
            name="prof"
            defaultValue={prof ?? undefined}
            aria-label="Enseignant"
            className="h-10 rounded-lg border bg-background px-2"
          >
            {enseignants.map((e) => (
              <option key={e.id} value={e.nomIcs}>
                {e.nomIcs}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            name="quand"
            defaultValue={formaterDateHeureLocale(maintenant)}
            aria-label="Date et heure simulées"
            className="h-10 rounded-lg border bg-background px-2"
          />
          <button
            type="submit"
            className="h-10 rounded-lg bg-amber-500 px-4 font-medium text-white hover:bg-amber-600"
          >
            Afficher
          </button>
        </form>

        <div className="space-y-1.5">
          <p className="text-muted-foreground">
            Cours de ce jour ({coursDuJour.length}) — cliquer pour s&apos;y placer :
          </p>
          <div className="flex flex-wrap gap-1.5">
            {coursDuJour.map((c) => (
              <Link
                key={c.uid}
                href={lien(c.debut)}
                className={cn(
                  "rounded-full border bg-background px-2.5 py-1 hover:bg-muted",
                  !estAppelable(c) && "line-through opacity-50"
                )}
              >
                {formaterHeure(c.debut)} {c.code} {c.type}
              </Link>
            ))}
            <Link href={lien(new Date())} className="rounded-full px-2.5 py-1 text-amber-700 underline">
              Maintenant
            </Link>
          </div>
        </div>
      </div>
    </details>
  );
}
