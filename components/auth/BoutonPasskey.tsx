"use client";

import { useState, useTransition } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { CircleAlert, Fingerprint, LoaderCircle } from "lucide-react";
import { connexionParPasskey } from "@/app/lib/passkeys-navigateur";
import { Button } from "@/components/ui/button";

interface BoutonPasskeyProps {
  redirectTo: string;
}

/** Connexion en un geste : Face ID, empreinte ou code du téléphone. */
export function BoutonPasskey({ redirectTo }: BoutonPasskeyProps) {
  const [erreur, setErreur] = useState<string>();
  const [enCours, startTransition] = useTransition();

  function seConnecter() {
    if (!browserSupportsWebAuthn()) {
      setErreur("Ce navigateur ne gère pas les passkeys : utilisez votre mot de passe.");
      return;
    }
    startTransition(async () => {
      setErreur(await connexionParPasskey(redirectTo));
    });
  }

  return (
    <div className="space-y-2">
      <Button type="button" onClick={seConnecter} disabled={enCours} className="h-12 w-full text-base">
        {enCours ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : (
          <Fingerprint aria-hidden="true" />
        )}
        Se connecter avec une passkey
      </Button>
      {erreur && (
        <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {erreur}
        </p>
      )}
    </div>
  );
}
