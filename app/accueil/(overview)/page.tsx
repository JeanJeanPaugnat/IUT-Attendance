import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CalendarX2, UserX, Users } from "lucide-react";
import { getCoursAvecEleves } from "@/app/lib/appel";
import { lireDateParis } from "@/app/lib/calendar";
import { getCompteConnecte, getEnseignantAffiche, peutTester } from "@/app/lib/enseignants";
import { compterPasskeys } from "@/app/lib/passkeys";
import { ProposerPasskey } from "@/components/auth/ProposerPasskey";
import { PanneauTest } from "@/components/dev/PanneauTest";
import { EtatVide } from "@/components/EtatVide";
import { Entete } from "@/components/navigation/Entete";
import { CarteCours } from "@/components/planning/CarteCours";
import { FormulaireAppel } from "@/components/student/FormulaireAppel";

export const metadata: Metadata = { title: "Accueil" };

type PageProps = {
  // Mode test (admin, en développement) : ?prof=NOM Prénom et ?quand=2026-12-03T10:00.
  searchParams: Promise<{ prof?: string; quand?: string }>;
};

function lireMaintenant(quand: string | undefined, modeTest: boolean): Date {
  if (!modeTest || !quand) return new Date();
  const date = lireDateParis(quand);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export default async function Page({ searchParams }: PageProps) {
  const { prof, quand } = await searchParams;
  const compte = await getCompteConnecte();
  if (!compte) redirect("/login");

  const modeTest = peutTester(compte);
  const maintenant = lireMaintenant(quand, modeTest);
  const enseignant = await getEnseignantAffiche(prof);

  if (!enseignant) {
    return (
      <main className="mx-auto min-h-dvh max-w-2xl space-y-6 p-4">
        {modeTest && <PanneauTest prof={prof ?? null} maintenant={maintenant} />}
        <EtatVide
          icone={UserX}
          titre="Enseignant introuvable"
          description="Aucun enseignant ne correspond à ce compte."
        />
      </main>
    );
  }

  const [coursActuel, nbPasskeys] = await Promise.all([
    getCoursAvecEleves(enseignant.nomIcs, maintenant),
    compterPasskeys(compte.id),
  ]);

  return (
    <main className="mx-auto min-h-dvh max-w-2xl space-y-6 p-4 pb-0">
      {modeTest && <PanneauTest prof={enseignant.nomIcs} maintenant={maintenant} />}
      <Entete
        prenom={enseignant.prenom}
        nom={enseignant.nom}
        date={maintenant}
        admin={compte.role === "admin"}
      />
      {nbPasskeys === 0 && <ProposerPasskey />}

      {coursActuel ? (
        <>
          <CarteCours
            cours={coursActuel.cours}
            statut={coursActuel.statut}
            nombreEleves={coursActuel.eleves.length}
          />
          {coursActuel.eleves.length ? (
            <FormulaireAppel
              // Nouvelle clé = formulaire réinitialisé quand le cours change.
              key={coursActuel.cours.uid}
              coursUid={coursActuel.cours.uid}
              eleves={coursActuel.eleves}
              appel={coursActuel.appel}
            />
          ) : (
            <EtatVide icone={Users} titre="Aucun élève inscrit à ce cours" />
          )}
        </>
      ) : (
        <EtatVide
          icone={CalendarX2}
          titre="Plus de cours aujourd'hui"
          description="Votre prochain cours s'affichera ici."
        />
      )}
    </main>
  );
}
