import { Clock3, MapPin, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CoursActuel } from "@/app/lib/calendar";
import { formaterHeure, formaterPublic } from "@/app/lib/format";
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

export function CarteCours({
  cours,
  statut,
  nombreEleves,
  className,
}: CarteCoursProps) {
  return (
    <Card
      className={cn(
        "gap-0 rounded-3xl border-0 bg-primary py-0 text-primary-foreground shadow-none ring-0",
        className
      )}
    >
      <CardContent className="space-y-5 p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "size-2 rounded-full",
                statut === "en-cours"
                  ? "bg-green-400"
                  : "bg-primary-foreground/50"
              )}
            />
            <span className="text-sm">{STATUTS[statut]}</span>
          </div>

          <div className="flex gap-1.5">
            <Badge variant="secondary" className="rounded-full">
              {cours.type}
            </Badge>
            {cours.evaluation && (
              <Badge variant="secondary" className="rounded-full">
                Évaluation
              </Badge>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-semibold">{cours.code}</h2>
          <p className="text-sm text-primary-foreground/70">
            {formaterPublic(cours)}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Clock3 className="size-4" aria-hidden="true" />
            <span>
              {formaterHeure(cours.debut)} - {formaterHeure(cours.fin)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Users className="size-4" aria-hidden="true" />
            <span>
              {nombreEleves} élève{nombreEleves > 1 ? "s" : ""}
            </span>
          </div>

          {cours.salle && (
            <div className="flex items-center gap-2">
              <MapPin className="size-4" aria-hidden="true" />
              <span>{cours.salle}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
