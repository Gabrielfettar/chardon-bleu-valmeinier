'use strict';
/*
 * Rendu des pages côté serveur : tout le contenu utile (textes, carte, horaires, questions,
 * données structurées) est dans le HTML envoyé, sans attendre le JavaScript.
 * Les moteurs de recherche et les assistants IA lisent ainsi la même chose que les visiteurs.
 */
const I = require('../public/js/i18n');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const jsonForHtml = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const isImage = (f) => /\.(jpe?g|png|webp)$/i.test(f.src);
const openDay = (d) => !d.closed && (d.ranges || []).length;

const priceNumber = (s) => {
  const m = String(s || '').match(/(\d+)(?:[.,](\d{1,2}))?/);
  return m ? Number(`${m[1]}.${(m[2] || '0').padEnd(2, '0')}`) : null;
};
const priceLabel = (lang, n) => {
  const comma = n.toFixed(2).replace('.', ',').replace(',00', '');
  if (lang === 'en') return `€${n.toFixed(2).replace('.00', '')}`;
  return lang === 'nl' ? `€ ${comma}` : `${comma} €`;
};
const urlFor = (siteUrl, lang) => (lang === 'fr' ? `${siteUrl}/` : `${siteUrl}/${lang}`);
const OG_LOCALES = { fr: 'fr_FR', en: 'en_GB', nl: 'nl_NL', de: 'de_DE' };
const isSupplement = (it) => /^\s*\+/.test(it.price || '') || /suppl[ée]ment/i.test(it.name || '');

function phone(info) {
  const digits = String(info.phone || '').replace(/\D/g, '');
  const national = digits.startsWith('0') ? digits.slice(1) : digits.replace(/^33/, '');
  return {
    tel: info.phone,
    telIntl: `+33 ${national[0]} ${national.slice(1).match(/.{1,2}/g).join(' ')}`,
    telE164: `+33${national}`,
    telHref: `tel:+33${national}`,
  };
}

