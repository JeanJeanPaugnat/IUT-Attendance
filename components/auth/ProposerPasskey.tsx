"use client";

import { useState, useTransition } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { Fingerprint, LoaderCircle } from "lucide-react";
import { creationDePasskey } from "@/app/lib/passkeys-navigateur";
import { Button } from "@/components/ui/button";

/** Affichée sur l'accueil tant que le compte n'a aucune passkey. */
export function ProposerPasskey() {
  const [message, setMessage] = useState<string>();
  const [enCours, startTransition] = useTransition();

  function activer() {
    if (!browserSupportsWebAuthn()) {
      setMessage("Ce navigateur ne gère pas les passkeys.");
      return;
    }
    startTransition(async () => {
      // En cas de succès, la page est rafraîchie par le serveur et cette carte disparaît.
      const resultat = await creationDePasskey(null);
      setMessage(resultat?.succes ? undefined : resultat?.message);
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:flex-row sm:items-center">
      <Fingerprint className="size-8 shrink-0 text-primary" aria-hidden="true" />
      <div className="flex-1 space-y-0.5">
        <p className="font-medium">Connexion express</p>
        <p className="text-sm text-muted-foreground">
          La prochaine fois, connectez-vous avec Face ID, votre empreinte ou le code du téléphone.
        </p>
        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      </div>
      <Button type="button" onClick={activer} disabled={enCours} className="h-10 px-4">
        {enCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        Activer
      </Button>
    </section>
  );
}
