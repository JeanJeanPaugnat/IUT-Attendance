import type { Metadata } from "next";
import { CalendarX2, UserX, Users } from "lucide-react";
import { getCoursAvecEleves } from "@/app/lib/appel";
import { lireDateParis } from "@/app/lib/calendar";
import { getEnseignantConnecte } from "@/app/lib/enseignants";
import { PanneauTest } from "@/components/dev/PanneauTest";
import { EtatVide } from "@/components/EtatVide";
import { Entete } from "@/components/navigation/Entete";
import { CarteCours } from "@/components/planning/CarteCours";
import { FormulaireAppel } from "@/components/student/FormulaireAppel";

export const metadata: Metadata = { title: "Accueil" };

type PageProps = {
  // En développement : ?prof=NOM Prénom et ?quand=2026-12-03T10:00 pour tester.
  searchParams: Promise<{ prof?: string; quand?: string }>;
};

function lireMaintenant(quand?: string): Date {
  if (process.env.NODE_ENV === "production" || !quand) return new Date();
  const date = lireDateParis(quand);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export default async function Page({ searchParams }: PageProps) {
  const { prof, quand } = await searchParams;
  const maintenant = lireMaintenant(quand);
  const enseignant = await getEnseignantConnecte(prof);

  if (!enseignant) {
    return (
      <main className="mx-auto min-h-dvh max-w-2xl space-y-6 p-4">
        <PanneauTest prof={prof ?? null} maintenant={maintenant} />
        <EtatVide
          icone={UserX}
          titre="Enseignant introuvable"
          description="Aucun enseignant ne correspond à ce compte."
        />
      </main>
    );
  }

  const coursActuel = await getCoursAvecEleves(enseignant.nomIcs, maintenant);

  return (
    <main className="mx-auto min-h-dvh max-w-2xl space-y-6 p-4 pb-0">
      <PanneauTest prof={enseignant.nomIcs} maintenant={maintenant} />
      <Entete prenom={enseignant.prenom} nom={enseignant.nom} date={maintenant} />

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
              presences={coursActuel.presences}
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
