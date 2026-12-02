import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

      <Avatar className="size-11">
        <AvatarFallback>{initiales(prenom, nom)}</AvatarFallback>
      </Avatar>
    </header>
  );
}
