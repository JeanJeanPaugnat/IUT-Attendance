import Link from "next/link";
import { LogOut, UsersRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Apparition } from "@/components/effets/Apparition";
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
  "surface grid size-11 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:text-foreground active:scale-95";

export function Entete({ prenom, nom, date, admin = false, deconnexion = seDeconnecter }: EnteteProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <Apparition>
          <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
            {formaterDate(date)}
          </p>
        </Apparition>
        <Apparition rang={1}>
          <h1 className="truncate text-3xl font-semibold tracking-tight">
            Bonjour,{" "}
            <span className="bg-linear-to-r from-violet-300 via-fuchsia-300 to-sky-300 bg-clip-text text-transparent">
              {prenom}
            </span>
          </h1>
        </Apparition>
      </div>

      <Apparition rang={2} className="flex shrink-0 items-center gap-2">
        {admin && (
          <Link href="/admin/comptes" aria-label="Gérer les comptes" title="Gérer les comptes" className={BOUTON_ICONE}>
            <UsersRound className="size-5" aria-hidden="true" />
          </Link>
        )}
        <span className="rounded-full bg-linear-to-br from-violet-400 via-fuchsia-400 to-sky-400 p-0.5">
          <Avatar className="size-10 border-2 border-background">
            <AvatarFallback className="bg-card text-sm font-semibold">{initiales(prenom, nom)}</AvatarFallback>
          </Avatar>
        </span>
        <form action={deconnexion}>
          <button type="submit" aria-label="Se déconnecter" title="Se déconnecter" className={BOUTON_ICONE}>
            <LogOut className="size-5" aria-hidden="true" />
          </button>
        </form>
      </Apparition>
    </header>
  );
}
