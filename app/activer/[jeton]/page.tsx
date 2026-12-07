import type { Metadata } from "next";
import { LinkIcon } from "lucide-react";
import { getEnseignantParJeton } from "@/app/lib/comptes";
import { FormulaireActivation } from "@/components/auth/FormulaireActivation";
import { EtatVide } from "@/components/EtatVide";

export const metadata: Metadata = { title: "Activer mon compte" };

type PageProps = {
  params: Promise<{ jeton: string }>;
};

export default async function Page({ params }: PageProps) {
  const { jeton } = await params;
  const enseignant = await getEnseignantParJeton(jeton);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 p-6">
      {enseignant ? (
        <>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">Bienvenue, {enseignant.prenom}</h1>
            <p className="text-sm text-muted-foreground">
              Activez votre compte <span className="font-medium text-foreground">{enseignant.email}</span> pour
              faire l&apos;appel depuis votre téléphone.
            </p>
          </div>
          <FormulaireActivation jeton={jeton} />
        </>
      ) : (
        <EtatVide
          icone={LinkIcon}
          titre="Lien expiré ou déjà utilisé"
          description="Demandez un nouveau lien d'activation à un administrateur."
        />
      )}
    </main>
  );
}
