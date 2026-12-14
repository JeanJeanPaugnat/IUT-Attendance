import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CircleAlert } from "lucide-react";
import {
  compterPresents,
  concerne,
  estAutonomie,
  estOuvert,
  estSurLeReseauIut,
  ouvrirSeance,
} from "@/app/lib/autonomie";
import { getCoursParUid } from "@/app/lib/calendar";
import { getEtudiantConnecte } from "@/app/lib/etudiants";
import { formaterHeure, formaterPublic } from "@/app/lib/format";
import { Apparition } from "@/components/effets/Apparition";
import { EtatVide } from "@/components/EtatVide";
import { Scanneur } from "@/components/etudiant/Scanneur";

export const metadata: Metadata = { title: "Scanner le groupe" };

type PageProps = { params: Promise<{ uid: string }> };

/** Un élève du groupe scanne les QR de tous les autres : ouvrir cette page ouvre la séance. */
export default async function Page({ params }: PageProps) {
  const etudiant = await getEtudiantConnecte();
  if (!etudiant) redirect("/etudiant/connexion");

  const cours = await getCoursParUid(decodeURIComponent((await params).uid));
  const probleme =
    !cours || !estAutonomie(cours) || !concerne(cours, etudiant)
      ? "Cette heure d'autonomie n'est pas celle de ton groupe."
      : !estOuvert(cours, etudiant)
        ? "Cette heure d'autonomie n'a pas lieu maintenant."
        : !(await estSurLeReseauIut())
          ? "Connecte-toi au Wi-Fi de l'IUT (eduroam) puis réessaie."
          : null;

  if (cours && !probleme) await ouvrirSeance(cours, etudiant.id);
  const compte = cours && !probleme ? await compterPresents(cours) : null;

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 p-4">
      <Link
        href="/etudiant"
        className="surface inline-flex h-11 items-center gap-2 rounded-full pr-4 pl-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Retour
      </Link>

      {cours && compte ? (
        <>
          <Apparition className="space-y-1 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{cours.code}</h1>
            <p className="font-mono text-xs tracking-wide text-muted-foreground">
              {formaterPublic(cours)} · {formaterHeure(cours.debut)} – {formaterHeure(cours.fin)}
            </p>
          </Apparition>
          <Apparition rang={1}>
            <Scanneur coursUid={cours.uid} presents={compte.presents} total={compte.total} />
          </Apparition>
          <p className="text-center text-sm text-balance text-muted-foreground">
            Vérifie que la photo correspond à la personne devant toi. Tant qu&apos;un élève n&apos;est
            pas scanné, il est noté absent.
          </p>
        </>
      ) : (
        <EtatVide icone={CircleAlert} titre="Scanner indisponible" description={probleme ?? undefined} />
      )}
    </main>
  );
}
