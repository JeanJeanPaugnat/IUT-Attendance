"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { seConnecter } from "@/app/lib/actions";
import { BoutonPasskey } from "@/components/auth/BoutonPasskey";
import { CHAMP, Separateur } from "@/components/auth/EcranConnexion";
import { MessageErreur } from "@/components/MessageErreur";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FormulaireConnexion() {
  const callbackUrl = useSearchParams().get("callbackUrl") || "/accueil";
  const [erreur, action, enCours] = useActionState(seConnecter, undefined);
  // Numéro de tentative : rejoue la secousse même si l'erreur est identique.
  const [essais, setEssais] = useState(0);

  return (
    <div className="space-y-6">
      <BoutonPasskey redirectTo={callbackUrl} />

      <Separateur>ou avec votre mot de passe</Separateur>

      <form action={action} onSubmit={() => setEssais((n) => n + 1)} className="space-y-3">
        <label htmlFor="email" className="sr-only">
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
          className={CHAMP}
        />

        <label htmlFor="password" className="sr-only">
          Mot de passe
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Mot de passe"
          required
          minLength={6}
          className={CHAMP}
        />

        <input type="hidden" name="redirectTo" value={callbackUrl} />

        {erreur && <MessageErreur key={essais}>{erreur}</MessageErreur>}

        <Button type="submit" variant="outline" disabled={enCours} className="surface h-13 w-full rounded-xl text-base">
          {enCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {enCours ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
    </div>
  );
}
