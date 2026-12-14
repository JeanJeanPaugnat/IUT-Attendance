import type { EleveAppel } from "@/app/lib/appel";
import type { StatutPresence } from "@/app/lib/definitions";
import { initiales } from "@/app/lib/format";
import { CheckSucces } from "@/components/effets/CheckSucces";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const GROUPES = [
  { statut: "absent", titre: "Absents", couleur: "text-absent", anneau: "ring-absent" },
  { statut: "retard", titre: "En retard", couleur: "text-retard", anneau: "ring-retard" },
] satisfies { statut: StatutPresence; titre: string; couleur: string; anneau: string }[];

interface RecapAppelProps {
  eleves: EleveAppel[];
  statuts: Record<string, StatutPresence>;
}

/** Vue laissée par la vague après l'enregistrement : le bilan de l'appel. */
export function RecapAppel({ eleves, statuts }: RecapAppelProps) {
  const presents = eleves.filter((e) => statuts[e.id] === "present").length;

  return (
    <section className="surface space-y-6 rounded-[28px] bg-linear-to-b from-present/15 to-transparent p-6">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-present/15 text-present">
          <CheckSucces className="size-8" />
        </span>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Appel enregistré</h2>
          <p className="text-sm text-muted-foreground">
            <span className="font-mono font-semibold text-present">{presents}</span> présent{presents > 1 ? "s" : ""} sur{" "}
            <span className="font-mono">{eleves.length}</span>
          </p>
        </div>
      </div>

      {GROUPES.map(({ statut, titre, couleur, anneau }) => {
        const liste = eleves.filter((e) => statuts[e.id] === statut);
        if (!liste.length) return null;
        return (
          <div key={statut} className="space-y-2">
            <h3 className={cn("font-mono text-xs tracking-widest uppercase", couleur)}>
              {titre} · {liste.length}
            </h3>
            <ul className="space-y-2">
              {liste.map((eleve) => (
                <li key={eleve.id} className="flex items-center gap-3">
                  <Avatar className={cn("size-9 ring-2 ring-offset-2 ring-offset-card", anneau)}>
                    {eleve.aPhoto && <AvatarImage src={`/photos/${eleve.id}`} alt="" />}
                    <AvatarFallback className="bg-secondary text-xs font-semibold">
                      {initiales(eleve.prenom, eleve.nom)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-sm">
                    {eleve.prenom} <span className="uppercase">{eleve.nom}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {presents === eleves.length && (
        <p className="text-sm text-muted-foreground">Tout le monde est là.</p>
      )}
    </section>
  );
}
