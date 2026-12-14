import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface MessageErreurProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Message d'erreur qui secoue à l'apparition (transitions.dev : « Error state shake »).
 * Pour rejouer la secousse sur une nouvelle erreur, changer la `key` du composant.
 */
export function MessageErreur({ children, className }: MessageErreurProps) {
  return (
    <p
      role="alert"
      className={cn(
        "t-shake flex items-center gap-2 rounded-xl border border-absent/30 bg-absent/10 px-3 py-2.5 text-sm text-absent",
        className,
      )}
    >
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}
