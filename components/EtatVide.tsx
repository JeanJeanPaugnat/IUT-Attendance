import type { LucideIcon } from "lucide-react";

interface EtatVideProps {
  icone: LucideIcon;
  titre: string;
  description?: string;
}

/** Message centré quand il n'y a rien à afficher (pas de cours, pas d'élève…). */
export function EtatVide({ icone: Icone, titre, description }: EtatVideProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl bg-muted px-6 py-10 text-center">
      <Icone className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-semibold">{titre}</p>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
