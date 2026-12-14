import { cn } from "@/lib/utils";

interface CheckSuccesProps {
  className?: string;
}

/** Coche qui se dessine en tournant (transitions.dev : « Success check »), jouée au montage. */
export function CheckSucces({ className }: CheckSuccesProps) {
  return (
    <span className={cn("t-success-check", className)} data-state="in" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" className="size-full">
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          // Longueur réelle du tracé (≈ 19.8), arrondie au-dessus.
          style={{ strokeDasharray: 21, strokeDashoffset: 21 }}
        />
      </svg>
    </span>
  );
}
