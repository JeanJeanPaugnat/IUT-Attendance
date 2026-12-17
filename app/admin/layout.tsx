import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getCompteConnecte } from "@/app/lib/enseignants";
import { NavigationAdmin } from "@/components/admin/NavigationAdmin";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Accès strictement réservé aux administrateurs (sinon 404).
  const compte = await getCompteConnecte();
  if (compte?.role !== "admin") notFound();

  return (
    <main className="mx-auto min-h-dvh max-w-4xl space-y-6 p-4 pb-12">
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href="/accueil"
              aria-label="Retour à l'accueil"
              className="grid size-11 place-items-center rounded-full hover:bg-muted"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </Link>
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Espace sécurisé
              </p>
              <h1 className="text-2xl font-semibold">Administration</h1>
            </div>
          </div>
          <p className="hidden text-sm text-muted-foreground sm:block">
            {compte.prenom} {compte.nom}
          </p>
        </div>

        <NavigationAdmin />
      </header>

      {children}
    </main>
  );
}
