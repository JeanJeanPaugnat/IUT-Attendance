import type { Metadata } from "next";
import { LinkIcon } from "lucide-react";
import { getEnseignantParJeton } from "@/app/lib/comptes";
import { EcranConnexion } from "@/components/auth/EcranConnexion";
import { FormulaireActivation } from "@/components/auth/FormulaireActivation";
import { EtatVide } from "@/components/EtatVide";

export const metadata: Metadata = { title: "Activer mon compte" };

type PageProps = {
  params: Promise<{ jeton: string }>;
};

export default async function Page({ params }: PageProps) {
  const { jeton } = await params;
  const enseignant = await getEnseignantParJeton(jeton);

  if (!enseignant) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center p-6">
        <EtatVide
          icone={LinkIcon}
          titre="Lien expiré ou déjà utilisé"
          description="Demandez un nouveau lien d'activation à un administrateur."
        />
      </main>
    );
  }

  return (
    <EcranConnexion
      surtitre="Activation du compte"
      titre={<>Bienvenue, {enseignant.prenom}</>}
      description={
        <>
          Activez votre compte <span className="font-medium text-foreground">{enseignant.email}</span> pour faire
          l&apos;appel depuis votre téléphone.
        </>
      }
      orbe="shaping"
    >
      <FormulaireActivation jeton={jeton} />
    </EcranConnexion>
  );
}
