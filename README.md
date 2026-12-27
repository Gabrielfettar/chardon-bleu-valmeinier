# Le Chardon Bleu — site et espace restaurateur

Site du restaurant Le Chardon Bleu by La Marmotte Affamée (Valmeinier 1800).

- Site public (français / anglais) : accueil, carte, photos, horaires et accès, réservation du soir.
- Espace restaurateur sur `/admin` : réservations, horaires et fermetures, carte, photos, infos, réglages.
- Un seul serveur Node.js, données dans un fichier SQLite. Aucun service tiers obligatoire.

## Lancer sur son ordinateur

```bash
npm install
ADMIN_PASSWORD="un-mot-de-passe-solide" npm start
```

Puis ouvrir http://localhost:3000 (site) et http://localhost:3000/admin (espace restaurateur).
Node.js 20 ou plus récent.

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `ADMIN_PASSWORD` | Mot de passe admin au tout premier démarrage. Se change ensuite dans Réglages. S'il est absent, un mot de passe provisoire s'affiche dans les journaux du serveur. |
| `SITE_URL` | Adresse publique du site, par défaut `https://chardon-bleu-valmeinier.com`. |
| `DATA_DIR` | Dossier des données (base SQLite et photos envoyées). À placer sur un volume persistant. |
| `PORT` | Port d'écoute, 3000 par défaut. |
| `RESEND_API_KEY` | Facultatif. Active les e-mails (demande reçue, confirmation, refus) via Resend. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Facultatif. Autre façon d'envoyer les e-mails, par une boîte SMTP. |
| `MAIL_FROM` | Expéditeur des e-mails, par exemple `Le Chardon Bleu <reservation@chardon-bleu-valmeinier.com>`. |

Sans e-mail configuré, tout fonctionne : les demandes arrivent dans l'onglet Réservations.

## Mise en ligne sur Railway

1. Créer un projet, y déposer ce dossier (`railway up`, ou un dépôt GitHub relié).
2. Ajouter un **volume** monté sur `/data` : la base et les photos y sont conservées d'un déploiement à l'autre. Railway renseigne tout seul l'emplacement du volume ; sinon définir `DATA_DIR=/data`.
3. Définir `ADMIN_PASSWORD` et `SITE_URL`.
4. Dans Settings > Networking, ajouter le domaine `chardon-bleu-valmeinier.com` (et `www`), puis recopier chez Namecheap (Advanced DNS) les enregistrements CNAME que Railway indique.

## Où modifier quoi

- Textes de la page d'accueil : `public/js/site.js` (bloc `T`, français et anglais) et `public/index.html`.
- Couleurs et mise en page : `public/css/site.css`.
- Contenu de départ (carte, horaires, infos légales) : `src/defaults.js`. Il ne sert qu'au premier démarrage ; ensuite tout se gère dans `/admin`.
- Photos fournies : `public/img`. Vidéo d'accueil : `public/video/terrasse.mp4`.
