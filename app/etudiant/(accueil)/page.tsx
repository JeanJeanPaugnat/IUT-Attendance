import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarX2, ScanLine } from "lucide-react";
import { Apparition } from "@/components/effets/Apparition";
import { deconnecterEtudiant } from "@/app/lib/actions-etudiant";
import {
  compterPresents,
  estOuvert,
  getAutonomieActuelle,
  getStatut,
  ROTATION_QR_MS,
} from "@/app/lib/autonomie";
import { lireDateParis } from "@/app/lib/calendar";
import { getEtudiantConnecte } from "@/app/lib/etudiants";
import { estCompteDeTest } from "@/app/lib/mode-test";
import { PanneauTestEtudiant } from "@/components/dev/PanneauTestEtudiant";
import { EtatVide } from "@/components/EtatVide";
import { MonQr } from "@/components/etudiant/MonQr";
import { Entete } from "@/components/navigation/Entete";
import { CarteCours } from "@/components/planning/CarteCours";

export const metadata: Metadata = { title: "Heure d'autonomie" };

type PageProps = {
  // Mode test (voir mode-test.ts) : ?quand=2026-12-03T10:00 pour simuler un autre moment.
  searchParams: Promise<{ quand?: string }>;
};

function lireMaintenant(quand: string | undefined, modeTest: boolean): Date {
  if (!modeTest || !quand) return new Date();
  const date = lireDateParis(quand);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export default async function Page({ searchParams }: PageProps) {
  const etudiant = await getEtudiantConnecte();
  if (!etudiant) redirect("/etudiant/connexion");

  const modeTest = estCompteDeTest(etudiant);
  const maintenant = lireMaintenant((await searchParams).quand, modeTest);
  const autonomie = await getAutonomieActuelle(etudiant, maintenant);
  const [statut, compte] = autonomie
    ? await Promise.all([getStatut(autonomie.cours.uid, etudiant.id), compterPresents(autonomie.cours)])
    : [null, null];

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 p-4">
      {modeTest && <PanneauTestEtudiant etudiant={etudiant} maintenant={maintenant} />}
      <Entete
        prenom={etudiant.prenom}
        nom={etudiant.nom}
        date={maintenant}
        deconnexion={deconnecterEtudiant}
      />

      {autonomie && compte ? (
        <>
          <CarteCours cours={autonomie.cours} statut={autonomie.statut} nombreEleves={compte.total} />
          {estOuvert(autonomie.cours, etudiant, maintenant) && (
            <>
              <Apparition rang={4}>
                <MonQr coursUid={autonomie.cours.uid} statutInitial={statut} rotationMs={ROTATION_QR_MS} />
              </Apparition>
              <Apparition rang={5} className="space-y-2">
                <Link
                  // Pas de préchargement : ouvrir le scanner ouvre la séance.
                  prefetch={false}
                  href={`/etudiant/scanner/${encodeURIComponent(autonomie.cours.uid)}`}
                  className="surface flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-semibold transition-transform duration-150 hover:bg-white/10 active:scale-[0.98]"
                >
                  <ScanLine className="size-5 text-sky-300" aria-hidden="true" />
                  Je scanne pour le groupe
                </Link>
                <p className="text-center text-xs text-muted-foreground">
                  Un seul élève scanne les QR de tous les autres.
                </p>
              </Apparition>
            </>
          )}
        </>
      ) : (
        <EtatVide
          icone={CalendarX2}
          titre="Pas d'heure d'autonomie aujourd'hui"
          description="La prochaine s'affichera ici."
        />
      )}
    </main>
  );
}
