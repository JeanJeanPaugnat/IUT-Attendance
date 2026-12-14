import { CircleX, ScanLine } from "lucide-react";
import type { StatutPresence } from "@/app/lib/definitions";
import { CheckSucces } from "@/components/effets/CheckSucces";
import { cn } from "@/lib/utils";

interface StatutPointageProps {
  /** null = personne n'a encore ouvert le scanner pour cette heure d'autonomie. */
  statut: StatutPresence | null;
}

const STATUTS = {
  present: { titre: "Présence enregistrée", couleur: "text-present", fond: "from-present/20" },
  retard: { titre: "Enregistré en retard", couleur: "text-retard", fond: "from-retard/20" },
  absent: { titre: "Pas encore scanné", couleur: "text-absent", fond: "from-absent/15" },
} as const;

/** Où en est l'élève pour l'heure d'autonomie en cours. */
export function StatutPointage({ statut }: StatutPointageProps) {
  const pointe = statut === "present" || statut === "retard";
  const { titre, couleur, fond } = statut
    ? STATUTS[statut]
    : { titre: "Personne ne scanne encore", couleur: "text-muted-foreground", fond: "from-white/5" };

  return (
    <section
      // Nouvelle clé au changement de statut : le bloc rejoue son entrée.
      key={statut ?? "aucun"}
      className={cn("surface t-toast-in flex items-center gap-4 rounded-3xl bg-linear-to-r to-transparent p-4", fond)}
    >
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl bg-current/15", couleur)}>
        {pointe ? (
          <CheckSucces className="size-7" />
        ) : statut ? (
          <CircleX className="size-6" aria-hidden="true" />
        ) : (
          <ScanLine className="size-6" aria-hidden="true" />
        )}
      </span>
      <div className="space-y-0.5">
        <p className={cn("font-semibold", pointe && couleur)}>{titre}</p>
        <p className="text-sm text-muted-foreground">
          {pointe ? "Rien d'autre à faire." : "Montre ton QR à l'élève qui scanne pour le groupe."}
        </p>
      </div>
    </section>
  );
}
