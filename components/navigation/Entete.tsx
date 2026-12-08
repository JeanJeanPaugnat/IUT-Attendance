import Link from "next/link";
import { LogOut, UsersRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { seDeconnecter } from "@/app/lib/actions";
import { formaterDate, initiales } from "@/app/lib/format";

interface EnteteProps {
  prenom: string;
  nom: string;
  date: Date;
  /** Affiche le lien vers la gestion des comptes. */
  admin?: boolean;
  /** Action du bouton de déconnexion (par défaut : retour à la connexion enseignant). */
  deconnexion?: () => Promise<void>;
}

const BOUTON_ICONE =
  "grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

export function Entete({ prenom, nom, date, admin = false, deconnexion = seDeconnecter }: EnteteProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {formaterDate(date)}
        </p>
        <h1 className="text-2xl font-semibold">
          Bonjour, {prenom}
        </h1>
      </div>

      <div className="flex items-center gap-1">
        {admin && (
          <Link href="/admin/comptes" aria-label="Gérer les comptes" title="Gérer les comptes" className={BOUTON_ICONE}>
            <UsersRound className="size-5" aria-hidden="true" />
          </Link>
        )}
        <Avatar className="size-11">
          <AvatarFallback>{initiales(prenom, nom)}</AvatarFallback>
        </Avatar>
        <form action={deconnexion}>
          <button
            type="submit"
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className={BOUTON_ICONE}
          >
            <LogOut className="size-5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </header>
  );
}
