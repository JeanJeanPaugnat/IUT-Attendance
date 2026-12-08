"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { connecterEtudiant } from "@/app/lib/actions-etudiant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** VERSION DE TEST : nom + prénom suffisent pour se connecter. */
export function FormulaireConnexionEtudiant() {
  const callbackUrl = useSearchParams().get("callbackUrl") || "/etudiant";
  const [erreur, action, enCours] = useActionState(connecterEtudiant, undefined);

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="prenom" className="text-sm font-medium">
          Prénom
        </label>
        <Input
          id="prenom"
          name="prenom"
          autoComplete="given-name"
          required
          className="h-12 text-base"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="nom" className="text-sm font-medium">
          Nom
        </label>
        <Input
          id="nom"
          name="nom"
          autoComplete="family-name"
          required
          className="h-12 text-base"
        />
      </div>

      <input type="hidden" name="redirectTo" value={callbackUrl} />

      {erreur && (
        <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {erreur}
        </p>
      )}

      <Button type="submit" disabled={enCours} className="h-12 w-full text-base">
        {enCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {enCours ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
  );
}
