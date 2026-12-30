'use strict';
// Pages légales, générées à partir des infos saisies dans l'admin (onglet Infos).

const typo = (html) => html.replace(/'/g, '’').replace(/ ([?!:;])/g, '\u00a0$1');
const page = (title, rawBody) => { const body = typo(rawBody); return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Le Chardon Bleu, Valmeinier</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/img/favicon.png" type="image/png">
<link rel="stylesheet" href="/css/site.css">
</head>
<body class="plain">
<header class="plain-head"><a class="wordmark" href="/"><span class="logo-mark" aria-hidden="true"></span><span class="wordmark-text"><span class="wordmark-name">Le Chardon Bleu</span><span class="wordmark-by">by La Marmotte Affamée</span></span></a></header>
<main class="plain-main prose">
${body}
<p><a href="/">Revenir à l'accueil</a></p>
</main>
</body>
</html>`; };

exports.mentions = (info, esc) => {
  const l = info.legal || {};
  const row = (label, value) => (value ? `<dt>${label}</dt><dd>${esc(value)}</dd>` : '');
  return page('Mentions légales', `
<h1>Mentions légales</h1>
<h2>Éditeur du site</h2>
<dl class="legal-list">
${row('Société', l.company)}
${row('Forme', l.form)}
${row('Capital social', l.capital)}
${row('Siège social', l.siege)}
${row('RCS', l.rcs)}
${row("SIRET de l'établissement", l.siret)}
${row('TVA intracommunautaire', l.tva)}
${row('Restaurant', `${info.name}, ${info.address1}, ${info.postal} ${info.city}`)}
${row('Téléphone', info.phone)}
${row('E-mail', info.email)}
${row('Directeur de la publication', l.director)}
</dl>
${l.host ? `<h2>Hébergeur</h2><p>${esc(l.host)}</p>` : ''}
<h2>Propriété intellectuelle</h2>
<p>Les textes, photos, vidéos et le logo présentés sur ce site appartiennent au restaurant ${esc(info.name)} ou sont utilisés avec l'accord de leurs auteurs. Toute reproduction sans autorisation est interdite.</p>
<h2>Carte et allergènes</h2>
<p>La carte est présentée à titre indicatif : les plats et les prix peuvent changer en cours de saison. La liste des allergènes est disponible sur demande au restaurant. Prix nets, service compris.</p>
<h2>Données personnelles</h2>
<p>Voir la <a href="/confidentialite">politique de confidentialité</a>.</p>`);
};

exports.privacy = (info, esc) => {
  const l = info.legal || {};
  const contact = info.email ? `à ${esc(info.email)} ou ` : '';
  return page('Confidentialité', `
<h1>Politique de confidentialité</h1>
<h2>Ce que nous collectons</h2>
<p>Ce site ne comporte aucun formulaire : les réservations se prennent par téléphone. En le consultant, vous ne nous transmettez ni votre nom, ni votre e-mail, ni votre numéro.</p>
<h2>Réservations par téléphone</h2>
<p>Quand vous réservez par téléphone, le restaurant note votre nom, votre numéro, la date, l'heure et le nombre de personnes, uniquement pour vous garder la table et vous prévenir en cas d'imprévu. Nous n'envoyons pas de publicité et nous ne transmettons ces informations à personne.</p>
<h2>Anciennes demandes en ligne</h2>
<p>Le site a proposé un temps la réservation en ligne. Les demandes reçues à cette époque sont effacées automatiquement au plus tard 13 mois après la date du repas.</p>
<h2>Cookies</h2>
<p>Ce site n'utilise aucun cookie publicitaire ni outil de mesure d'audience. Un seul cookie peut être déposé : si vous choisissez une langue (français, anglais, néerlandais ou allemand), il retient ce choix pendant un an pour vous afficher le site dans cette langue à chaque visite. Sans ce choix, le site s'affiche dans la langue de votre navigateur. La carte d'accès est fournie par OpenStreetMap et ne se charge que si vous la demandez.</p>
<h2>Vos droits</h2>
<p>Vous pouvez demander à consulter, corriger ou effacer vos informations ${contact}par téléphone au ${esc(info.phone)}. Responsable du traitement : ${esc(l.company || info.name)}${l.siege ? `, ${esc(l.siege)}` : ''}. Vous pouvez aussi adresser une réclamation à la CNIL (cnil.fr).</p>`);
};

exports.notFound = () => page('Page introuvable', `
<h1>Cette page n'existe pas</h1>
<p>Le lien est peut-être ancien. La carte, les horaires et le numéro pour réserver sont sur la page d'accueil.</p>`);
