"use client";

import { useActionState, useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  Clock,
  History,
  LoaderCircle,
  Pencil,
  Trash2,
} from "lucide-react";
import { changerEtatAbsenceAction, supprimerAbsenceAction } from "@/app/lib/actions";
import { estDansDelai48h, libelleEtatEffectif, libelleEtatStocke } from "@/app/lib/absences-statuts";
import type { AbsenceAdmin } from "@/app/lib/admin-absences";
import type { EtatAbsenceEffectif, EtatJustification } from "@/app/lib/definitions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CarteAbsenceAdminProps {
  absence: AbsenceAdmin;
}

const formateurDateHeure = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "medium",
  timeStyle: "short",
});

function classeBadge(etat: EtatAbsenceEffectif): string {
  switch (etat) {
    case "justifiee":
      return "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300";
    case "en_attente":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
    case "non_justifiee":
      return "bg-orange-500/15 text-orange-700 dark:text-orange-300";
    case "non_justifiee_expiree":
      return "bg-destructive/15 text-destructive";
  }
}

export function CarteAbsenceAdmin({ absence }: CarteAbsenceAdminProps) {
  const [editionOuverte, setEditionOuverte] = useState(false);
  const [historiqueOuvert, setHistoriqueOuvert] = useState(false);
  const [confirmationSuppression, setConfirmationSuppression] = useState(false);

  const [etatModif, actionModif, enCoursModif] = useActionState(changerEtatAbsenceAction, null);
  const [etatSuppr, actionSuppr, enCoursSuppr] = useActionState(supprimerAbsenceAction, null);

  const dans48h = estDansDelai48h(absence.coursDebut);
  const horodatageMaj = absence.modifieLe ?? absence.creeLe;

  return (
    <li className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">
              {absence.etudiantPrenom} {absence.etudiantNom}
            </p>
            <Badge variant="secondary">
              BUT{absence.etudiantAnnee} · {absence.etudiantGroupe} · {absence.semestre}
            </Badge>
            {!absence.etudiantEmail && (
              <Badge variant="outline" className="text-muted-foreground">
                Sans email
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{absence.coursCode}</span> ({absence.coursType}) ·{" "}
            {formateurDateHeure.format(absence.coursDebut)}
          </p>
        </div>

        <Badge className={classeBadge(absence.etatEffectif)}>
          {libelleEtatEffectif(absence.etatEffectif)}
        </Badge>
      </div>

      {absence.motifJustification && (
        <div className="rounded-xl bg-muted/50 px-3 py-2 text-sm">
          <p>{absence.motifJustification}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            {formateurDateHeure.format(horodatageMaj)}
            {absence.modifieParNom ? ` · ${absence.modifieParNom}` : ""}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setEditionOuverte((v) => !v);
            setConfirmationSuppression(false);
          }}
        >
          <Pencil aria-hidden="true" />
          Changer l&apos;état
        </Button>

        {absence.historique.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setHistoriqueOuvert((v) => !v)}
          >
            <History aria-hidden="true" />
            Historique ({absence.historique.length})
          </Button>
        )}

        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="ml-auto"
          onClick={() => {
            setConfirmationSuppression((v) => !v);
            setEditionOuverte(false);
          }}
        >
          <Trash2 aria-hidden="true" />
          Supprimer
        </Button>
      </div>

      {editionOuverte && (
        <form action={actionModif} className="space-y-3 rounded-xl border bg-background p-3">
          <input type="hidden" name="coursUid" value={absence.coursUid} />
          <input type="hidden" name="etudiantId" value={absence.etudiantId} />

          <div className="space-y-1">
            <label
              htmlFor={`etat-${absence.coursUid}-${absence.etudiantId}`}
              className="text-xs font-medium text-muted-foreground"
            >
              Nouvel état
            </label>
            <select
              id={`etat-${absence.coursUid}-${absence.etudiantId}`}
              name="nouvelEtat"
              defaultValue={absence.etatStocke}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="non_justifiee">Non justifiée</option>
              <option value="en_attente" disabled={!dans48h}>
                En attente de justification (&lt; 48h){!dans48h ? " — délai dépassé" : ""}
              </option>
              <option value="justifiee">Justifiée</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`texte-${absence.coursUid}-${absence.etudiantId}`}
              className="text-xs font-medium text-muted-foreground"
            >
              Texte justificatif (obligatoire, horodaté)
            </label>
            <Input
              id={`texte-${absence.coursUid}-${absence.etudiantId}`}
              name="texte"
              placeholder="Ex. Certificat médical reçu le…"
              required
              className="h-10 text-sm"
            />
          </div>

          {etatModif && (
            <p
              role="status"
              className={cn(
                "flex items-center gap-2 text-xs font-medium",
                etatModif.succes ? "text-emerald-700" : "text-destructive"
              )}
            >
              {etatModif.succes ? <CircleCheck className="size-4" /> : <CircleAlert className="size-4" />}
              {etatModif.message}
            </p>
          )}

          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={enCoursModif}>
              {enCoursModif && <LoaderCircle className="animate-spin" aria-hidden="true" />}
              Enregistrer
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditionOuverte(false)}>
              Annuler
            </Button>
          </div>
        </form>
      )}

      {confirmationSuppression && (
        <form action={actionSuppr} className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
          <input type="hidden" name="coursUid" value={absence.coursUid} />
          <input type="hidden" name="etudiantId" value={absence.etudiantId} />
          <p className="text-sm text-destructive">
            Supprimer définitivement cette absence ? Aucune trace ne sera conservée.
          </p>
          {etatSuppr && !etatSuppr.succes && (
            <p role="status" className="text-xs font-medium text-destructive">
              {etatSuppr.message}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" variant="destructive" size="sm" disabled={enCoursSuppr}>
              {enCoursSuppr && <LoaderCircle className="animate-spin" aria-hidden="true" />}
              Confirmer la suppression
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmationSuppression(false)}>
              Annuler
            </Button>
          </div>
        </form>
      )}

      {historiqueOuvert && absence.historique.length > 0 && (
        <ul className="space-y-2 border-t pt-3 text-xs text-muted-foreground">
          {absence.historique.map((h) => (
            <li key={h.id} className="space-y-0.5 rounded-lg bg-muted/40 px-3 py-2">
              <p className="font-medium text-foreground">
                {h.action === "ajout" ? "Ajout manuel" : "Changement d'état"} :{" "}
                {h.ancienEtat ? `${libelleEtatStocke(h.ancienEtat as EtatJustification)} → ` : ""}
                {libelleEtatStocke(h.nouvelEtat as EtatJustification)}
              </p>
              <p className="text-foreground/90">{h.texte}</p>
              <p>
                {formateurDateHeure.format(h.creeLe)}
                {h.auteurNom ? ` · ${h.auteurNom}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
