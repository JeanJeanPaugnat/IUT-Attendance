import "@/app/ui/global.css";
import type { Metadata, Viewport } from "next";
import { geist, geistMono } from "@/app/ui/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: {
    template: "%s | Gestion des absences",
    default: "Gestion des absences",
  },
  description: "Application de gestion des présences et absences des élèves.",
};

export const viewport: Viewport = {
  themeColor: "#0d0e1a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={cn("dark", geist.variable, geistMono.variable)}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
