"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { EtatLien } from "@/app/lib/actions";

interface LienActivationProps {
  etat: EtatLien;
}

/** Résultat d'une action admin : message + lien d'activation à copier. */
export function LienActivation({ etat }: LienActivationProps) {
  const [copie, setCopie] = useState(false);
  if (!etat) return null;

  async function copier(lien: string) {
    await navigator.clipboard.writeText(lien);
    setCopie(true);
  }

  return (
    <div role="status" className="space-y-2 text-sm">
      <p className={etat.succes ? "text-muted-foreground" : "text-destructive"}>{etat.message}</p>
      {etat.lien && (
        <div className="flex gap-2">
          <input
            readOnly
            value={etat.lien}
            aria-label="Lien d'activation"
            onFocus={(e) => e.target.select()}
            className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-2 font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => copier(etat.lien!)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 hover:bg-muted"
          >
            {copie ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copie ? "Copié" : "Copier"}
          </button>
        </div>
      )}
    </div>
  );
}
