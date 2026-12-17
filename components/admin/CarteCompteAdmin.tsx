"use client";

import { useActionState, useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  KeyRound,
  LoaderCircle,
  Pencil,
  ShieldBan,
  Trash2,
} from "lucide-react";
import {
  modifierCompteAction,
  revoquerAccesCompteAction,
  supprimerCompteAction,
} from "@/app/lib/actions";
import type { CompteResume } from "@/app/lib/comptes";
import { BoutonLienActivation } from "@/components/admin/BoutonLienActivation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CarteCompteAdminProps {
  compte: CompteResume;
  estMoi: boolean;
}

function statutConnexion(compte: CompteResume): string {
  const moyens = [
    compte.nbPasskeys && `${compte.nbPasskeys} passkey${compte.nbPasskeys > 1 ? "s" : ""}`,
    compte.aMotDePasse && "mot de passe",
  ].filter(Boolean);
  if (moyens.length) return moyens.join(" + ");
  return compte.lienEnCours ? "Lien envoyé" : "Pas encore activé";
}

export function CarteCompteAdmin({ compte, estMoi }: CarteCompteAdminProps) {
  const [edition, setEdition] = useState(false);
  const [confirmationSuppr, setConfirmationSuppr] = useState(false);

  const [etatModif, actionModif, enCoursModif] = useActionState(modifierCompteAction, null);
  const [etatRevoq, actionRevoq, enCoursRevoq] = useActionState(revoquerAccesCompteAction, null);
  const [etatSuppr, actionSuppr, enCoursSuppr] = useActionState(supprimerCompteAction, null);

  const active = compte.nbPasskeys > 0 || compte.aMotDePasse;

  return (
    <li className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-semibold">
              {compte.prenom} {compte.nom}
            </p>
            {estMoi && <Badge variant="outline">Vous</Badge>}
            <Badge variant={compte.role === "admin" ? "default" : "secondary"}>
              {compte.role === "admin" ? "Admin" : "Enseignant"}
            </Badge>
            <Badge variant={compte.actif ? "secondary" : "destructive"}>
              {compte.actif ? "Accès actif" : "Accès bloqué"}
            </Badge>
            <Badge variant={active ? "outline" : "outline"}>{statutConnexion(compte)}</Badge>
          </div>
          <p className="truncate text-sm text-muted-foreground">
            {compte.email}
            {compte.nomIcs ? ` · ADE : ${compte.nomIcs}` : " · Sans nom ADE"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-2">
        {compte.actif && (
          <BoutonLienActivation
            enseignantId={compte.id}
            libelle={active ? "Nouveau lien" : "Lien d'activation"}
          />
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => {
            setEdition((v) => !v);
            setConfirmationSuppr(false);
          }}
        >
          <Pencil aria-hidden="true" />
          Modifier
        </Button>

        {active && (
          <form action={actionRevoq}>
            <input type="hidden" name="id" value={compte.id} />
            <Button type="submit" variant="outline" size="sm" className="h-9" disabled={enCoursRevoq}>
              {enCoursRevoq ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <KeyRound aria-hidden="true" />
              )}
              Révoquer accès
            </Button>
          </form>
        )}

        {!estMoi && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="ml-auto h-9"
            onClick={() => {
              setConfirmationSuppr((v) => !v);
              setEdition(false);
            }}
          >
            <Trash2 aria-hidden="true" />
            Supprimer
          </Button>
        )}
      </div>

      {etatRevoq && (
        <p
          role="status"
          className={cn(
            "flex items-center gap-2 text-xs font-medium",
            etatRevoq.succes ? "text-emerald-700" : "text-destructive"
          )}
        >
          {etatRevoq.succes ? <CircleCheck className="size-4" /> : <CircleAlert className="size-4" />}
          {etatRevoq.message}
        </p>
      )}

      {edition && (
        <form action={actionModif} className="space-y-3 rounded-xl border bg-background p-3">
          <input type="hidden" name="id" value={compte.id} />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor={`prenom-${compte.id}`} className="text-xs font-medium text-muted-foreground">
                Prénom
              </label>
              <Input id={`prenom-${compte.id}`} name="prenom" defaultValue={compte.prenom} required className="h-10" />
            </div>

            <div className="space-y-1">
              <label htmlFor={`nom-${compte.id}`} className="text-xs font-medium text-muted-foreground">
                Nom
              </label>
              <Input id={`nom-${compte.id}`} name="nom" defaultValue={compte.nom} required className="h-10" />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor={`email-${compte.id}`} className="text-xs font-medium text-muted-foreground">
                Email de connexion
              </label>
              <Input
                id={`email-${compte.id}`}
                name="email"
                type="email"
                defaultValue={compte.email}
                required
                className="h-10"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor={`nomIcs-${compte.id}`} className="text-xs font-medium text-muted-foreground">
                Nom dans ADE (optionnel)
              </label>
              <Input id={`nomIcs-${compte.id}`} name="nomIcs" defaultValue={compte.nomIcs ?? ""} className="h-10" />
            </div>

            <div className="space-y-1">
              <label htmlFor={`role-${compte.id}`} className="text-xs font-medium text-muted-foreground">
                Rôle
              </label>
              <select
                id={`role-${compte.id}`}
                name="role"
                defaultValue={compte.role}
                disabled={estMoi}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"
              >
                <option value="enseignant">Enseignant</option>
                <option value="admin">Administrateur</option>
              </select>
              {estMoi && <input type="hidden" name="role" value={compte.role} />}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="actif"
              defaultChecked={compte.actif}
              disabled={estMoi}
              className="size-4"
            />
            <span className="flex items-center gap-1.5">
              {!compte.actif && <ShieldBan className="size-4 text-destructive" aria-hidden="true" />}
              Compte autorisé à se connecter
            </span>
          </label>
          {estMoi && compte.actif && <input type="hidden" name="actif" value="on" />}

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
            <Button type="button" variant="ghost" size="sm" onClick={() => setEdition(false)}>
              Annuler
            </Button>
          </div>
        </form>
      )}

      {confirmationSuppr && (
        <form action={actionSuppr} className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
          <input type="hidden" name="id" value={compte.id} />
          <p className="text-sm text-destructive">
            Supprimer le compte de {compte.prenom} {compte.nom} ? Les appels déjà saisis seront conservés.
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
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmationSuppr(false)}>
              Annuler
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}
