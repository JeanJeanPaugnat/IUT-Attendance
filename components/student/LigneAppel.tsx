import type { CSSProperties } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { EleveAppel } from "@/app/lib/appel";
import type { StatutPresence } from "@/app/lib/definitions";
import { initiales } from "@/app/lib/format";
import { cn } from "@/lib/utils";

export const OPTIONS_STATUT = [
  { valeur: "present", libelle: "Présent", court: "P" },
  { valeur: "retard", libelle: "Retard", court: "R" },
  { valeur: "absent", libelle: "Absent", court: "A" },
] satisfies { valeur: StatutPresence; libelle: string; court: string }[];

/** Couleur de chaque statut : pastille, anneau de l'avatar et teinte de la ligne. */
const STYLE_STATUT = {
  present: {
    pastille: "bg-present shadow-[0_0_18px] shadow-present/50",
    anneau: "ring-present/60",
    ligne: "",
  },
  retard: {
    pastille: "bg-retard shadow-[0_0_18px] shadow-retard/50",
    anneau: "ring-retard",
    ligne: "bg-retard/8",
  },
  absent: {
    pastille: "bg-absent shadow-[0_0_18px] shadow-absent/50",
    anneau: "ring-absent",
    ligne: "bg-absent/8",
  },
} satisfies Record<StatutPresence, { pastille: string; anneau: string; ligne: string }>;

interface LigneAppelProps {
  eleve: EleveAppel;
  statut: StatutPresence;
  onChange: (statut: StatutPresence) => void;
  /** Rang dans la liste, pour l'entrée en cascade. */
  rang?: number;
  /** Joue l'entrée en cascade au montage (non quand la liste revient après le bilan). */
  entree?: boolean;
}

/** Un élève et ses 3 boutons radio Présent / Retard / Absent (champ `statut-<id>`). */
export function LigneAppel({ eleve, statut, onChange, rang = 0, entree = true }: LigneAppelProps) {
  const nomComplet = `${eleve.prenom} ${eleve.nom}`;
  const style = STYLE_STATUT[statut];
  const rangActif = OPTIONS_STATUT.findIndex((option) => option.valeur === statut);

  return (
    <li
      className={cn(entree && "t-stagger-line", "flex items-center gap-3 p-3 transition-colors duration-250", style.ligne)}
      // Cascade plafonnée : les longues listes n'attendent pas.
      style={{ "--i": Math.min(rang, 12) } as CSSProperties}
    >
      <Avatar className={cn("size-12 ring-2 ring-offset-2 ring-offset-card transition-shadow duration-250", style.anneau)}>
        {eleve.aPhoto && <AvatarImage src={`/photos/${eleve.id}`} alt="" loading="lazy" />}
        <AvatarFallback className="bg-secondary font-semibold">{initiales(eleve.prenom, eleve.nom)}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{eleve.prenom}</p>
        <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground uppercase">
          {eleve.nom}
          <span className="rounded-md bg-white/8 px-1.5 py-px font-mono text-[0.7rem] normal-case">{eleve.groupe}</span>
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={`Statut de ${nomComplet}`}
        className="t-tabs w-34 shrink-0 rounded-2xl bg-black/30 p-1 ring-1 ring-white/8 sm:w-64"
      >
        {/* Pastille qui glisse vers le statut choisi (transitions.dev : « Tabs sliding »). */}
        <span
          aria-hidden="true"
          className={cn("t-tabs-pill rounded-xl", style.pastille)}
          style={{ "--rang": rangActif } as CSSProperties}
        />
        {OPTIONS_STATUT.map((option) => (
          <label
            key={option.valeur}
            title={option.libelle}
            className={cn(
              "t-tab flex h-10 cursor-pointer items-center justify-center rounded-xl text-sm font-semibold text-muted-foreground select-none",
              "has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring active:scale-95",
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
