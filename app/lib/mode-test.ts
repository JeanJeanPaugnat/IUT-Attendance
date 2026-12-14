// Mode test : simuler un autre moment (et, côté enseignant, un autre prof) pour faire une démo.
//  - en développement : toujours permis (enseignants : admins seulement, voir peutTester) ;
//  - en production : seulement pour les comptes listés dans COMPTES_MODE_TEST, séparés par
//    des virgules : un email, ou « Prénom Nom » (les élèves n'ont pas d'email en base).

type Compte = { email: string | null; prenom: string; nom: string };

/** Ce compte (enseignant ou étudiant) peut-il utiliser le mode test ? */
export function estCompteDeTest(compte: Compte): boolean {
  if (process.env.NODE_ENV !== 'production') return true;
  const autorises = (process.env.COMPTES_MODE_TEST ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const identifiants = [compte.email, `${compte.prenom} ${compte.nom}`];
  return identifiants.some((id) => !!id && autorises.includes(id.trim().toLowerCase()));
}
