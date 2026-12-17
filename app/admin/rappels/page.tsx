import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle, MailCheck } from "lucide-react";
import { getCompteConnecte } from "@/app/lib/enseignants";
import { getFournisseurMail } from "@/app/lib/mail";
import {
  getIndicateursRappels,
  getJournauxRappels,
  getParametresRappels,
} from "@/app/lib/rappels";
import { BoutonLancerRappels } from "@/components/admin/BoutonLancerRappels";
import { FormulaireParametresRappels } from "@/components/admin/FormulaireParametresRappels";
import { EtatVide } from "@/components/EtatVide";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Rappels — Administration" };

const formateurDateHeure = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "short",
  timeStyle: "short",
});

function libelleFournisseur(fournisseur: ReturnType<typeof getFournisseurMail>): string {
  switch (fournisseur) {
    case "resend":
      return "Resend configuré";
    case "smtp":
      return "SMTP configuré";
    case "aucun":
      return "Service mail non configuré";
  }
}

export default async function AdminRappelsPage() {
  if ((await getCompteConnecte())?.role !== "admin") notFound();

  const [parametres, indicateurs, journaux] = await Promise.all([
    getParametresRappels(),
    getIndicateursRappels(),
    getJournauxRappels(40),
  ]);
  const fournisseur = getFournisseurMail();

  return (
    <div className="space-y-6">
      <section aria-label="État des rappels" className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Absences &lt; 48h non justifiées</p>
          <p className="mt-1 text-2xl font-semibold text-amber-600">{indicateurs.enFenetre48h}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Avis &gt; 48h en attente d&apos;envoi</p>
          <p className="mt-1 text-2xl font-semibold text-destructive">{indicateurs.expireesSansMail}</p>
        </div>
        <div className="rounded-2xl border bg-card p-3">
          <p className="text-xs text-muted-foreground">Service d&apos;envoi</p>
          <div className="mt-1.5">
            <Badge variant={fournisseur === "aucun" ? "destructive" : "secondary"}>
              {libelleFournisseur(fournisseur)}
            </Badge>
          </div>
        </div>
      </section>

      {fournisseur === "aucun" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">Aucun service d&apos;envoi d&apos;email configuré</p>
            <p className="text-muted-foreground">
              Définissez <code>RESEND_API_KEY</code> (ou <code>SMTP_HOST</code>, <code>SMTP_PORT</code>,{" "}
              <code>SMTP_USER</code>, <code>SMTP_PASS</code>) ainsi que <code>EMAIL_FROM</code> et{" "}
              <code>CRON_SECRET</code> dans vos variables d&apos;environnement.
            </p>
          </div>
        </div>
      )}

      {indicateurs.sansEmailActives > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            <strong>{indicateurs.sansEmailActives}</strong> absence(s) concernent un étudiant sans adresse email
            renseignée en base : aucun mail ne pourra leur être envoyé tant que leur email n&apos;est pas ajouté.
          </p>
        </div>
      )}

      <FormulaireParametresRappels parametres={parametres} />

      <BoutonLancerRappels />

      <section className="space-y-3">
        <h2 className="font-semibold">
          Historique des envois{" "}
          <span className="font-normal text-muted-foreground">({journaux.length})</span>
        </h2>

        {journaux.length > 0 ? (
          <ul className="divide-y rounded-2xl border bg-card">
            {journaux.map((j) => (
              <li key={j.id} className="space-y-1 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">
                    {j.etudiantPrenom} {j.etudiantNom} · {j.coursCode}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline">
                      {j.type === "rappel_48h" ? "Rappel < 48h" : "Expiration > 48h"}
                    </Badge>
                    <Badge
                      variant={
                        j.statut === "envoye"
                          ? "secondary"
                          : j.statut === "erreur"
                            ? "destructive"
                            : "outline"
                      }
                    >
                      {j.statut === "envoye"
                        ? "Envoyé"
                        : j.statut === "ignore_sans_email"
                          ? "Sans email"
                          : "Erreur"}
                    </Badge>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {j.destinataire} · {formateurDateHeure.format(j.creeLe)}
                  {j.detail ? ` — ${j.detail}` : ""}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EtatVide
            icone={MailCheck}
            titre="Aucun rappel envoyé"
            description="Les prochains envois automatiques ou manuels apparaîtront ici."
          />
        )}
      </section>
    </div>
  );
}
