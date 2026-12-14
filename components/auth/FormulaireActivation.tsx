"use client";

import { useActionState, useState, useTransition } from "react";
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { Fingerprint, LoaderCircle } from "lucide-react";
import { activerAvecMotDePasse } from "@/app/lib/actions";
import { connexionParPasskey, creationDePasskey } from "@/app/lib/passkeys-navigateur";
import { BOUTON_PRINCIPAL } from "@/components/auth/BoutonPasskey";
import { CHAMP, Separateur } from "@/components/auth/EcranConnexion";
import { Halo } from "@/components/effets/Halo";
import { MessageErreur } from "@/components/MessageErreur";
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
  // Numéro de tentative : rejoue la secousse même si l'erreur est identique.
  const [essais, setEssais] = useState(0);

  function creerPasskey() {
    setEssais((n) => n + 1);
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
      <div className="space-y-3">
        <Halo size="sm" colorVariant="colorful" borderRadius={16}>
          <Button type="button" onClick={creerPasskey} disabled={passkeyEnCours} className={BOUTON_PRINCIPAL}>
            {passkeyEnCours ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Fingerprint className="size-5" aria-hidden="true" />
            )}
            Créer ma passkey
          </Button>
        </Halo>
        <p className="text-xs text-muted-foreground">
          Recommandé : vous vous connecterez ensuite avec Face ID, votre empreinte ou le code de votre téléphone.
        </p>
        {erreurPasskey && <MessageErreur key={essais}>{erreurPasskey}</MessageErreur>}
      </div>

      <Separateur>ou choisir un mot de passe</Separateur>

      <form action={action} onSubmit={() => setEssais((n) => n + 1)} className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="password" className="sr-only">
            Nouveau mot de passe
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            // « new-password » : le gestionnaire de mots de passe propose d'en générer un.
            autoComplete="new-password"
            placeholder="Nouveau mot de passe"
            required
            minLength={8}
            className={CHAMP}
          />
          <p className="px-1 text-xs text-muted-foreground">8 caractères minimum.</p>
        </div>

        {erreurMotDePasse && <MessageErreur key={essais}>{erreurMotDePasse}</MessageErreur>}

        <Button type="submit" variant="outline" disabled={motDePasseEnCours} className="surface h-13 w-full rounded-xl text-base">
          {motDePasseEnCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          Activer avec ce mot de passe
        </Button>
      </form>
    </div>
  );
}