// Tout ce dont les textes ont besoin, calculé une fois par page
function context(site, lang) {
  const { info, hours, menu } = site;
  const t = (key, vars) => I.t(lang, key, vars);
  const week = hours.week;
  const key = (d) => (openDay(d) ? d.ranges.map((g) => `${g.from}-${g.to}`).join('+') : 'x');
  const uniform = week.every((d) => key(d) === key(week[0])) && openDay(week[0]) && week[0].ranges.length === 1;
  const range = uniform ? { a: I.fmtTime(lang, week[0].ranges[0].from), b: I.fmtTime(lang, week[0].ranges[0].to) } : null;
  const fondues = menu.flatMap((c) => c.items || []).filter((it) => /fondue/i.test(it.name) && !isSupplement(it)).map((it) => priceNumber(it.price)).filter(Boolean);
  const kids = (menu.find((c) => /enfant/i.test(c.title)) || { items: [] }).items.map((it) => priceNumber(it.price)).filter(Boolean)[0];
  const vars = {
    ...phone(info),
    address: `${info.address1}, ${info.postal} ${info.city}`,
    hours: range ? t('hours.allWeek', range) : t('hours.varies'),
    hoursShort: range ? t('hours.allWeekShort', range) : t('hours.variesShort'),
    fondueFrom: fondues.length ? t('faq.fondueFrom', { p: priceLabel(lang, Math.min(...fondues)) }) : '',
    kidsPrice: kids ? t('faq.kidsPrice', { p: priceLabel(lang, kids) }) : '',
  };
  const faq = I.faq[lang].map(([q, a]) => [I.typo(lang, q), I.typo(lang, a).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')]);
  return { lang, t, vars, uniform, range, faq };
}

// ───────── Morceaux de page
const catTitle = (lang, c) => I.cat(lang, c).title;
const catNote = (lang, c) => I.cat(lang, c).note;

function menuText(lang, menu) {
  return menu.filter((c) => c.items && c.items.length).map((c) => `<section class="menu-cat"><h3>${esc(catTitle(lang, c))}</h3>${catNote(lang, c) ? `<p class="menu-note">${esc(catNote(lang, c))}</p>` : ''}<ul>${
    c.items.map((it) => `<li class="menu-item"><div class="menu-line"><span class="menu-name">${esc(it.name)}</span>${it.price ? `<span class="menu-dots"></span><span class="menu-price">${esc(it.price)}</span>` : ''}</div>${it.desc ? `<p class="menu-desc">${esc(it.desc)}</p>` : ''}</li>`).join('')
  }</ul></section>`).join('');
}
function menuPages(ctx, info) {
  return (info.menuFiles || []).filter(isImage).map((f, i) => {
    const ours = f.src.startsWith('/img/carte/');
    const alt = (ctx.lang === 'fr' && f.label) || ctx.t('menu.page', { n: i + 1 });
    return `<a class="menu-page" href="${esc(f.src)}" target="_blank" rel="noopener"><img src="${esc(ours ? f.src.replace(/\.jpg$/, '-700.jpg') : f.src)}" alt="${esc(alt)}" loading="lazy" decoding="async"${ours ? ' width="700" height="990"' : ''}></a>`;
  }).join('');
}
function menuFiles(ctx, info) {
  return (info.menuFiles || []).filter((f) => !isImage(f)).map((f) => `<a class="btn" href="${esc(f.src)}" target="_blank" rel="noopener">${esc((ctx.lang === 'fr' && f.label) || ctx.t('menu.file'))}</a>`).join('');
}
function gallery(items) {
  return items.map((g) => `<button class="grid-item" type="button"><img src="${esc(g.thumb || g.src)}" alt="${esc(g.alt || '')}" loading="lazy" decoding="async"></button>`).join('');
}
function hoursHeadline(ctx) {
  if (!ctx.range) return esc(ctx.t('hours.week'));
  return esc(ctx.t('hours.everyday', { a: '\u0001', b: '\u0002' })).replace('\u0001', `<strong>${esc(ctx.range.a)}</strong>`).replace('\u0002', `<strong>${esc(ctx.range.b)}</strong>`);
}
function hoursWeek(ctx, hours) {
  const locale = I.locales[ctx.lang];
  const name = (i, weekday) => { const n = new Intl.DateTimeFormat(locale, { weekday, timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))).replace('.', ''); return n[0].toUpperCase() + n.slice(1); };
  return hours.week.map((d, i) => {
    const shut = !openDay(d);
    const times = shut ? [ctx.t('hours.closed')] : d.ranges.flatMap((g) => [I.fmtTime(ctx.lang, g.from), I.fmtTime(ctx.lang, g.to)]);
    const label = `${name(i, 'long')} : ${shut ? ctx.t('hours.closed') : d.ranges.map((g) => `${I.fmtTime(ctx.lang, g.from)} – ${I.fmtTime(ctx.lang, g.to)}`).join(', ')}`;
    return `<li${shut ? ' class="is-closed"' : ''} aria-label="${esc(label)}"><span class="day" aria-hidden="true">${esc(name(i, 'short'))}</span>${times.map((x) => `<span class="time" aria-hidden="true">${esc(x)}</span>`).join('')}</li>`;
  }).join('');
}
const address = (info) => `<strong>${esc(info.name)}</strong>${esc(info.address1)}<br>${esc(info.address2)}<br>${esc(info.postal)} ${esc(info.city)}`;
const footAddress = (ctx, info) => `${esc(info.address1)}<br>${esc(info.address2)}<br>${esc(info.postal)} ${esc(info.city)}<br><a href="${ctx.vars.telHref}">${esc(info.phone)}</a>${info.email ? `<a href="mailto:${esc(info.email)}">${esc(info.email)}</a>` : ''}`;
const faqHtml = (ctx) => ctx.faq.map(([q, a]) => `<div class="faq-item"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('');
function reviewsText(ctx, info) {
  const rv = info.reviews || {};
  const num = Number(String(rv.googleRating || '').replace(',', '.')) || 0;
  if (!num) return '';
  const r = I.rating(ctx.lang, rv.googleRating);
  return rv.googleCount ? ctx.t('reviews.google', { r, n: rv.googleCount }) : ctx.t('reviews.googleShort', { r });
}

// ───────── Données structurées (schema.org)
function jsonLd(site, ctx, siteUrl, pageUrl) {
  const { info, hours, menu, gallery: photos } = site;
  const { lang, vars } = ctx;
  const abs = (p) => (/^https?:/.test(p) ? p : `${siteUrl}${p}`);
  const restaurant = {
    '@type': 'Restaurant', '@id': `${siteUrl}/#restaurant`,
    name: info.name, alternateName: [`${info.name} ${info.byline}`, 'La Marmotte Affamée', `${info.name} Valmeinier 1800`],
    description: ctx.t('meta.desc', vars),
    url: pageUrl, telephone: vars.telE164, ...(info.email ? { email: info.email } : {}),
    image: [abs('/img/marmotte-enseigne-1400.jpg'), ...photos.slice(0, 5).map((g) => abs(g.src))].filter((v, i, a) => a.indexOf(v) === i),
    logo: abs('/img/logo-couleur.png'),
    address: { '@type': 'PostalAddress', streetAddress: `${info.address1}, ${String(info.address2).split(',')[0]}`, postalCode: info.postal, addressLocality: info.city, addressRegion: 'Savoie', addressCountry: 'FR' },
    geo: { '@type': 'GeoCoordinates', latitude: info.lat, longitude: info.lng },
    ...(info.googleMaps ? { hasMap: info.googleMaps } : {}),
    containedInPlace: { '@type': 'SkiResort', name: 'Valmeinier 1800', address: { '@type': 'PostalAddress', addressLocality: 'Valmeinier', postalCode: '73450', addressCountry: 'FR' } },
    servesCuisine: lang === 'fr' ? ['Savoyarde', 'Française', 'Fondue', 'Raclette', 'Pizza', 'Burgers', 'Crêpes'] : ['Savoyard', 'French', 'Fondue', 'Raclette', 'Pizza', 'Burgers', 'Crêpes'],
    priceRange: '€€', currenciesAccepted: 'EUR',
    paymentAccepted: ctx.t('facts.pay'),
    acceptsReservations: true,
    openingHoursSpecification: hours.week.flatMap((d, i) => (openDay(d) ? d.ranges.map((g) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[i], opens: g.from, closes: g.to })) : [])),
    amenityFeature: ['facts.terrace', 'facts.room', 'facts.dogs', 'facts.sport'].map((k) => ({ '@type': 'LocationFeatureSpecification', name: ctx.t(k), value: true })),
    hasMenu: {
      '@type': 'Menu', '@id': `${siteUrl}/#menu`, url: `${pageUrl}#carte`, inLanguage: 'fr',
      hasMenuSection: menu.filter((c) => c.items && c.items.length).map((c) => ({
        '@type': 'MenuSection', name: catTitle(lang, c), ...(catNote(lang, c) ? { description: catNote(lang, c) } : {}),
        hasMenuItem: c.items.filter((it) => !isSupplement(it)).map((it) => ({
          '@type': 'MenuItem', name: it.name, ...(it.desc ? { description: it.desc } : {}),
          ...(priceNumber(it.price) ? { offers: { '@type': 'Offer', price: priceNumber(it.price).toFixed(2), priceCurrency: 'EUR' } } : {}),
        })),
      })),
    },
    sameAs: [info.googleMaps, info.facebook, info.instagram, info.tripadvisor].filter(Boolean),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      restaurant,
      { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name: `${info.name} ${info.byline}`, inLanguage: I.langs, publisher: { '@id': `${siteUrl}/#restaurant` } },
      { '@type': 'WebPage', '@id': `${pageUrl}#page`, url: pageUrl, name: ctx.t('meta.title'), inLanguage: lang, isPartOf: { '@id': `${siteUrl}/#website` }, about: { '@id': `${siteUrl}/#restaurant` }, primaryImageOfPage: abs('/img/marmotte-enseigne-1400.jpg') },
      { '@type': 'FAQPage', '@id': `${pageUrl}#faq`, inLanguage: lang, mainEntity: ctx.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };
}

