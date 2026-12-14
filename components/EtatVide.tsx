import type { LucideIcon } from "lucide-react";
import { Apparition } from "@/components/effets/Apparition";

interface EtatVideProps {
  icone: LucideIcon;
  titre: string;
  description?: string;
}

/** Message centré quand il n'y a rien à afficher (pas de cours, pas d'élève…). */
export function EtatVide({ icone: Icone, titre, description }: EtatVideProps) {
  return (
    <div className="surface flex flex-col items-center gap-3 rounded-[28px] px-6 py-12 text-center">
      <Apparition>
        <span className="relative grid size-16 place-items-center rounded-2xl bg-linear-to-br from-violet-500/30 to-sky-500/20 ring-1 ring-white/10">
          <span aria-hidden="true" className="absolute inset-0 rounded-2xl bg-violet-500/30 blur-xl" />
          <Icone className="relative size-7 text-violet-200" aria-hidden="true" />
        </span>
      </Apparition>
      <Apparition rang={1}>
        <p className="text-lg font-semibold">{titre}</p>
      </Apparition>
      {description && (
        <Apparition rang={2}>
          <p className="max-w-xs text-sm text-muted-foreground">{description}</p>
        </Apparition>
      )}
    </div>
  );
}
