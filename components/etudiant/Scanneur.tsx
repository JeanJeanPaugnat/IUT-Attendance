"use client";

import { useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";
import { Clock3 } from "lucide-react";
import { scannerQr, type ResultatScan } from "@/app/lib/actions-etudiant";
import { initiales } from "@/app/lib/format";
import { CheckSucces } from "@/components/effets/CheckSucces";
import { Chiffre } from "@/components/effets/Chiffre";
import { Halo } from "@/components/effets/Halo";
import { MessageErreur } from "@/components/MessageErreur";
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
  // Numéro de scan : chaque résultat rejoue son animation d'entrée.
  const [tour, setTour] = useState(0);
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
        setTour((n) => n + 1);
        if (resultat.succes) {
          navigator.vibrate?.(80);
          setCompte({ presents: resultat.presents, total: resultat.total });
          setScannes((liste) =>
            liste.some((e) => e.id === resultat.eleve.id) ? liste : [resultat.eleve, ...liste],
          );
        }
      } catch {
        setDernier({ succes: false, message: "Connexion perdue : rescanne." });
        setTour((n) => n + 1);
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
      <p className="text-center" aria-live="polite">
        <Chiffre valeur={compte.presents} className="font-mono text-5xl font-semibold text-present" />
        <span className="font-mono text-2xl text-muted-foreground"> / {compte.total}</span>
        <span className="block text-sm text-muted-foreground">présents</span>
      </p>

      {erreurCamera ? (
        <MessageErreur>{erreurCamera}</MessageErreur>
      ) : (
        <Halo colorVariant="ocean" borderRadius={32}>
          <div className="overflow-hidden rounded-[32px] bg-black">
            <video ref={video} muted playsInline className="aspect-square w-full object-cover" />
          </div>
        </Halo>
      )}

      {dernier && <DernierScan key={tour} resultat={dernier} />}

      {scannes.length > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 font-mono text-xs tracking-widest text-muted-foreground uppercase">
            Scannés · {scannes.length}
          </h2>
          <ul className="surface divide-y overflow-hidden rounded-3xl">
            {scannes.map((eleve) => (
              <li key={eleve.id} className="t-toast-in flex items-center gap-3 p-2.5">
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
      <AvatarFallback className="bg-secondary font-semibold">{initiales(eleve.prenom, eleve.nom)}</AvatarFallback>
    </Avatar>
  );
}

/** Le dernier QR lu : la photo en grand pour comparer avec le visage de l'élève. */
function DernierScan({ resultat }: { resultat: ResultatScan }) {
  if (!resultat.succes) {
    return <MessageErreur className="py-4">{resultat.message}</MessageErreur>;
  }

  const retard = resultat.statut === "retard";
  return (
    <div
      role="status"
      className={cn(
        "surface t-toast-in flex items-center gap-4 rounded-3xl bg-linear-to-r to-transparent p-4",
        retard ? "from-retard/20" : "from-present/20",
      )}
    >
      <PhotoEleve
        eleve={resultat.eleve}
        className={cn("size-20 ring-2 ring-offset-2 ring-offset-card", retard ? "ring-retard" : "ring-present")}
      />
      <div className="min-w-0 space-y-1">
        <p className="truncate text-lg font-semibold">
          {resultat.eleve.prenom} <span className="uppercase">{resultat.eleve.nom}</span>
        </p>
        <p className={cn("flex items-center gap-1.5 text-sm font-medium", retard ? "text-retard" : "text-present")}>
          {retard ? <Clock3 className="size-4" aria-hidden="true" /> : <CheckSucces className="size-4" />}
          {resultat.dejaScanne ? "Déjà scanné" : retard ? "En retard" : "Présent"}
        </p>
      </div>
    </div>
  );
}
