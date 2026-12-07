"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { seConnecter } from "@/app/lib/actions";
import { BoutonPasskey } from "@/components/auth/BoutonPasskey";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FormulaireConnexion() {
  const callbackUrl = useSearchParams().get("callbackUrl") || "/accueil";
  const [erreur, action, enCours] = useActionState(seConnecter, undefined);

  return (
    <div className="space-y-6">
      <BoutonPasskey redirectTo={callbackUrl} />

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        ou avec votre mot de passe
        <span className="h-px flex-1 bg-border" />
      </div>

      <form action={action} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            // « username » : le gestionnaire de mots de passe remplit tout en un geste.
            autoComplete="username"
            inputMode="email"
            placeholder="prenom.nom@unilim.fr"
            required
            className="h-12 text-base"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">
            Mot de passe
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            minLength={6}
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

        <Button type="submit" variant="outline" disabled={enCours} className="h-12 w-full text-base">
          {enCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {enCours ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
    </div>
  );
}
