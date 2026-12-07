"use client";

import { useActionState } from "react";
import { LoaderCircle, UserPlus } from "lucide-react";
import { creerCompteEnseignant } from "@/app/lib/actions";
import { LienActivation } from "@/components/admin/LienActivation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Création d'un compte enseignant par un admin : renvoie le lien d'activation à transmettre. */
export function FormulaireNouveauCompte() {
  const [etat, action, enCours] = useActionState(creerCompteEnseignant, null);

  return (
    <form action={action} className="space-y-3 rounded-2xl border p-4">
      <h2 className="font-semibold">Nouveau compte</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="prenom" placeholder="Prénom" aria-label="Prénom" required autoComplete="off" className="h-11 text-base" />
        <Input name="nom" placeholder="Nom" aria-label="Nom" required autoComplete="off" className="h-11 text-base" />
        <Input
          name="email"
          type="email"
          inputMode="email"
          placeholder="prenom.nom@unilim.fr"
          aria-label="Email"
          required
          autoComplete="off"
          className="h-11 text-base sm:col-span-2"
        />
        <Input
          name="nomIcs"
          placeholder="Nom dans ADE (par défaut : NOM Prénom)"
          aria-label="Nom dans l'emploi du temps ADE"
          autoComplete="off"
          className="h-11 text-base sm:col-span-2"
        />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="admin" className="size-4" />
        Administrateur (gère les comptes)
      </label>

      <Button type="submit" disabled={enCours} className="h-11 w-full sm:w-auto sm:px-4">
        {enCours ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
        Créer et obtenir le lien
      </Button>

      <LienActivation etat={etat} />
    </form>
  );
}
