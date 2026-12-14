// Mode test : simuler un autre moment (et, côté enseignant, un autre prof) pour faire une démo.
//  - en développement : toujours permis (enseignants : admins seulement, voir peutTester) ;
//  - en production : seulement pour les emails listés dans COMPTES_MODE_TEST (séparés par des virgules).

/** Ce compte (enseignant ou étudiant) est-il un compte de démo en production ? */
export function estCompteDeTest(email: string): boolean {
  if (process.env.NODE_ENV !== 'production') return true;
  return (process.env.COMPTES_MODE_TEST ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .includes(email.toLowerCase());
}
