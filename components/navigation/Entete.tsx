import { LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { seDeconnecter } from "@/app/lib/actions";
import { formaterDate, initiales } from "@/app/lib/format";

interface EnteteProps {
  prenom: string;
  nom: string;
  date: Date;
}

export function Entete({ prenom, nom, date }: EnteteProps) {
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
        <Avatar className="size-11">
          <AvatarFallback>{initiales(prenom, nom)}</AvatarFallback>
        </Avatar>
        <form action={seDeconnecter}>
          <button
            type="submit"
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="size-5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </header>
  );
}
