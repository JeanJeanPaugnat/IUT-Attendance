"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { genererQr } from "@/app/lib/actions-etudiant";

interface QrTournantProps {
  coursUid: string;
  /** Rythme de renouvellement du QR, en ms. */
  rotationMs: number;
}

type Etat = { image: string; presents: number; total: number } | { erreur: string } | null;

/** QR code renouvelé toutes les `rotationMs` : il pointe vers /etudiant/scan?j=<jeton signé>. */
export function QrTournant({ coursUid, rotationMs }: QrTournantProps) {
  const [etat, setEtat] = useState<Etat>(null);

  useEffect(() => {
    let actif = true;

    async function renouveler() {
      const qr = await genererQr(coursUid);
      if (!actif) return;
      if ("erreur" in qr) {
        setEtat(qr);
        return;
      }
      const url = `${window.location.origin}/etudiant/scan?j=${qr.jeton}`;
      const image = await QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: "M" });
      if (actif) setEtat({ image, presents: qr.presents, total: qr.total });
    }

    renouveler();
    const minuteur = setInterval(renouveler, rotationMs);
    return () => {
      actif = false;
      clearInterval(minuteur);
    };
  }, [coursUid, rotationMs]);

  if (!etat) {
    return (
      <div className="grid aspect-square w-full place-items-center rounded-3xl bg-muted">
        <LoaderCircle className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
      </div>
    );
  }

  if ("erreur" in etat) {
    return (
      <p role="alert" className="flex items-center gap-2 rounded-2xl bg-muted p-4 text-sm text-destructive">
        <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
        {etat.erreur}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {/* Fond blanc obligatoire : un QR sur fond sombre se scanne mal. */}
      <div className="rounded-3xl bg-white p-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- image générée (data URL) */}
        <img src={etat.image} alt="QR code de présence" className="aspect-square w-full" />
      </div>
      <p className="text-center text-lg font-semibold" aria-live="polite">
        {etat.presents} / {etat.total} présents
      </p>
    </div>
  );
}
