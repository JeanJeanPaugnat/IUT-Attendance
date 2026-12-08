// Squelettes affichés pendant le chargement (loading.tsx).
const shimmer =
  "before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent";

export function EnteteSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="h-4 w-32 rounded-md bg-muted" />
        <div className="h-7 w-48 rounded-md bg-muted" />
      </div>
      <div className="size-11 rounded-full bg-muted" />
    </div>
  );
}

export function CarteCoursSkeleton() {
  return (
    <div className="space-y-5 rounded-3xl bg-primary/20 p-5">
      <div className="h-4 w-20 rounded-md bg-primary/20" />
      <div className="space-y-2">
        <div className="h-6 w-40 rounded-md bg-primary/20" />
        <div className="h-4 w-28 rounded-md bg-primary/20" />
      </div>
      <div className="h-4 w-56 rounded-md bg-primary/20" />
    </div>
  );
}

export function LigneEleveSkeleton() {
  return (
    <li className="flex items-center gap-3 p-3">
      <div className="size-10 rounded-full bg-muted" />
      <div className="h-4 flex-1 rounded-md bg-muted" />
      <div className="h-5 w-8 rounded-full bg-muted" />
    </li>
  );
}

export function ListeElevesSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-6 w-32 rounded-md bg-muted" />
      <ul className="divide-y rounded-2xl border">
        {Array.from({ length: 6 }, (_, i) => (
          <LigneEleveSkeleton key={i} />
        ))}
      </ul>
    </div>
  );
}

export function AccueilSkeleton() {
  return (
    <main
      className={`${shimmer} relative mx-auto min-h-dvh max-w-2xl space-y-6 overflow-hidden p-4`}
      aria-busy="true"
      aria-label="Chargement"
    >
      <EnteteSkeleton />
      <CarteCoursSkeleton />
      <ListeElevesSkeleton />
    </main>
  );
}

export function AccueilEtudiantSkeleton() {
  return (
    <main
      className={`${shimmer} relative mx-auto min-h-dvh max-w-md space-y-6 overflow-hidden p-4`}
      aria-busy="true"
      aria-label="Chargement"
    >
      <EnteteSkeleton />
      <CarteCoursSkeleton />
      <div className="h-20 rounded-2xl bg-muted" />
      <div className="h-12 rounded-lg bg-muted" />
    </main>
  );
}
