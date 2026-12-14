// Squelettes affichés pendant le chargement (loading.tsx).
import { Orbe } from "@/components/effets/Orbe";

const BLOC = "t-skel rounded-lg bg-white/8";

function EnteteSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-2">
        <div className={`${BLOC} h-3 w-32`} />
        <div className={`${BLOC} h-8 w-52`} />
      </div>
      <div className={`${BLOC} size-11 rounded-full`} />
    </div>
  );
}

/** Carte du cours en attente : l'orbe tourne au centre. */
function CarteCoursSkeleton() {
  return (
    <div className="surface relative grid h-44 place-items-center overflow-hidden rounded-[28px] bg-linear-to-br from-violet-500/15 to-sky-500/5">
      <Orbe state="working" size={64} aria-label="Chargement du cours" />
    </div>
  );
}

function ListeElevesSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={`${BLOC} h-20 rounded-2xl`} />
        ))}
      </div>
      <ul className="surface divide-y overflow-hidden rounded-[28px]">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex items-center gap-3 p-3">
            <div className={`${BLOC} size-12 rounded-full`} />
            <div className="flex-1 space-y-2">
              <div className={`${BLOC} h-4 w-24`} />
              <div className={`${BLOC} h-3 w-32`} />
            </div>
            <div className={`${BLOC} h-12 w-34 rounded-2xl sm:w-64`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AccueilSkeleton() {
  return (
    <main className="mx-auto min-h-dvh max-w-2xl space-y-6 p-4" aria-busy="true" aria-label="Chargement">
      <EnteteSkeleton />
      <CarteCoursSkeleton />
      <ListeElevesSkeleton />
    </main>
  );
}

export function AccueilEtudiantSkeleton() {
  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 p-4" aria-busy="true" aria-label="Chargement">
      <EnteteSkeleton />
      <CarteCoursSkeleton />
      <div className={`${BLOC} aspect-square rounded-[28px]`} />
      <div className={`${BLOC} h-14 rounded-2xl`} />
    </main>
  );
}
