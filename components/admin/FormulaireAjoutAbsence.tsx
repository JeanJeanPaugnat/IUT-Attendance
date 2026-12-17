"use client";

import { useActionState, useState } from "react";
import { ChevronDown, ChevronUp, CircleAlert, CircleCheck, LoaderCircle, Plus } from "lucide-react";
import { ajouterAbsenceAction } from "@/app/lib/actions";
import type { CoursOption, EtudiantOption } from "@/app/lib/admin-absences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface FormulaireAjoutAbsenceProps {
  etudiants: EtudiantOption[];
  cours: CoursOption[];
}

const SELECT_CLASSE =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const formateurCours = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "short",
  timeStyle: "short",
});

export function FormulaireAjoutAbsence({ etudiants, cours }: FormulaireAjoutAbsenceProps) {
  const [ouvert, setOuvert] = useState(false);
  const [modeCours, setModeCours] = useState<"existant" | "manuel">("existant");
  const [etat, action, enCours] = useActionState(ajouterAbsenceAction, null);

  return (
    <section className="rounded-2xl border bg-card">
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        aria-expanded={ouvert}
        className="flex w-full items-center justify-between gap-3 p-4 text-left font-semibold hover:bg-muted/40"
      >
        <span className="flex items-center gap-2 text-sm">
          <Plus className="size-4 text-primary" aria-hidden="true" />
          Ajouter une absence manuellement
        </span>
        {ouvert ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />}
      </button>

      {ouvert && (
        <form action={action} className="space-y-4 border-t p-4">
          <input type="hidden" name="modeCours" value={modeCours} />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="ajout-etudiant" className="text-xs font-medium text-muted-foreground">
                Étudiant
              </label>
              <select id="ajout-etudiant" name="etudiantId" required className={SELECT_CLASSE}>
                <option value="">Sélectionner un étudiant…</option>
                {etudiants.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom} {e.prenom} (BUT{e.annee} · {e.groupe})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setModeCours("existant")}
                className={cn(
                  "h-9 flex-1 rounded-lg border px-3 text-sm font-medium",
                  modeCours === "existant" ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"
                )}
              >
                Cours existant / récent
              </button>
              <button
                type="button"
                onClick={() => setModeCours("manuel")}
                className={cn(
                  "h-9 flex-1 rounded-lg border px-3 text-sm font-medium",
                  modeCours === "manuel" ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"
                )}
              >
                Saisir un cours manuellement
              </button>
            </div>

            {modeCours === "existant" ? (
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="ajout-cours" className="text-xs font-medium text-muted-foreground">
                  Cours concerné
                </label>
                <select id="ajout-cours" name="coursUidExistant" required className={SELECT_CLASSE}>
                  <option value="">Sélectionner un cours…</option>
                  {cours.map((c) => (
                    <option key={c.uid} value={c.uid}>
                      {formateurCours.format(new Date(c.debut))} — {c.code} ({c.type})
                      {c.annee ? ` · BUT${c.annee}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <label htmlFor="ajout-code" className="text-xs font-medium text-muted-foreground">
                    Ressource / Code cours
                  </label>
                  <Input
                    id="ajout-code"
                    name="coursCode"
                    placeholder="ex. R5.DWeb-DI.06"
                    required
                    className="h-11 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ajout-type" className="text-xs font-medium text-muted-foreground">
                    Type
                  </label>
                  <select id="ajout-type" name="coursType" defaultValue="TD" className={SELECT_CLASSE}>
                    <option value="CM">CM</option>
                    <option value="TD">TD</option>
                    <option value="TP">TP</option>
                    <option value="Autonomie">Autonomie</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="ajout-debut" className="text-xs font-medium text-muted-foreground">
                    Date et heure du cours (heure de Paris)
                  </label>
                  <Input id="ajout-debut" name="coursDebut" type="datetime-local" required className="h-11 text-sm" />
                </div>
              </>
            )}

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="ajout-etat" className="text-xs font-medium text-muted-foreground">
                État initial
              </label>
              <select id="ajout-etat" name="etat" defaultValue="non_justifiee" className={SELECT_CLASSE}>
                <option value="non_justifiee">Non justifiée (défaut)</option>
                <option value="en_attente">En attente de justification (&lt; 48h)</option>
                <option value="justifiee">Justifiée</option>
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="ajout-texte" className="text-xs font-medium text-muted-foreground">
                Texte d&apos;accompagnement (obligatoire, horodaté)
              </label>
              <Input
                id="ajout-texte"
                name="texte"
                placeholder="Ex. Absence signalée par l'enseignant / justificatif reçu…"
                required
                className="h-11 text-sm"
              />
            </div>
          </div>

          {etat && (
            <p
              role="status"
              className={cn(
                "flex items-center gap-2 text-sm font-medium",
                etat.succes ? "text-emerald-700" : "text-destructive"
              )}
            >
              {etat.succes ? (
                <CircleCheck className="size-4" aria-hidden="true" />
              ) : (
                <CircleAlert className="size-4" aria-hidden="true" />
              )}
              {etat.message}
            </p>
          )}

          <Button type="submit" disabled={enCours} className="h-11 w-full sm:w-auto sm:px-5">
            {enCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            Enregistrer l&apos;absence
          </Button>
        </form>
      )}
    </section>
  );
}
