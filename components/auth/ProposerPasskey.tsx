"use client";

import { useState, useTransition } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { Fingerprint, LoaderCircle } from "lucide-react";
import { creationDePasskey } from "@/app/lib/passkeys-navigateur";
import { Apparition } from "@/components/effets/Apparition";
import { MessageErreur } from "@/components/MessageErreur";
import { Button } from "@/components/ui/button";

/** Affichée sur l'accueil tant que le compte n'a aucune passkey. */
export function ProposerPasskey() {
  const [message, setMessage] = useState<string>();
  const [essais, setEssais] = useState(0);
  const [enCours, startTransition] = useTransition();

  function activer() {
    setEssais((n) => n + 1);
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
    <Apparition rang={3}>
      <section className="surface flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-violet-500/20 text-violet-200">
          <Fingerprint className="size-6" aria-hidden="true" />
        </span>
        <div className="flex-1 space-y-1">
          <p className="font-medium">Connexion express</p>
          <p className="text-sm text-muted-foreground">
            La prochaine fois, connectez-vous avec Face ID, votre empreinte ou le code du téléphone.
          </p>
          {message && <MessageErreur key={essais}>{message}</MessageErreur>}
        </div>
        <Button type="button" onClick={activer} disabled={enCours} variant="secondary" className="h-11 rounded-xl px-5">
          {enCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          Activer
        </Button>
      </section>
    </Apparition>
  );
}
