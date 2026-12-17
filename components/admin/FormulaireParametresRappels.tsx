"use client";

import { useActionState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle, Save } from "lucide-react";
import { enregistrerParametresRappelsAction } from "@/app/lib/actions";
import type { ParametresRappels } from "@/app/lib/rappels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface FormulaireParametresRappelsProps {
  parametres: ParametresRappels;
}

const formateurDateHeure = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "medium",
  timeStyle: "short",
});

export function FormulaireParametresRappels({ parametres }: FormulaireParametresRappelsProps) {
  const [etat, action, enCours] = useActionState(enregistrerParametresRappelsAction, null);

  return (
    <form action={action} className="space-y-4 rounded-2xl border bg-card p-4">
      <div>
        <h2 className="font-semibold">Fréquence des rappels (fenêtre de 48h)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Un étudiant absent reçoit un mail automatique toutes les X heures pendant 48h pour justifier son absence,
          puis un mail final après 48h indiquant qu&apos;elle n&apos;est plus justifiable.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="intervalle-heures" className="text-xs font-medium text-muted-foreground">
            Intervalle entre deux rappels (en heures, 1 à 48)
          </label>
          <Input
            id="intervalle-heures"
            name="intervalleHeures"
            type="number"
            min={1}
            max={48}
            required
            defaultValue={parametres.intervalleHeures}
            className="h-11 text-base"
          />
        </div>

        <label className="flex items-center gap-2.5 self-end rounded-xl border p-3 text-sm">
          <input
            type="checkbox"
            name="actifs"
            defaultChecked={parametres.actifs}
            className="size-4"
          />
          <span>Envoi automatique actif</span>
        </label>
      </div>

      <p className="text-xs text-muted-foreground">
        Dernière mise à jour : {formateurDateHeure.format(parametres.modifieLe)}
        {parametres.modifieParNom ? ` · ${parametres.modifieParNom}` : ""}
      </p>

      {etat && (
        <p
          role="status"
          className={cn(
            "flex items-center gap-2 text-sm font-medium",
            etat.succes ? "text-emerald-700" : "text-destructive"
          )}
        >
          {etat.succes ? <CircleCheck className="size-4" /> : <CircleAlert className="size-4" />}
          {etat.message}
        </p>
      )}

      <Button type="submit" disabled={enCours} className="h-11 w-full sm:w-auto sm:px-5">
        {enCours ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
        Enregistrer les paramètres
      </Button>
    </form>
  );
}
