"use client";

import { useActionState, useState, useTransition } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { CircleAlert, Fingerprint, LoaderCircle } from "lucide-react";
import { activerAvecMotDePasse } from "@/app/lib/actions";
import { connexionParPasskey, creationDePasskey } from "@/app/lib/passkeys-navigateur";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FormulaireActivationProps {
  jeton: string;
}

/** Activation du compte : une passkey (recommandé) ou un mot de passe. */
export function FormulaireActivation({ jeton }: FormulaireActivationProps) {
  const [erreurPasskey, setErreurPasskey] = useState<string>();
  const [passkeyEnCours, startTransition] = useTransition();
  const [erreurMotDePasse, action, motDePasseEnCours] = useActionState(
    activerAvecMotDePasse.bind(null, jeton),
    undefined,
  );

  function creerPasskey() {
    if (!browserSupportsWebAuthn()) {
      setErreurPasskey("Ce navigateur ne gère pas les passkeys : choisissez un mot de passe.");
      return;
    }
    startTransition(async () => {
      const resultat = await creationDePasskey(jeton);
      if (!resultat?.succes) {
        setErreurPasskey(resultat?.message);
        return;
      }
      // Passkey créée : on s'en sert tout de suite pour ouvrir la session.
      setErreurPasskey(await connexionParPasskey("/accueil"));
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Button type="button" onClick={creerPasskey} disabled={passkeyEnCours} className="h-12 w-full text-base">
          {passkeyEnCours ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : (
            <Fingerprint aria-hidden="true" />
          )}
          Créer ma passkey
        </Button>
        <p className="text-xs text-muted-foreground">
          Recommandé : vous vous connecterez ensuite avec Face ID, votre empreinte ou le code de votre téléphone.
        </p>
        {erreurPasskey && (
          <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            {erreurPasskey}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        ou choisir un mot de passe
        <span className="h-px flex-1 bg-border" />
      </div>

      <form action={action} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">
            Nouveau mot de passe
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            // « new-password » : le gestionnaire de mots de passe propose d'en générer un.
            autoComplete="new-password"
            required
            minLength={8}
            className="h-12 text-base"
          />
          <p className="text-xs text-muted-foreground">8 caractères minimum.</p>
        </div>

        {erreurMotDePasse && (
          <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            {erreurMotDePasse}
          </p>
        )}

        <Button type="submit" variant="outline" disabled={motDePasseEnCours} className="h-12 w-full text-base">
          {motDePasseEnCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          Activer avec ce mot de passe
        </Button>
      </form>
    </div>
  );
}
