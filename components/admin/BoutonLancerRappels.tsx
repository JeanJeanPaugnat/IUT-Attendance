"use client";

import { useActionState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle, Send } from "lucide-react";
import { executerRappelsMaintenantAction } from "@/app/lib/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BoutonLancerRappels() {
  const [etat, action, enCours] = useActionState(executerRappelsMaintenantAction, null);

  return (
    <div className="space-y-2 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Exécution manuelle</h2>
          <p className="text-sm text-muted-foreground">
            Déclenche immédiatement le traitement des rappels (&lt; 48h) et des expirations (&gt; 48h).
          </p>
        </div>

        <form action={action}>
          <Button type="submit" variant="outline" disabled={enCours} className="h-10">
            {enCours ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
            Lancer maintenant
          </Button>
        </form>
      </div>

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
    </div>
  );
}
