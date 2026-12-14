import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { concerne, estAutonomie } from "@/app/lib/autonomie";
import { getCoursDuJour } from "@/app/lib/calendar";
import type { Etudiant } from "@/app/lib/definitions";
import { formaterDateHeureLocale, formaterHeure } from "@/app/lib/format";

interface PanneauTestEtudiantProps {
  etudiant: Etudiant;
  maintenant: Date;
}

/**
 * Se placer à un autre moment (remplit ?quand= dans l'URL), par ex. pendant une heure d'autonomie.
 * Affiché seulement pour un compte de test (voir app/lib/mode-test.ts).
 */
export async function PanneauTestEtudiant({ etudiant, maintenant }: PanneauTestEtudiantProps) {
  const autonomies = (await getCoursDuJour(maintenant, etudiant.annee)).filter(
    (c) => estAutonomie(c) && concerne(c, etudiant)
  );

  function lien(quand: Date) {
    return `/etudiant?${new URLSearchParams({ quand: formaterDateHeureLocale(quand) })}`;
  }

  return (
    <details className="rounded-2xl border border-dashed border-amber-400 bg-amber-50 text-sm dark:bg-amber-950/30">
      <summary className="flex cursor-pointer items-center gap-2 p-3 font-medium">
        <FlaskConical className="size-4 text-amber-600" aria-hidden="true" />
        <span className="shrink-0">Mode test</span>
        <span className="truncate font-normal text-muted-foreground">
          {formaterDateHeureLocale(maintenant).replace("T", " ")}
        </span>
      </summary>

      <div className="space-y-3 border-t border-dashed border-amber-400 p-3">
        <form action="/etudiant" className="flex gap-2">
          <input
            type="datetime-local"
            name="quand"
            defaultValue={formaterDateHeureLocale(maintenant)}
            aria-label="Date et heure simulées"
            className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-2"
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
            Heures d&apos;autonomie de ce jour ({autonomies.length}) — cliquer pour s&apos;y placer :
          </p>
          <div className="flex flex-wrap gap-1.5">
            {autonomies.map((c) => (
              <Link
                key={c.uid}
                href={lien(c.debut)}
                className="rounded-full border bg-background px-2.5 py-1 hover:bg-muted"
              >
                {formaterHeure(c.debut)} {c.code}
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
