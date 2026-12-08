"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { confirmerPresence } from "@/app/lib/actions-etudiant";
import { Button } from "@/components/ui/button";

interface BoutonPresenceProps {
  jeton: string;
}

/** Après le scan : l'élève confirme lui-même sa présence d'un appui. */
export function BoutonPresence({ jeton }: BoutonPresenceProps) {
  const [etat, action, enCours] = useActionState(confirmerPresence.bind(null, jeton), null);

  if (etat?.succes) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl bg-green-100 px-6 py-10 text-center text-green-900 dark:bg-green-950 dark:text-green-100">
        <CircleCheck className="size-12" aria-hidden="true" />
        <p className="text-lg font-semibold">
          {etat.statut === "retard" ? "Enregistré en retard" : "Présence enregistrée"}
        </p>
        <Link href="/etudiant" className="text-sm underline underline-offset-4">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {etat && !etat.succes && (
        <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {etat.message}
        </p>
      )}
      <Button type="submit" disabled={enCours} className="h-14 w-full text-base">
        {enCours && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {enCours ? "Enregistrement…" : "Je suis présent·e"}
      </Button>
    </form>
  );
}