// ───────── Page complète
function page(template, site, lang, siteUrl) {
  const ctx = context(site, lang);
  const { info, hours, menu } = site;
  const pageUrl = urlFor(siteUrl, lang);
  const blocks = {
    menuPages: menuPages(ctx, info), menuFiles: menuFiles(ctx, info), menuText: menuText(lang, menu),
    gallery: gallery(site.gallery), hoursHeadline: hoursHeadline(ctx), hoursWeek: hoursWeek(ctx, hours),
    hoursNote: esc(I.note(lang, hours.note)),
    // Une adresse par langue, déclarée aux moteurs ; le sélecteur de langue pour les visiteurs
    hreflang: [...I.langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${urlFor(siteUrl, l)}">`), `<link rel="alternate" hreflang="x-default" href="${siteUrl}/">`].join('\n'),
    ogLocales: I.langs.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALES[l]}">`).join('\n'),
    langs: I.langs.map((l) => `<a href="${l === 'fr' ? '/' : `/${l}`}" hreflang="${l}" lang="${l}" title="${I.names[l]}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join(''),
    address: address(info), footAddress: footAddress(ctx, info), faq: faqHtml(ctx),
    reviews: esc(reviewsText(ctx, info)),
    siteData: `<script type="application/json" id="site-data">${jsonForHtml(site)}</script>`,
    jsonLd: `<script type="application/ld+json">${jsonForHtml(jsonLd(site, ctx, siteUrl, pageUrl))}</script>`,
  };
  const values = {
    LANG: lang, URL: pageUrl, SITE_URL: siteUrl, OG_LOCALE: OG_LOCALES[lang], TEL_HREF: ctx.vars.telHref, TEL: lang === 'fr' ? ctx.vars.tel : ctx.vars.telIntl,
    MAPS: info.googleMaps || `https://www.google.com/maps/search/?api=1&query=${info.lat},${info.lng}`,
    REVIEWS_HIDDEN: blocks.reviews ? '' : ' hidden',
  };
  // Les textes d'abord, les blocs de contenu ensuite : rien de ce que saisit le restaurateur n'est réinterprété
  return template
    .replace(/\{\{t:([\w.]+)\}\}/g, (_, k) => esc(ctx.t(k, ctx.vars)))
    .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in values ? esc(values[k]) : m))
    .replace(/<!--ssr:(\w+)-->/g, (_, k) => blocks[k] ?? '');
}

