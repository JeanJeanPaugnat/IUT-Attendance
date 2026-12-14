import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { EcranConnexion, LIEN_PIED } from "@/components/auth/EcranConnexion";
import { FormulaireConnexionEtudiant } from "@/components/etudiant/FormulaireConnexionEtudiant";

export const metadata: Metadata = { title: "Connexion étudiant" };

export default function Page() {
  return (
    <EcranConnexion
      surtitre="Espace étudiant"
      titre={<>Heure d&apos;autonomie</>}
      description="Connecte-toi avec ton prénom et ton nom pour valider ta présence."
      orbe="connecting"
      pied={
        <Link href="/login" className={LIEN_PIED}>
          Vous êtes enseignant ?
        </Link>
      }
    >
      {/* useSearchParams (callbackUrl) doit être dans un Suspense. */}
      <Suspense>
        <FormulaireConnexionEtudiant />
      </Suspense>
    </EcranConnexion>
  );
}
