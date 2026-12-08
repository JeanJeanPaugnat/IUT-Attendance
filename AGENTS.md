# Instructions du projet — IUT-Attendance

Ce document définit le contexte, l'architecture, les conventions de code et la feuille de route que l'assistant IA doit impérativement suivre sur ce projet.

---

## 1. Objectif du projet

Application web de gestion des absences et des retards des étudiants pour des cours (IUT).

Fonctionnement principal :
1. Récupérer et parser les cours à jour via des flux calendriers `.ics`.
2. Associer le cours actuel d'un enseignant aux étudiants inscrits à ce cours (données administrées en base).
3. Permettre à l'enseignant de faire l'appel rapidement et d'enregistrer les présences, absences et retards.

---

## 2. Stack technique

- **Framework** : Next.js (App Router, Server Components, Server Actions / Route Handlers) avec TypeScript.
- **Base de données** : Supabase PostgreSQL (client `postgres`, schémas dans `supabase/`).
- **Authentification** : NextAuth (`next-auth` v5, configuration dans `auth.ts` et `auth.config.ts`).
- **UI & Styles** : Tailwind CSS + composants UI réutilisables (`components/ui/`, `app/ui/`, Base UI / shadcn).
- **Validation** : `zod`.

---

## 3. Architecture et standards Next.js

- Suivre rigoureusement les bonnes pratiques officielles de Next.js App Router (référence : [Next.js Learn — Dashboard App](https://nextjs.org/learn/dashboard-app)).
- Respecter une architecture claire et modulaire :
  - **Pages et routing (`app/`)** : utiliser les fichiers standards (`layout.tsx`, `page.tsx`, `loading.tsx`, etc.) et des *route groups* lorsque pertinent.
    - Exemple : `app/accueil/` avec son `layout.tsx` (si besoin) ou redirection, et un sous-dossier `(overview)/` contenant `loading.tsx` (skeleton) et `page.tsx`.
  - **Composants UI (`components/`, `app/ui/`)** : créer et réutiliser de vrais composants UI dédiés (boutons, cartes, formulaires, skeletons, navigation), ne pas tout imbriquer dans les pages.
  - **Logique métier et accès aux données (`app/lib/`)** : isoler la logique serveur, les requêtes PostgreSQL, le parsing `.ics` et les définitions TypeScript.

---

## 4. Design et ergonomie

- **Mobile-first obligatoire** : concevoir toutes les interfaces d'abord pour mobile (usage rapide par un enseignant en salle de cours), puis adapter aux tablettes et ordinateurs (`sm:`, `md:`, `lg:`).
- Interfaces simples, lisibles et efficaces pour limiter le nombre de clics lors d'un appel.

---

## 5. Conventions de code

- Écrire un code **net, concis, simple et maintenable** (éviter la sur-ingénierie).
- **Éviter les fonctions fléchées** (`const maFonction = () => ...`) : privilégier les déclarations `function` nommées (pour les composants React, les fonctions utilitaires, les Server Actions, etc.), sauf pour de courts callbacks inline (ex. `.map()`, `.filter()`).
- Typer proprement avec TypeScript (pas de `any` injustifié).
- Utiliser les Server Components par défaut, et n'ajouter `'use client'` que sur les composants qui nécessitent de l'interactivité navigateur.

---

## 6. Versionning

Tu vas devoir faire des branches pour chaque feature conséquente qui a du sens, tu devras commit et push je ferai les merge sur master.

## 6. Feuille de route (par étapes)

Respecter l'ordre des priorités suivant :

1. **Étape 1 — Cours actuel et liste des étudiants**
   - Page principale affichant le cours actuel du professeur connecté (issu des calendriers `.ics`) ainsi que la liste des étudiants rattachés à ce cours.
2. **Étape 2 — Gestion de l'appel et enregistrement en base**
   - Permettre de marquer chaque étudiant comme **présent**, **absent** ou **en retard**, puis valider l'appel pour enregistrer les données dans Supabase PostgreSQL.
3. **Étape 3 — Connexion ultra-simple et rapide**
   - Créer une page de connexion la plus simple et fluide possible.
   - Être force de proposition sur la méthode d'authentification la plus rapide pour l'utilisateur (ex. Passkey / WebAuthn, Magic Link, fournisseur OAuth, etc.).
4. **Étape 4 — Heures d'autonomie : appel autonome par QR code**
   - Aucun enseignant : l'appel se fait entre élèves. Chaque élève affiche SON QR (identité signée, change toutes les 10 s), un seul élève du groupe scanne tout le monde dans l'app et voit nom + photo de chacun (le scan fait foi, pas de validation enseignant).
   - Anti-triche : QR personnel tournant signé (une capture envoyée à un camarade est refusée), vérification visuelle par photo, QR et scan accessibles uniquement depuis le Wi-Fi de l'IUT (eduroam).
   - **4a (fait, version de test)** : connexion étudiant par prénom + nom, QR personnel tournant, scanner dans l'app, pointage présent / retard / absent.
   - **4b (à venir)** : vraie connexion étudiant (passkey liée au téléphone de l'élève) pour empêcher de pointer au nom d'un autre.
   - **4c (à venir)** : récapitulatif des heures d'autonomie côté enseignant / admin.
5. **Étape 5 — Refonte UI/UX avec Figma**
   - Refondre l'interface à partir des maquettes Figma fournies par l'utilisateur.
   - **Important** : cette étape nécessite la collaboration et les validations de l'utilisateur avant implémentation.
