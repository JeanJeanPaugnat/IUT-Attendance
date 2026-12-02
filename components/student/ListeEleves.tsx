import { Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { EleveAppel } from "@/app/lib/appel";
import { initiales } from "@/app/lib/format";

interface ListeElevesProps {
  eleves: EleveAppel[];
}

export function ListeEleves({ eleves }: ListeElevesProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Users className="size-5 text-primary" aria-hidden="true" />
        <h2 className="text-lg font-semibold">Élèves</h2>
        <Badge variant="secondary">{eleves.length}</Badge>
      </div>

      <ul className="divide-y rounded-2xl border">
        {eleves.map((eleve) => (
          <li key={eleve.id} className="flex items-center gap-3 p-3">
            <Avatar className="size-10">
              <AvatarFallback>{initiales(eleve.prenom, eleve.nom)}</AvatarFallback>
            </Avatar>
            <p className="min-w-0 flex-1 truncate">
              <span className="font-medium">{eleve.prenom}</span>{" "}
              <span className="uppercase text-muted-foreground">{eleve.nom}</span>
            </p>
            <Badge variant="outline">{eleve.groupe}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}
