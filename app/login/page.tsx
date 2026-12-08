import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { FormulaireConnexion } from "@/components/auth/FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 p-6">
      <div className="space-y-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <ClipboardCheck className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold">Faire l&apos;appel</h1>
        <p className="text-sm text-muted-foreground">
          Connectez-vous avec votre compte enseignant. Vous resterez connecté 30 jours.
        </p>
      </div>

      {/* useSearchParams (callbackUrl) doit être dans un Suspense. */}
      <Suspense>
        <FormulaireConnexion />
      </Suspense>

      <Link href="/etudiant/connexion" className="text-center text-sm text-muted-foreground underline underline-offset-4">
        Vous êtes étudiant ?
      </Link>
    </main>
  );
}
