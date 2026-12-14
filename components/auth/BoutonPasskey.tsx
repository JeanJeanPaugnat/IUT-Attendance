"use client";

import { useState, useTransition } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { Fingerprint, LoaderCircle } from "lucide-react";
import { connexionParPasskey } from "@/app/lib/passkeys-navigateur";
import { Halo } from "@/components/effets/Halo";
import { MessageErreur } from "@/components/MessageErreur";
import { Button } from "@/components/ui/button";

interface BoutonPasskeyProps {
  redirectTo: string;
}

/** Bouton principal des écrans de connexion, entouré d'un halo. */
export const BOUTON_PRINCIPAL =
  "h-14 w-full gap-2 rounded-2xl bg-foreground text-base font-semibold text-background hover:bg-foreground/90";

/** Connexion en un geste : Face ID, empreinte ou code du téléphone. */
export function BoutonPasskey({ redirectTo }: BoutonPasskeyProps) {
  const [erreur, setErreur] = useState<string>();
  const [essais, setEssais] = useState(0);
  const [enCours, startTransition] = useTransition();

  function seConnecter() {
    setEssais((n) => n + 1);
    if (!browserSupportsWebAuthn()) {
      setErreur("Ce navigateur ne gère pas les passkeys : utilisez votre mot de passe.");
      return;
    }
    startTransition(async () => {
      setErreur(await connexionParPasskey(redirectTo));
    });
  }

  return (
    <div className="space-y-3">
      <Halo size="sm" colorVariant="colorful" borderRadius={16}>
        <Button type="button" onClick={seConnecter} disabled={enCours} className={BOUTON_PRINCIPAL}>
          {enCours ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Fingerprint className="size-5" aria-hidden="true" />
          )}
          Se connecter avec une passkey
        </Button>
      </Halo>
      {erreur && <MessageErreur key={essais}>{erreur}</MessageErreur>}
    </div>
  );
}
