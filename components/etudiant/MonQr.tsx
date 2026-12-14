"use client";

import { useEffect, useState, type CSSProperties } from "react";
import QRCode from "qrcode";
import { genererMonQr } from "@/app/lib/actions-etudiant";
import type { StatutPresence } from "@/app/lib/definitions";
import { Halo } from "@/components/effets/Halo";
import { Orbe } from "@/components/effets/Orbe";
import { StatutPointage } from "@/components/etudiant/StatutPointage";
import { MessageErreur } from "@/components/MessageErreur";

interface MonQrProps {
  coursUid: string;
  /** Statut au chargement de la page (null = personne ne scanne encore). */
  statutInitial: StatutPresence | null;
  /** Rythme de renouvellement du QR, en ms. */
  rotationMs: number;
}

function estPointe(statut: StatutPresence | null): boolean {
  return statut === "present" || statut === "retard";
}

/**
 * Le QR personnel de l'élève, renouvelé toutes les `rotationMs`.
 * Dès qu'il a été scanné, le QR laisse place à « Présence enregistrée ».
 */
export function MonQr({ coursUid, statutInitial, rotationMs }: MonQrProps) {
  const [statut, setStatut] = useState(statutInitial);
  const [image, setImage] = useState<string>();
  const [erreur, setErreur] = useState<string>();
  const pointe = estPointe(statut);

  useEffect(() => {
    if (pointe) return;
    let actif = true;

    async function renouveler() {
      const qr = await genererMonQr(coursUid);
      if (!actif) return;
      if ("erreur" in qr) {
        setErreur(qr.erreur);
        return;
      }
      setErreur(undefined);
      setStatut(qr.statut);
      // Le QR ne contient que le jeton : il n'est lu que par le scanner de l'app.
      const dataUrl = await QRCode.toDataURL(qr.jeton, { width: 640, margin: 2, errorCorrectionLevel: "L" });
      if (actif) setImage(dataUrl);
    }

    renouveler();
    const minuteur = setInterval(renouveler, rotationMs);
    return () => {
      actif = false;
      clearInterval(minuteur);
    };
  }, [coursUid, rotationMs, pointe]);

  return (
    <div className="space-y-4">
      <StatutPointage statut={statut} />

      {!pointe &&
        (erreur ? (
          <MessageErreur>{erreur}</MessageErreur>
        ) : image ? (
          <div className="t-toast-in space-y-3">
            {/* Le halo pulse autour du QR tant qu'il attend d'être scanné. */}
            <Halo size="pulse-outside" colorVariant="colorful" borderRadius={32}>
              {/* Fond blanc obligatoire : un QR sur fond sombre se scanne mal. */}
              <div className="rounded-[32px] bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- image générée (data URL) */}
                <img src={image} alt="Mon QR code de présence" className="aspect-square w-full" />
              </div>
            </Halo>
            {/* Barre qui se vide jusqu'au prochain QR (nouvelle clé = repart pleine). */}
            <div className="h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
              <div
                key={image}
                className="t-compte-a-rebours h-full rounded-full bg-linear-to-r from-violet-400 to-sky-400"
                style={{ "--duree": `${rotationMs}ms` } as CSSProperties}
              />
            </div>
            <p className="text-center text-xs text-muted-foreground">
              QR personnel renouvelé toutes les {Math.round(rotationMs / 1000)} s : une capture ne marche pas.
            </p>
          </div>
        ) : (
          <div className="surface grid aspect-square w-full place-items-center rounded-[32px]">
            <Orbe state="connecting" size={64} aria-label="Génération du QR code" />
          </div>
        ))}
    </div>
  );
}
