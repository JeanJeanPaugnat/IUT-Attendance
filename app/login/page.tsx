import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { EcranConnexion, LIEN_PIED } from "@/components/auth/EcranConnexion";
import { FormulaireConnexion } from "@/components/auth/FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

export default function Page() {
  return (
    <EcranConnexion
      surtitre="Espace enseignant"
      titre={<>Faire l&apos;appel</>}
      description="Connectez-vous avec votre compte enseignant. Vous resterez connecté 30 jours."
      pied={
        <Link href="/etudiant/connexion" className={LIEN_PIED}>
          Vous êtes étudiant ?
        </Link>
      }
    >
      {/* useSearchParams (callbackUrl) doit être dans un Suspense. */}
      <Suspense>
        <FormulaireConnexion />
      </Suspense>
    </EcranConnexion>
  );
}
