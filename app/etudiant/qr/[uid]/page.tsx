import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CircleAlert } from "lucide-react";
import {
  concerne,
  estAutonomie,
  estOuvert,
  estSurLeReseauIut,
  ouvrirSeance,
  ROTATION_QR_MS,
} from "@/app/lib/autonomie";
import { getCoursParUid } from "@/app/lib/calendar";
import { getEtudiantConnecte } from "@/app/lib/etudiants";
import { formaterHeure, formaterPublic } from "@/app/lib/format";
import { EtatVide } from "@/components/EtatVide";
import { QrTournant } from "@/components/etudiant/QrTournant";

export const metadata: Metadata = { title: "QR de présence" };

type PageProps = { params: Promise<{ uid: string }> };

/** Un élève du groupe affiche ce QR : la séance s'ouvre et il est pointé présent. */
export default async function Page({ params }: PageProps) {
  const etudiant = await getEtudiantConnecte();
  if (!etudiant) redirect("/etudiant/connexion");

  const cours = await getCoursParUid(decodeURIComponent((await params).uid));
  const probleme =
    !cours || !estAutonomie(cours) || !concerne(cours, etudiant)
      ? "Cette heure d'autonomie n'est pas celle de ton groupe."
      : !estOuvert(cours)
        ? "Cette heure d'autonomie n'a pas lieu maintenant."
        : !(await estSurLeReseauIut())
          ? "Connecte-toi au Wi-Fi de l'IUT (eduroam) puis réessaie."
          : null;

  if (cours && !probleme) await ouvrirSeance(cours, etudiant.id);

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 p-4">
      <Link
        href="/etudiant"
        className="inline-flex h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Retour
      </Link>

      {cours && !probleme ? (
        <>
          <div className="space-y-1 text-center">
            <h1 className="text-xl font-semibold">{cours.code}</h1>
            <p className="text-sm text-muted-foreground">
              {formaterPublic(cours)} · {formaterHeure(cours.debut)} - {formaterHeure(cours.fin)}
            </p>
          </div>
          <QrTournant coursUid={cours.uid} rotationMs={ROTATION_QR_MS} />
          <p className="text-center text-sm text-muted-foreground">
            Laisse cet écran ouvert. Le QR change toutes les {ROTATION_QR_MS / 1000} secondes :
            une photo envoyée à quelqu&apos;un d&apos;absent ne marchera pas.
          </p>
        </>
      ) : (
        <EtatVide icone={CircleAlert} titre="QR indisponible" description={probleme ?? undefined} />
      )}
    </main>
  );
}
