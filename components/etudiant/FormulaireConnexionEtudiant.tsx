"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { connecterEtudiant } from "@/app/lib/actions-etudiant";
import { BOUTON_PRINCIPAL } from "@/components/auth/BoutonPasskey";
import { CHAMP } from "@/components/auth/EcranConnexion";
import { Halo } from "@/components/effets/Halo";
import { MessageErreur } from "@/components/MessageErreur";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** VERSION DE TEST : nom + prénom suffisent pour se connecter. */
export function FormulaireConnexionEtudiant() {
  const callbackUrl = useSearchParams().get("callbackUrl") || "/etudiant";
  const [erreur, action, enCours] = useActionState(connecterEtudiant, undefined);
  // Numéro de tentative : rejoue la secousse même si l'erreur est identique.
  const [essais, setEssais] = useState(0);

  return (
    <form action={action} onSubmit={() => setEssais((n) => n + 1)} className="space-y-3">
      <label htmlFor="prenom" className="sr-only">
        Prénom
      </label>
      <Input id="prenom" name="prenom" autoComplete="given-name" placeholder="Prénom" required className={CHAMP} />

      <label htmlFor="nom" className="sr-only">
        Nom
      </label>
      <Input id="nom" name="nom" autoComplete="family-name" placeholder="Nom" required className={CHAMP} />

      <input type="hidden" name="redirectTo" value={callbackUrl} />

      {erreur && <MessageErreur key={essais}>{erreur}</MessageErreur>}

      <div className="pt-2">
        <Halo size="sm" colorVariant="colorful" borderRadius={16}>
          <Button type="submit" disabled={enCours} className={BOUTON_PRINCIPAL}>
            {enCours ? "Connexion…" : "C'est parti"}
            {enCours ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="size-5" aria-hidden="true" />
            )}
          </Button>
        </Halo>
      </div>
    </form>
  );
}
