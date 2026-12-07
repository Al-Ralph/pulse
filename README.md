# Pulse · Coach IA

Recommandation d'activités physiques personnalisée (projet 7).

## Lancer

```bash
npm install
npm run dev        # http://localhost:5180
```

Compte démo : `demo@pulse.app` / `demo1234` (45 jours de données simulées). Supprimer `data/` pour repartir de zéro.

- `npm test` : tests du moteur IA (sécurité, adaptation, validation, régression, gamification)
- `npm run build && npm start` : version production

## Architecture

| Service | Fichier | Rôle |
|---|---|---|
| Utilisateurs | `server/index.js` | inscription, connexion (scrypt), profil validé |
| Analyse santé | `server/health.js` | validation des mesures capteurs, forme du jour, régression du poids, insights |
| Recommandations IA | `server/reco.js` | filtrage de sécurité (blessures, IMC, âge, forme), scoring par objectif/préférences/affinités apprises, dosage, plan hebdo, adaptation par feedback |
| Motivation | `server/gamification.js` | XP, niveaux, séries, badges, notifications |
| Front web | `web/` | React + Vite, responsive (mobile : barre d'onglets) |

Stockage : `data/db.json` (à remplacer par PostgreSQL pour les utilisateurs et MongoDB pour les métriques).
La synchronisation Google Fit / Apple Santé / Garmin / Fitbit est simulée.
