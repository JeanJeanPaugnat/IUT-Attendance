"use client";

import { startTransition, useActionState, useState, type CSSProperties, type FormEvent } from "react";
import { enregistrerAppel } from "@/app/lib/actions";
import type { Appel, EleveAppel } from "@/app/lib/appel";
import type { StatutPresence } from "@/app/lib/definitions";
import { CheckSucces } from "@/components/effets/CheckSucces";
import { Chiffre } from "@/components/effets/Chiffre";
import { Halo } from "@/components/effets/Halo";
import { MessageErreur } from "@/components/MessageErreur";
import { Button } from "@/components/ui/button";
import { LigneAppel } from "./LigneAppel";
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
  // Numéro d'envoi : rejoue l'animation du retour même si le message est identique.
  const [envois, setEnvois] = useState(0);
  const dejaFait = appel.fait;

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

  const total = { present: 0, retard: 0, absent: 0 };
  for (const statut of Object.values(statuts)) total[statut]++;

  return (
    <form onSubmit={valider} className="space-y-4">
      <div className="t-stagger-line grid grid-cols-3 gap-2" style={{ "--i": 4 } as CSSProperties} aria-live="polite">
        {COMPTEURS.map(({ statut, mot, couleur, fond }) => (
          <div key={statut} className={cn("surface rounded-2xl bg-linear-to-b to-transparent p-3", fond)}>
            <Chiffre valeur={total[statut]} className={cn("font-mono text-3xl font-semibold", couleur)} />
            <p className="text-xs text-muted-foreground">{pluriel(total[statut], mot)}</p>
          </div>
        ))}
      </div>

      {!dejaFait && (
        <p className="t-stagger-line text-sm text-muted-foreground" style={{ "--i": 5 } as CSSProperties}>
          Tout le monde est présent par défaut : touchez seulement les retards et les absents.
        </p>
      )}

      <ul className="surface divide-y overflow-hidden rounded-[28px]">
        {eleves.map((eleve, i) => (
          <LigneAppel
            key={eleve.id}
            eleve={eleve}
            rang={i + 5}
            statut={statuts[eleve.id]}
            onChange={(statut) => changerStatut(eleve.id, statut)}
          />
        ))}
      </ul>

      {/* Barre d'action collée en bas de l'écran : toujours à portée de pouce. */}
      <div className="sticky bottom-0 -mx-4 space-y-3 bg-linear-to-t from-background via-background/90 to-transparent p-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {etat && !enCours && (
          <div key={envois} className="t-toast-in">
            {etat.succes ? (
              <p
                role="status"
                className="surface flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-present"
              >
                <span className="grid size-8 place-items-center rounded-full bg-present/15">
                  <CheckSucces className="size-5" />
                </span>
                {etat.message}
              </p>
            ) : (
              <MessageErreur>{etat.message}</MessageErreur>
            )}
          </div>
        )}
        {/* Pendant l'enregistrement, un trait lumineux parcourt le bas du bouton. */}
        <Halo size="line" active={enCours} colorVariant="colorful" borderRadius={18}>
          <Button
            type="submit"
            size="lg"
            disabled={enCours}
            className="h-14 w-full rounded-[18px] bg-linear-to-r from-violet-400 via-fuchsia-400 to-sky-400 text-base font-semibold text-background shadow-[0_8px_30px] shadow-violet-500/30 hover:opacity-90 disabled:opacity-80"
          >
            {enCours
              ? "Enregistrement…"
              : dejaFait
                ? "Mettre à jour l'appel"
                : "Valider l'appel"}
          </Button>
        </Halo>
      </div>
    </form>
  );
}
