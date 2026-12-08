import { CircleCheck, CircleX, Clock3, ScanLine } from "lucide-react";
import type { StatutPresence } from "@/app/lib/definitions";
import { cn } from "@/lib/utils";

interface StatutPointageProps {
  /** null = personne n'a encore affiché le QR pour cette heure d'autonomie. */
  statut: StatutPresence | null;
}

const STATUTS = {
  present: { icone: CircleCheck, titre: "Présence enregistrée", couleur: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-100" },
  retard: { icone: Clock3, titre: "Enregistré en retard", couleur: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100" },
  absent: { icone: CircleX, titre: "Pas encore pointé", couleur: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100" },
} as const;

/** Où en est l'élève pour l'heure d'autonomie en cours. */
export function StatutPointage({ statut }: StatutPointageProps) {
  const { icone: Icone, titre, couleur } = statut
    ? STATUTS[statut]
    : { icone: ScanLine, titre: "Séance pas encore ouverte", couleur: "bg-muted" };

  const aide =
    statut === "present" || statut === "retard"
      ? "Rien d'autre à faire."
      : "Scanne le QR affiché par un camarade avec l'appareil photo de ton téléphone.";

  return (
    <section className={cn("flex items-center gap-3 rounded-2xl p-4", couleur)}>
      <Icone className="size-7 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold">{titre}</p>
        <p className="text-sm opacity-80">{aide}</p>
      </div>
    </section>
  );
}
