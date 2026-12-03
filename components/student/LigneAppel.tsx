import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { EleveAppel } from "@/app/lib/appel";
import type { StatutPresence } from "@/app/lib/definitions";
import { initiales } from "@/app/lib/format";
import { cn } from "@/lib/utils";

export const OPTIONS_STATUT = [
  {
    valeur: "present",
    libelle: "Présent",
    court: "P",
    actif: "has-checked:bg-emerald-600 has-checked:text-white",
  },
  {
    valeur: "retard",
    libelle: "Retard",
    court: "R",
    actif: "has-checked:bg-amber-500 has-checked:text-white",
  },
  {
    valeur: "absent",
    libelle: "Absent",
    court: "A",
    actif: "has-checked:bg-red-600 has-checked:text-white",
  },
] satisfies { valeur: StatutPresence; libelle: string; court: string; actif: string }[];

const FOND_LIGNE = {
  present: "",
  retard: "bg-amber-50 dark:bg-amber-950/30",
  absent: "bg-red-50 dark:bg-red-950/30",
} satisfies Record<StatutPresence, string>;

interface LigneAppelProps {
  eleve: EleveAppel;
  statut: StatutPresence;
  onChange: (statut: StatutPresence) => void;
}

/** Un élève et ses 3 boutons radio Présent / Retard / Absent (champ `statut-<id>`). */
export function LigneAppel({ eleve, statut, onChange }: LigneAppelProps) {
  const nomComplet = `${eleve.prenom} ${eleve.nom}`;

  return (
    <li className={cn("flex items-center gap-3 p-3 transition-colors", FOND_LIGNE[statut])}>
      <Avatar className="size-12">
        {eleve.aPhoto && (
          <AvatarImage src={`/photos/${eleve.id}`} alt="" loading="lazy" />
        )}
        <AvatarFallback>{initiales(eleve.prenom, eleve.nom)}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{eleve.prenom}</p>
        <p className="flex items-center gap-1.5 truncate text-sm uppercase text-muted-foreground">
          {eleve.nom}
          <Badge variant="outline" className="normal-case">{eleve.groupe}</Badge>
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={`Statut de ${nomComplet}`}
        className="flex shrink-0 gap-1 rounded-xl bg-muted p-1"
      >
        {OPTIONS_STATUT.map((option) => (
          <label
            key={option.valeur}
            title={option.libelle}
            className={cn(
              "flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg px-2 text-sm font-semibold text-muted-foreground transition-colors select-none",
              "has-focus-visible:ring-2 has-focus-visible:ring-ring",
              option.actif
            )}
          >
            <input
              type="radio"
              name={`statut-${eleve.id}`}
              value={option.valeur}
              checked={statut === option.valeur}
              onChange={() => onChange(option.valeur)}
              className="sr-only"
            />
            <span aria-hidden="true" className="sm:hidden">{option.court}</span>
            <span className="max-sm:sr-only">{option.libelle}</span>
          </label>
        ))}
      </div>
    </li>
  );
}
