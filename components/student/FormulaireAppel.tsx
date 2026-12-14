"use client";

import { startTransition, useActionState, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { DistortionWave, type DistortionWaveHandle } from "distortion-waves";
import { PencilLine } from "lucide-react";
import { enregistrerAppel } from "@/app/lib/actions";
import type { Appel, EleveAppel } from "@/app/lib/appel";
import type { StatutPresence } from "@/app/lib/definitions";
import { Chiffre } from "@/components/effets/Chiffre";
import { Halo } from "@/components/effets/Halo";
import { MessageErreur } from "@/components/MessageErreur";
import { Button } from "@/components/ui/button";
import { LigneAppel } from "./LigneAppel";
import { RecapAppel } from "./RecapAppel";
import { cn } from "@/lib/utils";

function pluriel(nombre: number, mot: string): string {
  return nombre > 1 ? `${mot}s` : mot;
}

const COMPTEURS = [
  { statut: "present", mot: "présent", couleur: "text-present", fond: "from-present/20" },
  { statut: "retard", mot: "retard", couleur: "text-retard", fond: "from-retard/20" },
  { statut: "absent", mot: "absent", couleur: "text-absent", fond: "from-absent/20" },
] satisfies { statut: StatutPresence; mot: string; couleur: string; fond: string }[];

interface FormulaireAppelProps {
  coursUid: string;
  eleves: EleveAppel[];
  /** Appel déjà enregistré (fait ou non, et ses retards / absences). */
  appel: Appel;
}

export function FormulaireAppel({ coursUid, eleves, appel }: FormulaireAppelProps) {
  // Tout le monde est présent par défaut : l'enseignant ne touche que les exceptions.
  const [statuts, setStatuts] = useState<Record<string, StatutPresence>>(() =>
    Object.fromEntries(eleves.map((e) => [e.id, appel.presences[e.id] ?? "present"]))
  );
  const [etat, action, enCours] = useActionState(
    enregistrerAppel.bind(null, coursUid),
    null
  );
  const dejaFait = appel.fait;

  // Numéro d'envoi : rejoue l'animation des retours même si le message est identique.
  const [envois, setEnvois] = useState(0);
  // Envoi au moment duquel l'enseignant a rouvert la liste avec « Modifier l'appel ».
  const [modification, setModification] = useState(-1);
  // Liste retirée du DOM une fois le bilan affiché : la page reprend la hauteur du bilan.
  const [listeRepliee, setListeRepliee] = useState(dejaFait);
  // La liste ne rejoue pas son entrée en cascade quand elle revient du bilan.
  const [entree] = useState(!dejaFait);

  const vague = useRef<DistortionWaveHandle>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  // Bilan affiché : appel déjà fait à l'ouverture, ou dernier envoi réussi, sauf si on le modifie.
  const enregistre = envois === 0 ? dejaFait : etat?.succes === true && !enCours;
  const bilan = enregistre && modification !== envois;

  function changerStatut(id: string, statut: StatutPresence) {
    setStatuts((precedents) => ({ ...precedents, [id]: statut }));
  }

  // Envoi via onSubmit (et non `action={...}`) : React 19 réinitialise le formulaire
  // après une action, ce qui remettait visuellement tous les élèves « présent ».
  function valider(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const donnees = new FormData(evenement.currentTarget);
    setEnvois((n) => n + 1);
    startTransition(() => action(donnees));
  }

  /** Rouvre la liste : la vague repart en sens inverse vers le bouton. */
  function modifier() {
    setModification(envois);
    setListeRepliee(false);
  }

  /** Fin de la vague : le bilan remplace la liste, ou la liste revient. */
  function finVague(revele: boolean) {
    setListeRepliee(revele);
    if (revele) vague.current?.element?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const total = { present: 0, retard: 0, absent: 0 };
  for (const statut of Object.values(statuts)) total[statut]++;

  const liste = (
    <div className="space-y-4 pb-36">
      <div
        className={cn(entree && "t-stagger-line", "grid grid-cols-3 gap-2")}
        style={{ "--i": 4 } as CSSProperties}
        aria-live="polite"
      >
        {COMPTEURS.map(({ statut, mot, couleur, fond }) => (
          <div key={statut} className={cn("surface rounded-2xl bg-linear-to-b to-transparent p-3", fond)}>
            <Chiffre valeur={total[statut]} className={cn("font-mono text-3xl font-semibold", couleur)} />
            <p className="text-xs text-muted-foreground">{pluriel(total[statut], mot)}</p>
          </div>
        ))}
      </div>

      {!dejaFait && (
        <p className={cn(entree && "t-stagger-line", "text-sm text-muted-foreground")} style={{ "--i": 5 } as CSSProperties}>
          Tout le monde est présent par défaut : touchez seulement les retards et les absents.
        </p>
      )}

      <ul className="surface divide-y overflow-hidden rounded-[28px]">
        {eleves.map((eleve, i) => (
          <LigneAppel
            key={eleve.id}
            eleve={eleve}
            rang={i + 5}
            entree={entree}
            statut={statuts[eleve.id]}
            onChange={(statut) => changerStatut(eleve.id, statut)}
          />
        ))}
      </ul>
    </div>
  );

  // Barre d'action collée en bas de l'écran : toujours à portée de pouce.
  // Elle reste au-dessus de la vague, nette et cliquable, et la vague part de son bouton.
  const barre = (
    // Conteneur transparent aux clics : seule la barre les reçoit, la liste dessous reste cliquable.
    <div className="pointer-events-none flex h-full flex-col justify-end">
      <div className="pointer-events-auto sticky bottom-0 space-y-3 bg-linear-to-t from-background via-background/90 to-transparent pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {etat && !etat.succes && !enCours && (
          <div key={envois} className="t-toast-in">
            <MessageErreur>{etat.message}</MessageErreur>
          </div>
        )}
        {/* Pendant l'enregistrement, un trait lumineux parcourt le bas du bouton. */}
        <Halo size="line" active={enCours} colorVariant="colorful" borderRadius={18}>
          <Button
            ref={bouton}
            type={bilan ? "button" : "submit"}
            onClick={bilan ? modifier : undefined}
            size="lg"
            disabled={enCours}
            className={cn(
              "h-14 w-full gap-2 rounded-[18px] text-base font-semibold",
              bilan
                ? "surface text-foreground hover:bg-white/10"
                : "bg-linear-to-r from-violet-400 via-fuchsia-400 to-sky-400 text-background shadow-[0_8px_30px] shadow-violet-500/30 hover:opacity-90 disabled:opacity-80",
            )}
          >
            {bilan && <PencilLine className="size-5" aria-hidden="true" />}
            {enCours
              ? "Enregistrement…"
              : bilan
                ? "Modifier l'appel"
                : dejaFait || envois > 0
                  ? "Mettre à jour l'appel"
                  : "Valider l'appel"}
          </Button>
        </Halo>
      </div>
    </div>
  );

  return (
    <form onSubmit={valider}>
      {/* Distortion waves (libraries.dev) : à l'enregistrement, une vague part du bouton
          et transforme la liste en bilan ; « Modifier l'appel » la fait revenir. */}
      <DistortionWave
        ref={vague}
        revealed={bilan}
        type="vertical"
        source={bouton}
        palette="colorful"
        onFinish={finVague}
        overlay={barre}
        revealedContent={
          // Le bilan reste dans l'écran pendant que la vague traverse une longue liste.
          <div className="sticky top-4 pb-36">
            <RecapAppel eleves={eleves} statuts={statuts} />
          </div>
        }
        // overflow: clip (et non hidden) : arrondit la vague sans casser la barre collante.
        className="rounded-[28px] overflow-clip"
      >
        {listeRepliee ? null : liste}
      </DistortionWave>
    </form>
  );
}
