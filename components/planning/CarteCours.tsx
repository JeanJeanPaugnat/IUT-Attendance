import { Clock3, MapPin, Users } from "lucide-react";
import type { CoursActuel } from "@/app/lib/calendar";
import { formaterHeure, formaterPublic } from "@/app/lib/format";
import { Apparition } from "@/components/effets/Apparition";
import { Halo } from "@/components/effets/Halo";
import { cn } from "@/lib/utils";

interface CarteCoursProps {
  cours: CoursActuel["cours"];
  statut: CoursActuel["statut"];
  nombreEleves: number;
  className?: string;
}

const STATUTS = {
  "en-cours": "En cours",
  "a-venir": "À venir",
} satisfies Record<CoursActuel["statut"], string>;

const PUCE = "surface inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm";

/** Le cours affiché : un halo parcourt sa bordure tant qu'il a lieu. */
export function CarteCours({ cours, statut, nombreEleves, className }: CarteCoursProps) {
  const enCours = statut === "en-cours";

  return (
    <Apparition rang={3} className={className}>
      <Halo active={enCours} colorVariant="colorful" borderRadius={28} strength={0.8}>
        <article className="relative overflow-hidden rounded-[28px] border bg-linear-to-br from-violet-500/25 via-card to-sky-500/10 p-5">
          {/* Reflet coloré dans le coin. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-fuchsia-500/25 blur-3xl"
          />

          <div className="relative space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-xs tracking-widest uppercase">
                <span className="relative flex size-2">
                  {enCours && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-present opacity-75 motion-reduce:hidden" />
                  )}
                  <span className={cn("relative size-2 rounded-full", enCours ? "bg-present" : "bg-muted-foreground")} />
                </span>
                {STATUTS[statut]}
              </span>

              <div className="flex gap-1.5">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium">{cours.type}</span>
                {cours.evaluation && (
                  <span className="rounded-full bg-retard/20 px-2.5 py-0.5 text-xs font-medium text-retard">
                    Évaluation
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight">{cours.code}</h2>
              <p className="text-sm text-muted-foreground">{formaterPublic(cours)}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className={PUCE}>
                <Clock3 className="size-4 text-violet-300" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  {formaterHeure(cours.debut)} – {formaterHeure(cours.fin)}
                </span>
              </span>
              <span className={PUCE}>
                <Users className="size-4 text-sky-300" aria-hidden="true" />
                {nombreEleves} élève{nombreEleves > 1 ? "s" : ""}
              </span>
              {cours.salle && (
                <span className={PUCE}>
                  <MapPin className="size-4 text-fuchsia-300" aria-hidden="true" />
                  {cours.salle}
                </span>
              )}
            </div>
          </div>
        </article>
      </Halo>
    </Apparition>
  );
}
