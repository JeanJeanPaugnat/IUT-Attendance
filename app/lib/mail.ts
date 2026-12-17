// Envoi d'emails : Resend (API HTTP) ou SMTP (Nodemailer) selon les variables d'environnement.
// À n'utiliser que côté serveur.

import 'server-only';
import nodemailer from 'nodemailer';

export type EmailMessage = {
  destinataire: string;
  sujet: string;
  texte: string;
  html?: string;
};

export type FournisseurMail = 'resend' | 'smtp' | 'aucun';

export function getFournisseurMail(): FournisseurMail {
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.SMTP_HOST) return 'smtp';
  return 'aucun';
}

function getExpediteur(): string {
  return process.env.EMAIL_FROM || 'IUT Attendance <ne-pas-repondre@iut.local>';
}

async function envoyerViaResend(message: EmailMessage): Promise<void> {
  const reponse = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: getExpediteur(),
      to: [message.destinataire],
      subject: message.sujet,
      text: message.texte,
      html: message.html,
    }),
  });

  if (!reponse.ok) {
    const corps = await reponse.text();
    throw new Error(`Resend HTTP ${reponse.status} : ${corps}`);
  }
}

async function envoyerViaSmtp(message: EmailMessage): Promise<void> {
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  const transporteur = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS || '',
        }
      : undefined,
  });

  await transporteur.sendMail({
    from: getExpediteur(),
    to: message.destinataire,
    subject: message.sujet,
    text: message.texte,
    html: message.html,
  });
}

export async function envoyerEmail(message: EmailMessage): Promise<void> {
  const fournisseur = getFournisseurMail();
  if (fournisseur === 'resend') {
    await envoyerViaResend(message);
    return;
  }
  if (fournisseur === 'smtp') {
    await envoyerViaSmtp(message);
    return;
  }
  throw new Error(
    'Aucun service mail configuré (définissez RESEND_API_KEY ou SMTP_HOST dans les variables d’environnement).'
  );
}
