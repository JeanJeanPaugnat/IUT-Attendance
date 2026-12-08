import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { FormulaireConnexionEtudiant } from "@/components/etudiant/FormulaireConnexionEtudiant";

export const metadata: Metadata = { title: "Connexion étudiant" };

export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 p-6">
      <div className="space-y-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <GraduationCap className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold">Heure d&apos;autonomie</h1>
        <p className="text-sm text-muted-foreground">
          Connecte-toi avec ton prénom et ton nom pour valider ta présence.
        </p>
      </div>

      {/* useSearchParams (callbackUrl) doit être dans un Suspense. */}
      <Suspense>
        <FormulaireConnexionEtudiant />
      </Suspense>

      <Link href="/login" className="text-center text-sm text-muted-foreground underline underline-offset-4">
        Vous êtes enseignant ?
      </Link>
    </main>
  );
}
