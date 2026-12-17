"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, ClipboardList, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

const ONGLETS = [
  { href: "/admin/absences", label: "Absences", icone: ClipboardList },
  { href: "/admin/rappels", label: "Rappels", icone: BellRing },
  { href: "/admin/comptes", label: "Utilisateurs", icone: UsersRound },
];

export function NavigationAdmin() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation administration" className="flex gap-2 overflow-x-auto pb-1">
      {ONGLETS.map(({ href, label, icone: Icone }) => {
        const actif = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={actif ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
              actif
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icone className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
