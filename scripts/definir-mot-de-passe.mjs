// Active un compte enseignant : enregistre son mot de passe (hash bcrypt), et en fait un admin si demandé.
//   node --env-file=.env scripts/definir-mot-de-passe.mjs <email> <mot de passe> [--admin]
//
// Un admin voit le panneau « Mode test » (en développement) et peut faire l'appel de tous les cours.

import bcrypt from 'bcrypt';
import postgres from 'postgres';

const [email, motDePasse, option] = process.argv.slice(2);
if (!email || !motDePasse || motDePasse.length < 6) {
  console.error('Usage : node --env-file=.env scripts/definir-mot-de-passe.mjs <email> <mot de passe (6 car. min)> [--admin]');
  process.exit(1);
}

const sql = postgres(process.env.POSTGRES_URL, { ssl: 'require', prepare: false });
const hash = await bcrypt.hash(motDePasse, 10);
const role = option === '--admin' ? 'admin' : null;

const comptes = await sql`
  UPDATE enseignants
  SET mot_de_passe = ${hash}, role = COALESCE(${role}, role)
  WHERE lower(email) = ${email.toLowerCase()}
  RETURNING prenom, nom, email, role`;
await sql.end();

if (!comptes.length) {
  console.error(`Aucun enseignant avec l'email ${email}.`);
  process.exit(1);
}
const [c] = comptes;
console.log(`Compte activé : ${c.prenom} ${c.nom} <${c.email}> (${c.role})`);
