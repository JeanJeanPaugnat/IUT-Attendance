"use client";

import { useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";
import { CircleAlert, CircleCheck, Clock3 } from "lucide-react";
import { scannerQr, type ResultatScan } from "@/app/lib/actions-etudiant";
import { initiales } from "@/app/lib/format";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface ScanneurProps {
  coursUid: string;
  presents: number;
  total: number;
}

type EleveScanne = Extract<ResultatScan, { succes: true }>["eleve"];

/**
 * Caméra arrière qui lit les QR des camarades l'un après l'autre.
 * Après chaque scan : nom + photo de l'élève, pour vérifier que c'est bien lui.
 */
export function Scanneur({ coursUid, presents, total }: ScanneurProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [compte, setCompte] = useState({ presents, total });
  const [dernier, setDernier] = useState<ResultatScan>();
  const [scannes, setScannes] = useState<EleveScanne[]>([]);
  const [erreurCamera, setErreurCamera] = useState<string>();

  // La caméra lit le même QR plusieurs fois par seconde : chaque jeton n'est envoyé qu'une fois.
  const jetonsLus = useRef(new Set<string>());
  const enCours = useRef(false);

  useEffect(() => {
    if (!video.current) return;

    async function lire(jeton: string) {
      if (enCours.current || jetonsLus.current.has(jeton)) return;
      enCours.current = true;
      jetonsLus.current.add(jeton);

      try {
        const resultat = await scannerQr(coursUid, jeton);
        setDernier(resultat);
        if (resultat.succes) {
          navigator.vibrate?.(80);
          setCompte({ presents: resultat.presents, total: resultat.total });
          setScannes((liste) =>
            liste.some((e) => e.id === resultat.eleve.id) ? liste : [resultat.eleve, ...liste],
          );
        }
      } catch {
        setDernier({ succes: false, message: "Connexion perdue : rescanne." });
        jetonsLus.current.delete(jeton);
      } finally {
        enCours.current = false;
      }
    }

    const scanner = new QrScanner(video.current, (resultat) => lire(resultat.data), {
      returnDetailedScanResult: true,
      preferredCamera: "environment",
      maxScansPerSecond: 5,
      highlightScanRegion: true,
    });
    scanner.start().catch(() => {
      setErreurCamera("Caméra inaccessible : autorise-la dans le navigateur (le site doit être en HTTPS).");
    });
    return () => scanner.destroy();
  }, [coursUid]);

  return (
    <div className="space-y-4">
      <p className="text-center text-lg font-semibold" aria-live="polite">
        {compte.presents} / {compte.total} présents
      </p>

      {erreurCamera ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-muted p-4 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {erreurCamera}
        </p>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-black">
          <video ref={video} muted playsInline className="aspect-square w-full object-cover" />
        </div>
      )}

      {dernier && <DernierScan resultat={dernier} />}

      {scannes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">Scannés ({scannes.length})</h2>
          <ul className="divide-y rounded-2xl border">
            {scannes.map((eleve) => (
              <li key={eleve.id} className="flex items-center gap-3 p-2">
                <PhotoEleve eleve={eleve} className="size-9" />
                <span className="truncate text-sm">
                  {eleve.prenom} <span className="uppercase">{eleve.nom}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PhotoEleve({ eleve, className }: { eleve: EleveScanne; className?: string }) {
  return (
    <Avatar className={className}>
      {/* Pas de photo : la route répond 404 et les initiales s'affichent. */}
      <AvatarImage src={`/photos/${eleve.id}`} alt="" />
      <AvatarFallback>{initiales(eleve.prenom, eleve.nom)}</AvatarFallback>
    </Avatar>
  );
}

/** Le dernier QR lu : la photo en grand pour comparer avec le visage de l'élève. */
function DernierScan({ resultat }: { resultat: ResultatScan }) {
  if (!resultat.succes) {
    return (
      <p role="alert" className="flex items-center gap-2 rounded-2xl bg-red-100 p-4 text-sm text-red-900 dark:bg-red-950 dark:text-red-100">
        <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
        {resultat.message}
      </p>
    );
  }

  const retard = resultat.statut === "retard";
  const Icone = retard ? Clock3 : CircleCheck;
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-4 rounded-2xl p-4",
        retard
          ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100"
          : "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-100",
      )}
    >
      <PhotoEleve eleve={resultat.eleve} className="size-20" />
      <div className="min-w-0 space-y-1">
        <p className="truncate text-lg font-semibold">
          {resultat.eleve.prenom} <span className="uppercase">{resultat.eleve.nom}</span>
        </p>
        <p className="flex items-center gap-1.5 text-sm">
          <Icone className="size-4" aria-hidden="true" />
          {resultat.dejaScanne ? "Déjà scanné" : retard ? "En retard" : "Présent"}
        </p>
      </div>
    </div>
  );
}
