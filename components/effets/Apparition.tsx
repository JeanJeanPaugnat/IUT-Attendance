import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ApparitionProps {
  children: ReactNode;
  /** Rang dans la cascade : chaque rang arrive 40 ms après le précédent. */
  rang?: number;
  className?: string;
}

/** Entrée floutée qui monte, en cascade (transitions.dev : « Texts reveal »). */
export function Apparition({ children, rang = 0, className }: ApparitionProps) {
  return (
    <div className={cn("t-stagger-line", className)} style={{ "--i": rang } as CSSProperties}>
      {children}
    </div>
  );
}
