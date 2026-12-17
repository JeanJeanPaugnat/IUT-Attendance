"use client";

import { useActionState, useState } from "react";
import { ChevronDown, ChevronUp, CircleAlert, CircleCheck, LoaderCircle, Mail, Save } from "lucide-react";
import { majEmailEtudiantAction } from "@/app/lib/actions";
import type { EtudiantEmailResume } from "@/app/lib/comptes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface LigneEmailEtudiantProps {
  etudiant: EtudiantEmailResume;
}

function LigneEmailEtudiant({ etudiant }: LigneEmailEtudiantProps) {
  const [etat, action, enCours] = useActionState(majEmailEtudiantAction, null);

  return (
    <li className="space-y-2 p-3">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="etudiantId" value={etudiant.id} />
        <div className="min-w-44 flex-1">
          <p className="text-sm font-medium">
            {etudiant.nom} {etudiant.prenom}
          </p>
          <p className="text-xs text-muted-foreground">
            BUT{etudiant.annee} · {etudiant.groupe}
          </p>
        </div>

        <Input
          name="email"
          type="email"
          defaultValue={etudiant.email ?? ""}
          placeholder="prenom.nom@etu.unilim.fr"
          aria-label={`Email de ${etudiant.prenom} ${etudiant.nom}`}
          className="h-9 min-w-52 flex-1 text-sm"
        />

        <Button type="submit" variant="outline" size="sm" className="h-9" disabled={enCours}>
          {enCours ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          Enregistrer
        </Button>
      </form>

      {etat && (
        <p
          role="status"
          className={cn(
            "flex items-center gap-1.5 text-xs font-medium",
            etat.succes ? "text-emerald-700" : "text-destructive"
          )}
        >
          {etat.succes ? <CircleCheck className="size-3.5" /> : <CircleAlert className="size-3.5" />}
          {etat.message}
        </p>
      )}
    </li>
  );
}

interface SectionEmailsEtudiantsProps {
  etudiants: EtudiantEmailResume[];
}

export function SectionEmailsEtudiants({ etudiants }: SectionEmailsEtudiantsProps) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");

  const sansEmail = etudiants.filter((e) => !e.email).length;
  const terme = recherche.trim().toLowerCase();
  const filtres = etudiants
    .filter((e) => {
      if (!terme) return true;
      return `${e.nom} ${e.prenom} ${e.email ?? ""} but${e.annee}`.toLowerCase().includes(terme);
    })
    .slice(0, 30);

  return (
    <section className="rounded-2xl border bg-card">
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        aria-expanded={ouvert}
        className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-muted/40"
      >
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Mail className="size-4 text-primary" aria-hidden="true" />
            Emails des étudiants (pour les rappels)
          </p>
          <p className="text-xs text-muted-foreground">
            {sansEmail} étudiant(s) sans email sur {etudiants.length}
          </p>
        </div>
        {ouvert ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />}
      </button>

      {ouvert && (
        <div className="space-y-3 border-t p-4">
          <Input
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Filtrer par nom, prénom, BUT1/2/3…"
            aria-label="Filtrer les étudiants"
            className="h-10 text-sm"
          />

          <ul className="divide-y rounded-xl border">
            {filtres.map((e) => (
              <LigneEmailEtudiant key={e.id} etudiant={e} />
            ))}
          </ul>

          {etudiants.length > 30 && !terme && (
            <p className="text-xs text-muted-foreground">
              Affichage limité aux 30 premiers étudiants — utilisez le champ de recherche pour trouver un élève précis.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
