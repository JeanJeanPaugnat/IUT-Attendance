import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getComptes, type CompteResume } from "@/app/lib/comptes";
import { getCompteConnecte } from "@/app/lib/enseignants";
import { BoutonLienActivation } from "@/components/admin/BoutonLienActivation";
import { FormulaireNouveauCompte } from "@/components/admin/FormulaireNouveauCompte";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Comptes" };

/** Comment ce compte se connecte, en quelques mots. */
function statut(compte: CompteResume): string {
  const moyens = [
    compte.nbPasskeys && `${compte.nbPasskeys} passkey${compte.nbPasskeys > 1 ? "s" : ""}`,
    compte.aMotDePasse && "mot de passe",
  ].filter(Boolean);
  if (moyens.length) return moyens.join(" + ");
  return compte.lienEnCours ? "Lien envoyé" : "Pas encore activé";
}

export default async function Page() {
  // La page n'existe pas pour un non-admin (on ne révèle même pas qu'elle existe).
  if ((await getCompteConnecte())?.role !== "admin") notFound();

  const comptes = await getComptes();

  return (
    <div className="max-w-2xl space-y-6">
      <FormulaireNouveauCompte />

      <section className="space-y-2">
        <h2 className="font-semibold">
          Enseignants <span className="font-normal text-muted-foreground">({comptes.length})</span>
        </h2>
        <ul className="divide-y rounded-2xl border">
          {comptes.map((compte) => {
            const actif = compte.nbPasskeys > 0 || compte.aMotDePasse;
            return (
              <li key={compte.id} className="space-y-2 p-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="font-medium">
                    {compte.prenom} {compte.nom}
                  </p>
                  {compte.role === "admin" && <Badge>Admin</Badge>}
                  <Badge variant={actif ? "secondary" : "outline"}>{statut(compte)}</Badge>
                </div>
                <p className="truncate text-sm text-muted-foreground">{compte.email}</p>
                <BoutonLienActivation
                  enseignantId={compte.id}
                  libelle={actif ? "Nouveau lien" : "Lien d'activation"}
                />
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
