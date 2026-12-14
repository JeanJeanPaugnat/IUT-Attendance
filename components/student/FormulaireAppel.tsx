"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { CircleAlert, CircleCheck, Users } from "lucide-react";
import { enregistrerAppel } from "@/app/lib/actions";
import type { Appel, EleveAppel } from "@/app/lib/appel";
import type { StatutPresence } from "@/app/lib/definitions";
import { Button } from "@/components/ui/button";
import { LigneAppel } from "./LigneAppel";
import { cn } from "@/lib/utils";

function pluriel(nombre: number, mot: string): string {
  return nombre > 1 ? `${mot}s` : mot;
}

interface FormulaireAppelProps {
  coursUid: string;
  eleves: EleveAppel[];
  /** Appel déjà enregistré (fait ou non, et ses retards / absences). */
  appel: Appel;
}

export function FormulaireAppel({ coursUid, eleves, appel }: FormulaireAppelProps) {
  // Tout le monde est présent par défaut : l'enseignant ne touche que les exceptions.
  const [statuts, setStatuts] = useState<Record<string, StatutPresence>>(() =>
    Object.fromEntries(eleves.map((e) => [e.id, appel.presences[e.id] ?? "present"]))
  );
  const [etat, action, enCours] = useActionState(
    enregistrerAppel.bind(null, coursUid),
    null
  );
  const dejaFait = appel.fait;

  function changerStatut(id: string, statut: StatutPresence) {
    setStatuts((precedents) => ({ ...precedents, [id]: statut }));
  }

  // Envoi via onSubmit (et non `action={...}`) : React 19 réinitialise le formulaire
  // après une action, ce qui remettait visuellement tous les élèves « présent ».
  function valider(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const donnees = new FormData(evenement.currentTarget);
    startTransition(() => action(donnees));
  }

  const total = { present: 0, retard: 0, absent: 0 };
  for (const statut of Object.values(statuts)) total[statut]++;

  return (
    <form onSubmit={valider} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Appel</h2>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-emerald-700">{total.present}</span> {pluriel(total.present, "présent")} ·{" "}
          <span className="font-semibold text-amber-600">{total.retard}</span> {pluriel(total.retard, "retard")} ·{" "}
          <span className="font-semibold text-red-600">{total.absent}</span> {pluriel(total.absent, "absent")}
        </p>
      </div>

      {!dejaFait && (
        <p className="text-sm text-muted-foreground">
          Tous les élèves sont présents par défaut : indiquez seulement les retards et les absents.
        </p>
      )}

      <ul className="divide-y overflow-hidden rounded-2xl border">
        {eleves.map((eleve) => (
          <LigneAppel
            key={eleve.id}
            eleve={eleve}
            statut={statuts[eleve.id]}
            onChange={(statut) => changerStatut(eleve.id, statut)}
          />
        ))}
      </ul>

      {/* Barre d'action collée en bas de l'écran : toujours à portée de pouce. */}
      <div className="sticky bottom-0 -mx-4 space-y-2 border-t bg-background/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        {etat && (
          <p
            role="status"
            className={cn(
              "flex items-center gap-2 text-sm font-medium",
              etat.succes ? "text-emerald-700" : "text-destructive"
            )}
          >
            {etat.succes ? (
              <CircleCheck className="size-4" aria-hidden="true" />
            ) : (
              <CircleAlert className="size-4" aria-hidden="true" />
            )}
            {etat.message}
          </p>
        )}
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={enCours}>
          {enCours
            ? "Enregistrement…"
            : dejaFait
              ? "Mettre à jour l'appel"
              : "Valider l'appel"}
        </Button>
      </div>
    </form>
  );
}