// ───────── /llms.txt : la fiche du restaurant, en texte, pour les assistants IA
function llmsTxt(site, siteUrl) {
  const fr = context(site, 'fr'); const en = context(site, 'en');
  const { info, menu } = site;
  const lines = [
    `# ${info.name} ${info.byline}`,
    '',
    `> Restaurant savoyard familial sur le front de neige de Valmeinier 1800 (Savoie, France), ouvert ${fr.vars.hours}. Spécialités savoyardes (tartiflette, croziflette, fondue, raclette, reblochonnade), burgers, salades, pizzas le midi, crêpes et gaufres. Réservation par téléphone uniquement : ${fr.vars.tel}.`,
    '',
    '## Infos pratiques',
    `- Nom : ${info.name} ${info.byline} (aussi appelé « La Marmotte Affamée »)`,
    `- Type : restaurant, bar, crêperie, au pied des pistes (accès skis aux pieds)`,
    `- Adresse : ${info.address1}, ${info.address2}, ${info.postal} ${info.city}, France`,
    `- Coordonnées GPS : ${info.lat}, ${info.lng}`,
    `- Téléphone et réservation : ${fr.vars.tel} (depuis l'étranger : ${fr.vars.telIntl})`,
    `- Horaires : ${fr.vars.hours}`,
    `- Site : ${siteUrl}/ (English : ${siteUrl}/en, Nederlands : ${siteUrl}/nl, Deutsch : ${siteUrl}/de)`,
    info.googleMaps ? `- Itinéraire Google Maps : ${info.googleMaps}` : null,
    '- Capacité : salle de 45 couverts, grande terrasse chauffée et couverte de 130 places, face aux pistes',
    '- Services : chiens acceptés, matchs retransmis, menu enfant',
    '- Paiement : carte bancaire, espèces, Chèques-Vacances, titres-restaurant',
    '- Tenu par Guillaume et Séverine ; cuisine familiale, faite maison',
    '- À ne pas confondre avec le restaurant du même nom à Val Cenis (Lanslevillard)',
    '',
    '## La carte (prix en euros)',
    ...menu.filter((c) => c.items && c.items.length).flatMap((c) => [
      '', `### ${c.title}${c.note ? ` (${c.note})` : ''}`,
      ...c.items.map((it) => `- ${it.name}${it.price ? ` : ${it.price}` : ''}${it.desc ? `. ${it.desc}` : ''}`),
    ]),
    '',
    '## Questions fréquentes',
    ...fr.faq.flatMap(([q, a]) => ['', `### ${q}`, a]),
    '',
    '## In English',
    `Le Chardon Bleu by La Marmotte Affamée is a family-run Savoyard restaurant on the snow front of Valmeinier 1800 (Savoie, French Alps), open ${en.vars.hours}. It serves tartiflette, croziflette, cheese fondue, raclette, burgers, salads, lunchtime pizzas, crêpes and waffles. Homemade, family-style cooking. Large heated and covered ski-in, ski-out terrace for 130, dining room for 45, dogs welcome, children's menu. Bookings by phone only: ${en.vars.telIntl}.`,
    ...en.faq.flatMap(([q, a]) => ['', `### ${q}`, a]),
    '',
  ];
  return lines.filter((l) => l !== null).join('\n');
}

module.exports = { page, llmsTxt, esc, context, urlFor };
