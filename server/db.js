import fs from 'node:fs';

// shortcut: un fichier JSON local (users/sessions ≈ PostgreSQL, metrics ≈ MongoDB) ; passer aux vraies BD avant plusieurs instances.
const DIR = new URL('../data/', import.meta.url), FILE = new URL('db.json', DIR), TMP = new URL('db.json.tmp', DIR);

export const db = fs.existsSync(FILE)
  ? JSON.parse(fs.readFileSync(FILE, 'utf8'))
  : { users: [], sessions: {}, metrics: [], workouts: [] };

export function save() {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(TMP, JSON.stringify(db));
  fs.renameSync(TMP, FILE); // écriture atomique : pas de fichier corrompu si le process s'arrête en plein milieu
}
