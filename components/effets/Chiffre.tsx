"use client";

import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface ChiffreProps {
  valeur: number;
  className?: string;
}

/**
 * Nombre dont les chiffres modifiés glissent en place (transitions.dev :
 * « Number subtle change »). Les chiffres inchangés ne bougent pas.
 */
export function Chiffre({ valeur, className }: ChiffreProps) {
  // Mémorise la valeur précédente pendant le rendu (pas d'effet nécessaire).
  const [etat, setEtat] = useState({ valeur, ancien: valeur, tour: 0 });
  if (etat.valeur !== valeur) {
    setEtat({ valeur, ancien: etat.valeur, tour: etat.tour + 1 });
  }

  const texte = String(valeur);
  const ancien = String(etat.ancien);
  const memeLongueur = texte.length === ancien.length;

  return (
    <span
      // Nouvelle clé = l'animation repart de zéro à chaque changement.
      key={etat.tour}
      className={cn("t-subtle-number", etat.tour > 0 && "is-animating", className)}
      style={{ "--subtle-dir": valeur >= etat.ancien ? 1 : -1 } as CSSProperties}
    >
      {[...texte].map((caractere, i) =>
        memeLongueur && ancien[i] === caractere ? (
          caractere
        ) : (
          <span key={i} className="t-subtle-slot">
            {memeLongueur && (
              <span className="t-subtle-old" aria-hidden="true">
                {ancien[i]}
              </span>
            )}
            <span className="t-subtle-new">{caractere}</span>
          </span>
        ),
      )}
    </span>
  );
}
