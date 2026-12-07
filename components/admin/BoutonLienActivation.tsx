"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { genererLienActivation } from "@/app/lib/actions";
import { LienActivation } from "@/components/admin/LienActivation";

interface BoutonLienActivationProps {
  enseignantId: string;
  /** « Lien d'activation » pour un compte jamais activé, « Nouveau lien » sinon (appareil perdu, mot de passe oublié). */
  libelle: string;
}

export function BoutonLienActivation({ enseignantId, libelle }: BoutonLienActivationProps) {
  const [etat, action, enCours] = useActionState(genererLienActivation.bind(null, enseignantId), null);

  return (
    <div className="space-y-2">
      <form action={action}>
        <button
          type="submit"
          disabled={enCours}
          className="flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-muted disabled:opacity-50"
        >
          {enCours && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {libelle}
        </button>
      </form>
      <LienActivation etat={etat} />
    </div>
  );
}
