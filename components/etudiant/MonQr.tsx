"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { genererMonQr } from "@/app/lib/actions-etudiant";
import type { StatutPresence } from "@/app/lib/definitions";
import { StatutPointage } from "@/components/etudiant/StatutPointage";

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
          <p role="alert" className="flex items-center gap-2 rounded-2xl bg-muted p-4 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            {erreur}
          </p>
        ) : image ? (
          // Fond blanc obligatoire : un QR sur fond sombre se scanne mal.
          <div className="rounded-3xl bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- image générée (data URL) */}
            <img src={image} alt="Mon QR code de présence" className="aspect-square w-full" />
          </div>
        ) : (
          <div className="grid aspect-square w-full place-items-center rounded-3xl bg-muted">
            <LoaderCircle className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
          </div>
        ))}
    </div>
  );
}
