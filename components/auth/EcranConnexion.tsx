import type { ReactNode } from "react";
import type { OrbState } from "thinking-orbs";
import { Apparition } from "@/components/effets/Apparition";
import { Orbe } from "@/components/effets/Orbe";

interface EcranConnexionProps {
  /** Petit libellé au-dessus du titre. */
  surtitre: string;
  titre: ReactNode;
  description: ReactNode;
  children: ReactNode;
  /** Lien vers l'autre espace (élève / enseignant). */
  pied?: ReactNode;
  orbe?: OrbState;
}

/** Mise en page commune des écrans de connexion et d'activation. */
export function EcranConnexion({ surtitre, titre, description, children, pied, orbe = "breathing" }: EcranConnexionProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-10 p-6">
      <div className="space-y-5">
        <Apparition>
          <span className="relative grid size-20 place-items-center">
            <span aria-hidden="true" className="absolute inset-0 rounded-full bg-violet-500/30 blur-2xl" />
            <Orbe state={orbe} size={64} color="#c4b5fd" aria-hidden="true" />
          </span>
        </Apparition>
        <div className="space-y-2">
          <Apparition rang={1}>
            <p className="font-mono text-xs tracking-widest text-violet-300 uppercase">{surtitre}</p>
          </Apparition>
          <Apparition rang={2}>
            <h1 className="text-4xl font-semibold tracking-tight">{titre}</h1>
          </Apparition>
          <Apparition rang={3}>
            <p className="text-sm text-muted-foreground">{description}</p>
          </Apparition>
        </div>
      </div>

      <Apparition rang={4}>{children}</Apparition>

      {pied && (
        <Apparition rang={5} className="text-center">
          {pied}
        </Apparition>
      )}
    </main>
  );
}

/** Lien discret vers l'autre espace de connexion. */
export const LIEN_PIED =
  "text-sm text-muted-foreground underline decoration-white/20 underline-offset-4 transition-colors hover:text-foreground hover:decoration-current";

/** Champ de saisie des écrans de connexion. */
export const CHAMP = "surface h-13 rounded-xl px-4 text-base";

/** Séparateur « ou … » entre la passkey et le mot de passe. */
export function Separateur({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-white/15" />
      {children}
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-white/15" />
    </div>
  );
}
