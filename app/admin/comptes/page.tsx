import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Search, UsersRound } from "lucide-react";
import { getComptes, getEtudiantsEmails } from "@/app/lib/comptes";
import { getCompteConnecte } from "@/app/lib/enseignants";
import { CarteCompteAdmin } from "@/components/admin/CarteCompteAdmin";
import { FormulaireNouveauCompte } from "@/components/admin/FormulaireNouveauCompte";
import { SectionEmailsEtudiants } from "@/components/admin/SectionEmailsEtudiants";
import { EtatVide } from "@/components/EtatVide";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Utilisateurs — Administration" };

interface PageProps {
  searchParams: Promise<{ role?: string; q?: string }>;
}

export default async function Page({ searchParams }: PageProps) {
  const courant = await getCompteConnecte();
  if (courant?.role !== "admin") notFound();

  const { role = "", q = "" } = await searchParams;
  const [comptes, etudiants] = await Promise.all([getComptes(), getEtudiantsEmails()]);

  const recherche = q.trim().toLowerCase();
  const comptesFiltres = comptes.filter((c) => {
    if (role === "admin" && c.role !== "admin") return false;
    if (role === "enseignant" && c.role !== "enseignant") return false;
    if (recherche) {
      const texte = `${c.prenom} ${c.nom} ${c.email} ${c.nomIcs ?? ""}`.toLowerCase();
      if (!texte.includes(recherche)) return false;
    }
    return true;
  });

  const nbAdmins = comptes.filter((c) => c.role === "admin").length;
  const nbEnseignants = comptes.filter((c) => c.role === "enseignant").length;
  const nbBloques = comptes.filter((c) => !c.actif).length;

  return (
    <div className="space-y-6">
      <section aria-label="Résumé utilisateurs" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Total comptes</p>
          <p className="mt-1 text-2xl font-semibold">{comptes.length}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Administrateurs</p>
          <p className="mt-1 text-2xl font-semibold text-primary">{nbAdmins}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Enseignants</p>
          <p className="mt-1 text-2xl font-semibold">{nbEnseignants}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Accès bloqués</p>
          <p className="mt-1 text-2xl font-semibold text-destructive">{nbBloques}</p>
        </div>
      </section>

      <FormulaireNouveauCompte />

      <form method="GET" action="/admin/comptes" className="flex flex-wrap gap-2 rounded-2xl border bg-card p-3">
        <div className="relative min-w-48 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Rechercher un compte (nom, email)…"
            className="h-10 pl-9 text-sm"
          />
        </div>

        <select
          name="role"
          defaultValue={role}
          aria-label="Filtrer par rôle"
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="">Tous les rôles</option>
          <option value="admin">Administrateurs</option>
          <option value="enseignant">Enseignants</option>
        </select>

        <Button type="submit" className="h-10 px-4">
          Filtrer
        </Button>

        {(role || q) && (
          <Link
            href="/admin/comptes"
            className="inline-flex h-10 items-center rounded-lg border px-3 text-sm hover:bg-muted"
          >
            Réinitialiser
          </Link>
        )}
      </form>

      <section className="space-y-3">
        <h2 className="font-semibold">
          Comptes admins &amp; enseignants{" "}
          <span className="font-normal text-muted-foreground">({comptesFiltres.length})</span>
        </h2>

        {comptesFiltres.length > 0 ? (
          <ul className="space-y-3">
            {comptesFiltres.map((compte) => (
              <CarteCompteAdmin key={compte.id} compte={compte} estMoi={compte.id === courant.id} />
            ))}
          </ul>
        ) : (
          <EtatVide
            icone={UsersRound}
            titre="Aucun compte trouvé"
            description="Modifiez votre recherche ou votre filtre de rôle."
          />
        )}
      </section>

      <SectionEmailsEtudiants etudiants={etudiants} />
    </div>
  );
}
