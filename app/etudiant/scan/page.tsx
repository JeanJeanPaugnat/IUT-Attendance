import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TimerOff } from "lucide-react";
import { lireJeton, VALIDITE_SCAN_MS } from "@/app/lib/autonomie";
import { getCoursParUid } from "@/app/lib/calendar";
import { getEtudiantConnecte } from "@/app/lib/etudiants";
import { formaterHeure, formaterPublic } from "@/app/lib/format";
import { EtatVide } from "@/components/EtatVide";
import { BoutonPresence } from "@/components/etudiant/BoutonPresence";

export const metadata: Metadata = { title: "Valider ma présence" };

type PageProps = { searchParams: Promise<{ j?: string }> };

/** Page ouverte en scannant le QR avec l'appareil photo du téléphone. */
export default async function Page({ searchParams }: PageProps) {
  const etudiant = await getEtudiantConnecte();
  if (!etudiant) redirect("/etudiant/connexion");

  const jeton = (await searchParams).j ?? "";
  const lu = lireJeton(jeton);
  const cours = lu && lu.age <= VALIDITE_SCAN_MS ? await getCoursParUid(lu.coursUid) : undefined;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-4">
      {cours ? (
        <>
          <div className="space-y-1 text-center">
            <p className="text-sm text-muted-foreground">
              {etudiant.prenom} {etudiant.nom}
            </p>
            <h1 className="text-2xl font-semibold">{cours.code}</h1>
            <p className="text-sm text-muted-foreground">
              {formaterPublic(cours)} · {formaterHeure(cours.debut)} - {formaterHeure(cours.fin)}
            </p>
          </div>
          <BoutonPresence jeton={jeton} />
        </>
      ) : (
        <>
          <EtatVide
            icone={TimerOff}
            titre="QR expiré"
            description="Rescanne le QR affiché dans la salle : il change toutes les 10 secondes."
          />
          <Link href="/etudiant" className="text-center text-sm underline underline-offset-4">
            Retour à l&apos;accueil
          </Link>
        </>
      )}
    </main>
  );
}
