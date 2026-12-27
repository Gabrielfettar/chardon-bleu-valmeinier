/* Le Chardon Bleu — site public */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null) n.append(kid);
    return n;
  };

  // ───────── Textes FR / EN
  const T = {
    fr: {
      skip: 'Aller à la carte',
      'nav.house': 'La maison', 'nav.menu': 'La carte', 'nav.photos': 'Photos et vidéos', 'nav.hours': 'Horaires et accès', 'nav.toggle': 'Menu',
      'cta.book': 'Réserver une table', 'cta.menu': 'Voir la carte',
      'hero.title': 'Une faim de marmotte, au pied des pistes.',
      'hero.lead': 'Restaurant savoyard sur le front de neige de Valmeinier 1800. Tartiflette, fondues et raclette, pizzas le midi, crêpes et gaufres toute la journée.',
      'video.pause': 'Mettre la vidéo en pause', 'video.play': 'Lire la vidéo',
      'house.title': 'Une maison de famille, au pied des pistes.',
      'house.p1': "Guillaume et Séverine ont repris le Chardon Bleu, sur le front de neige de Valmeinier 1800, et lui ont donné un surnom : la Marmotte Affamée. C'est un restaurant familial, où toute l'équipe vous reçoit comme à la maison, dans la bonne humeur.",
      'house.p2': "Une bonne partie de la carte est faite maison, de la sauce reblochon du burger savoyard à la mousse au chocolat. On arrive skis aux pieds, on s'installe dans la salle tout en bois ou sur la grande terrasse face aux pistes, et on prend le temps.",
      'house.motto': 'Ici, pas de régime, juste du fromage qui file et du bonheur qui fond.',
      'menu.title': 'La carte', 'menu.lead': "Les recettes de Savoie d'abord, et de quoi contenter toute la tablée.",
      'menu.foot': 'La carte peut évoluer en cours de saison. Liste des allergènes consultable sur demande au bar.', 'menu.real': 'Touchez une page pour la lire en grand.', 'menu.text': 'Lire la carte en texte',
      'photos.title': 'En photos et en vidéos', 'video.visit': 'Visite du restaurant, de la cuisine au front de neige', 'video.terrace': 'La terrasse et ses parasols', 'menu.file': 'Ouvrir la carte en PDF',
      'hours.title': 'Horaires', 'hours.everyday': 'Ouvert tous les jours, de {a} à {b}', 'hours.week': 'Nos horaires cette semaine', 'hours.closed': 'Fermé',
      'reviews.google': '{r}/5 sur Google, plus de {n} avis', 'reviews.googleShort': '{r}/5 sur Google', 'reviews.trip': '{r}/5 sur Tripadvisor',
      'access.title': 'Nous trouver',
      'access.p': 'Au cœur de Valmeinier 1800, sur le front de neige : depuis les pistes, on arrive directement sur la terrasse. Parking à proximité.',
      'access.route': "Ouvrir l'itinéraire", 'access.map': 'Afficher la carte',
      'facts.terrace': 'Terrasse de 130 places', 'facts.room': 'Salle de 45 couverts', 'facts.dogs': 'Chiens bienvenus', 'facts.takeaway': 'Plats à emporter', 'facts.sport': 'Matchs retransmis', 'facts.pay': 'Carte bancaire, espèces, Chèques-Vacances, titres-restaurant',
      'book.title': 'Réserver pour le soir',
      'book.p1': "Le midi, pas besoin de réserver : venez comme vous êtes, la terrasse vous attend. Le soir, les tables partent vite, surtout pour la fondue et la raclette.",
      'book.p2': 'Vous êtes nombreux, ou vous préférez nous parler ?',
      'form.date': 'Date', 'form.guests': 'Nombre de personnes', 'form.time': "Heure d'arrivée", 'form.name': 'Nom', 'form.phone': 'Téléphone', 'form.email': 'E-mail',
      'form.optional': '(facultatif, pour recevoir la confirmation)', 'form.message': 'Un mot pour nous', 'form.messageHint': '(chaise bébé, allergie, anniversaire…)',
      'form.submit': 'Demander cette table', 'form.sending': 'Envoi en cours…', 'form.again': 'Faire une autre demande',
      'form.legal': 'Vos coordonnées servent uniquement à gérer votre réservation.', 'form.legalLink': 'Confidentialité',
      'foot.legal': 'Mentions légales', 'foot.privacy': 'Confidentialité', 'foot.admin': 'Espace restaurateur', 'dock.call': 'Appeler',
      person: 'personne', people: 'personnes',
      'status.openUntil': "Ouvert jusqu'à {t}", 'status.opensAt': 'Fermé pour le moment, ouvre à {t}', 'status.opensTomorrow': 'Fermé, ouvre demain à {t}', 'status.opensDay': 'Fermé, ouvre {d} à {t}', 'status.closed': 'Fermé en ce moment',
      'closure.one': 'Fermé le {a}', 'closure.range': 'Fermé du {a} au {b}',
      'slots.pick': 'Choisissez une date pour voir les heures disponibles.', 'slots.loading': 'Recherche des disponibilités…',
      'slots.closed': 'Le restaurant est fermé ce jour-là. Choisissez une autre date.', 'slots.full': 'Complet ce soir-là pour {n}. Essayez une autre date, ou appelez-nous : une table se libère parfois.',
      'slots.late': 'Il est trop tard pour réserver en ligne ce soir. Appelez-nous au {tel}, nous vous dirons s’il reste une table.',
      'slots.too_far': 'Les réservations ouvrent {n} jours à l’avance.', 'slots.past': 'Cette date est passée.', 'slots.disabled': 'La réservation en ligne est fermée pour le moment. Appelez-nous au {tel}.',
      'slots.offline': 'Impossible de charger les disponibilités. Appelez-nous au {tel}.',
      'err.date': 'Choisissez une date.', 'err.time': 'Choisissez une heure.', 'err.guests': 'Indiquez le nombre de personnes.', 'err.name': 'Indiquez votre nom.', 'err.phone': 'Indiquez un numéro de téléphone valide.', 'err.email': "Cette adresse e-mail n'est pas valide.",
      'err.full': "Ce créneau vient d'être pris. Choisissez une autre heure.", 'err.too_many': 'Trop de demandes envoyées. Réessayez dans quelques minutes ou appelez-nous.', 'err.server': "La demande n'a pas pu être envoyée. Réessayez ou appelez-nous au {tel}.",
      'done.pendingTitle': 'Demande envoyée', 'done.pendingText': "Nous avons bien noté votre demande pour {n}, {d} à {t}. Elle n'est pas encore confirmée : nous vous répondons très vite par téléphone ou par e-mail.",
      'done.okTitle': 'Votre table est réservée', 'done.okText': "C'est noté : {n}, {d} à {t}. Un empêchement ? Prévenez-nous au {tel}.",
      'lb.close': 'Fermer', 'lb.prev': 'Photo précédente', 'lb.next': 'Photo suivante', 'lang.switch': 'Switch to English',
    },
    en: {
      skip: 'Skip to the menu',
      'nav.house': 'The house', 'nav.menu': 'Menu', 'nav.photos': 'Photos and videos', 'nav.hours': 'Opening hours', 'nav.toggle': 'Menu',
      'cta.book': 'Book a table', 'cta.menu': 'See the menu',
      'hero.title': 'Hungry as a marmot, at the foot of the slopes.',
      'hero.lead': 'A Savoyard restaurant on the snow front of Valmeinier 1800. Tartiflette, fondue and raclette, pizzas at lunchtime, crêpes and waffles all day.',
      'video.pause': 'Pause the video', 'video.play': 'Play the video',
      'house.title': 'A family place at the foot of the slopes.',
      'house.p1': 'Guillaume and Séverine took over Le Chardon Bleu, on the snow front of Valmeinier 1800, and gave it a nickname: la Marmotte Affamée, the hungry marmot. It is a family-run restaurant where the whole team welcomes you like at home, in good spirits.',
      'house.p2': 'A good part of the menu is homemade, from the reblochon sauce of the Savoyard burger to the chocolate mousse. Ski up to the door, settle in the timber dining room or on the large terrace facing the slopes, and take your time.',
      'house.motto': 'No diets here, just stretchy cheese and melting happiness.',
      'menu.title': 'The menu', 'menu.lead': 'Savoie recipes first, and something for everyone at the table.',
      'menu.foot': 'The menu may change during the season. Allergen list available on request at the bar.', 'menu.real': 'Tap a page to read it full size.', 'menu.text': 'Read the menu as text',
      'photos.title': 'In photos and videos', 'video.visit': 'A walk through the restaurant, from the kitchen to the snow front', 'video.terrace': 'The terrace and its parasols', 'menu.file': 'Open the menu as a PDF',
      'hours.title': 'Opening hours', 'hours.everyday': 'Open every day, from {a} to {b}', 'hours.week': 'Our hours this week', 'hours.closed': 'Closed',
      'reviews.google': '{r}/5 on Google, over {n} reviews', 'reviews.googleShort': '{r}/5 on Google', 'reviews.trip': '{r}/5 on Tripadvisor',
      'access.title': 'Find us',
      'access.p': 'In the heart of Valmeinier 1800, on the snow front: from the slopes you ski straight to the terrace. Parking nearby.',
      'access.route': 'Get directions', 'access.map': 'Show the map',
      'facts.terrace': 'Terrace for 130', 'facts.room': 'Dining room for 45', 'facts.dogs': 'Dogs welcome', 'facts.takeaway': 'Takeaway', 'facts.sport': 'Live sport on screen', 'facts.pay': 'Cards, cash, French holiday and meal vouchers',
      'book.title': 'Book for the evening',
      'book.p1': 'No need to book at lunchtime: just turn up, the terrace is waiting. Evenings fill up fast, especially for fondue and raclette.',
      'book.p2': 'A large group, or would you rather talk to us?',
      'form.date': 'Date', 'form.guests': 'Number of guests', 'form.time': 'Arrival time', 'form.name': 'Name', 'form.phone': 'Phone', 'form.email': 'Email',
      'form.optional': '(optional, to receive the confirmation)', 'form.message': 'A note for us', 'form.messageHint': '(high chair, allergy, birthday…)',
      'form.submit': 'Request this table', 'form.sending': 'Sending…', 'form.again': 'Make another request',
      'form.legal': 'Your details are only used to manage your booking.', 'form.legalLink': 'Privacy',
      'foot.legal': 'Legal notice', 'foot.privacy': 'Privacy', 'foot.admin': 'Owner login', 'dock.call': 'Call',
      person: 'guest', people: 'guests',
      'status.openUntil': 'Open until {t}', 'status.opensAt': 'Closed right now, opens at {t}', 'status.opensTomorrow': 'Closed, opens tomorrow at {t}', 'status.opensDay': 'Closed, opens {d} at {t}', 'status.closed': 'Closed right now',
      'closure.one': 'Closed on {a}', 'closure.range': 'Closed from {a} to {b}',
      'slots.pick': 'Pick a date to see the available times.', 'slots.loading': 'Checking availability…',
      'slots.closed': 'The restaurant is closed that day. Please pick another date.', 'slots.full': 'Fully booked that evening for {n}. Try another date, or call us: a table sometimes frees up.',
      'slots.late': 'It is too late to book online for tonight. Call us on {tel} and we will tell you if a table is left.',
      'slots.too_far': 'Bookings open {n} days ahead.', 'slots.past': 'That date has passed.', 'slots.disabled': 'Online booking is closed for now. Call us on {tel}.',
      'slots.offline': 'Could not load availability. Call us on {tel}.',
      'err.date': 'Pick a date.', 'err.time': 'Pick a time.', 'err.guests': 'Tell us how many guests.', 'err.name': 'Enter your name.', 'err.phone': 'Enter a valid phone number.', 'err.email': 'This email address is not valid.',
      'err.full': 'That time has just been taken. Please pick another one.', 'err.too_many': 'Too many requests. Try again in a few minutes or call us.', 'err.server': 'Your request could not be sent. Try again or call us on {tel}.',
      'done.pendingTitle': 'Request sent', 'done.pendingText': 'We have noted your request for {n}, {d} at {t}. It is not confirmed yet: we will get back to you shortly by phone or email.',
      'done.okTitle': 'Your table is booked', 'done.okText': 'All set: {n}, {d} at {t}. Change of plans? Call us on {tel}.',
      'lb.close': 'Close', 'lb.prev': 'Previous photo', 'lb.next': 'Next photo', 'lang.switch': 'Passer en français',
    },
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } },
  };
  let lang = store.get('cb-lang') || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
  if (!T[lang]) lang = 'fr';
  const typo = (s) => (lang === 'fr' ? s.replace(/'/g, '’').replace(/ ([?!:;])/g, '\u00a0$1') : s.replace(/'/g, '’'));
  const t = (key, vars = {}) => typo(T[lang][key] ?? T.fr[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

  // ───────── Dates et heures
  const pad = (n) => String(n).padStart(2, '0');
  const toMin = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  const parisNow = () => {
    const [date, hm] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(' ');
    const [h, m] = hm.split(':').map(Number);
    return { date, minutes: (h % 24) * 60 + m };
  };
  const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const weekday = (date) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
  const fmtTime = (s) => {
    const h = Number(s.slice(0, 2)); const m = s.slice(3);
    if (lang === 'fr') return `${h}h${m === '00' ? '' : m}`;
    return `${h % 12 || 12}${m === '00' ? '' : `:${m}`}${h < 12 ? 'am' : 'pm'}`;
  };
  const locale = () => (lang === 'fr' ? 'fr-FR' : 'en-GB');
  const fmtDate = (date, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat(locale(), { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  const dayName = (i) => { const s = new Intl.DateTimeFormat(locale(), { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))); return s[0].toUpperCase() + s.slice(1); };
  const guestsLabel = (n) => `${n} ${t(n > 1 ? 'people' : 'person')}`;

  let site = null;
  const tel = () => site.info.phone;
  const telHref = () => { const d = tel().replace(/\D/g, ''); return `tel:${d.startsWith('0') ? `+33${d.slice(1)}` : `+${d}`}`; };
  const dayInfo = (date) => {
    const c = (site.hours.closures || []).find((x) => x.from <= date && date <= (x.to || x.from));
    if (c) return { closed: true, label: c.label };
    const d = site.hours.week[weekday(date)] || {};
    return { closed: !!d.closed || !(d.ranges || []).length, ranges: d.ranges || [] };
  };

  // ───────── Rendu
  function applyStatic() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    const btn = $('#lang');
    btn.textContent = lang === 'fr' ? 'EN' : 'FR';
    btn.setAttribute('aria-label', t('lang.switch'));
    $('#lb-close').setAttribute('aria-label', t('lb.close'));
    $('#lb-prev').setAttribute('aria-label', t('lb.prev'));
    $('#lb-next').setAttribute('aria-label', t('lb.next'));
    syncVideoLabel();
  }

  function renderInfo() {
    const { info } = site;
    for (const id of ['#top-tel', '#book-tel', '#dock-tel']) { const a = $(id); a.href = telHref(); if (id !== '#dock-tel') a.textContent = tel(); }
    const a = info.announcement || {};
    const text = a.active ? (lang === 'en' && a.en ? a.en : a.fr) : '';
    $('#announce').hidden = !text; $('#announce').textContent = text || '';
    $('#address').replaceChildren(el('strong', { text: info.name }), `${info.address1}`, el('br'), `${info.address2}`, el('br'), `${info.postal} ${info.city}`);
    $('#maps-link').href = info.googleMaps || `https://www.google.com/maps/search/?api=1&query=${info.lat},${info.lng}`;
    $('#foot-address').replaceChildren(...[`${info.address1}`, el('br'), `${info.address2}`, el('br'), `${info.postal} ${info.city}`, el('br'), el('a', { href: telHref(), text: tel() }), info.email ? el('a', { href: `mailto:${info.email}`, text: info.email }) : null].filter(Boolean));
    const rv = info.reviews || {};
    const num = (v) => Number(String(v || '').replace(',', '.')) || 0;
    const rating = (v) => (lang === 'fr' ? String(v).replace('.', ',') : String(v).replace(',', '.'));
    const box = $('#reviews');
    box.hidden = !num(rv.googleRating);
    if (num(rv.googleRating)) {
      box.href = info.googleMaps || '#';
      $('#reviews-stars').style.setProperty('--fill', `${Math.min(100, (num(rv.googleRating) / 5) * 100).toFixed(1)}%`);
      $('#reviews-text').textContent = rv.googleCount ? t('reviews.google', { r: rating(rv.googleRating), n: rv.googleCount }) : t('reviews.googleShort', { r: rating(rv.googleRating) });
    }
    const socials = [['Facebook', info.facebook], ['Instagram', info.instagram],
      [num(rv.tripRating) ? t('reviews.trip', { r: rating(rv.tripRating) }) : 'Tripadvisor', info.tripadvisor],
      [num(rv.googleRating) ? $('#reviews-text').textContent : 'Google Maps', info.googleMaps]].filter(([, u]) => u);
    $('#foot-social').replaceChildren(...socials.map(([name, url]) => el('a', { href: url, target: '_blank', rel: 'noopener', text: name })));
  }

  function renderStatus() {
    const now = parisNow();
    const box = $('#status');
    const set = (open, text) => { box.classList.toggle('is-open', open); box.classList.toggle('is-closed', !open); $('#status-text').textContent = text; };
    // Une plage qui finit après minuit appartient à la veille
    const y = dayInfo(addDays(now.date, -1));
    for (const g of y.closed ? [] : y.ranges) if (toMin(g.to) <= toMin(g.from) && now.minutes < toMin(g.to)) return set(true, t('status.openUntil', { t: fmtTime(g.to) }));
    const today = dayInfo(now.date);
    if (!today.closed) {
      for (const g of today.ranges) {
        const from = toMin(g.from); const to = toMin(g.to) <= from ? toMin(g.to) + 1440 : toMin(g.to);
        if (now.minutes >= from && now.minutes < to) return set(true, t('status.openUntil', { t: fmtTime(g.to) }));
      }
      const later = today.ranges.find((g) => toMin(g.from) > now.minutes);
      if (later) return set(false, t('status.opensAt', { t: fmtTime(later.from) }));
    }
    for (let i = 1; i <= 21; i++) {
      const date = addDays(now.date, i); const d = dayInfo(date);
      if (!d.closed) {
        const first = fmtTime(d.ranges[0].from);
        if (i === 1) return set(false, t('status.opensTomorrow', { t: first }));
        return set(false, t('status.opensDay', { t: first, d: i < 7 ? fmtDate(date, { weekday: 'long' }) : fmtDate(date, { day: 'numeric', month: 'long' }) }));
      }
    }
    set(false, t('status.closed'));
  }

  let menuPages = [];
  function renderMenu() {
    const files = site.info.menuFiles || [];
    const isImage = (f) => /\.(jpe?g|png|webp)$/i.test(f.src);
    menuPages = files.filter(isImage).map((f, i) => ({ src: f.src, alt: f.label || `La carte, page ${i + 1}` }));
    $('#menu-files').replaceChildren(...files.filter((f) => !isImage(f)).map((f) => el('a', { class: 'btn', href: f.src, target: '_blank', rel: 'noopener', text: lang === 'en' ? t('menu.file') : (f.label || t('menu.file')) })));
    // Les pages de la vraie carte, telles quelles
    $('#menu-real').hidden = !menuPages.length;
    $('#menu-pages').replaceChildren(...menuPages.map((p, i) => {
      const ours = p.src.startsWith('/img/carte/');
      return el('a', { class: 'menu-page', href: p.src, target: '_blank', rel: 'noopener',
        onclick: (e) => { if (window.matchMedia('(min-width: 700px)').matches) { e.preventDefault(); openLightbox(menuPages, i, 'page'); } } },
        el('img', { src: ours ? p.src.replace(/\.jpg$/, '-700.jpg') : p.src, alt: p.alt, loading: 'lazy', decoding: 'async', width: ours ? 700 : null, height: ours ? 990 : null }));
    }));
    const cats = site.menu.filter((c) => c.items && c.items.length);
    $('#menu-sheets').replaceChildren(...cats.map((c) => {
      const note = lang === 'en' && c.noteEn ? c.noteEn : c.note;
      return el('section', { class: 'menu-cat' },
        el('h3', { text: lang === 'en' && c.titleEn ? c.titleEn : c.title }),
        note ? el('p', { class: 'menu-note', text: note }) : null,
        el('ul', {}, c.items.map((it) => el('li', { class: 'menu-item' },
          el('div', { class: 'menu-line' }, el('span', { class: 'menu-name', text: it.name }), it.price ? el('span', { class: 'menu-dots' }) : null, it.price ? el('span', { class: 'menu-price', text: it.price }) : null),
          it.desc ? el('p', { class: 'menu-desc', text: it.desc }) : null))));
    }));
  }

  let lbIndex = 0;
  let lbSet = [];
  function renderGallery() {
    const films = [['/video/visite-restaurant.mp4', '/img/visite-poster.jpg', 'video.visit'], ['/video/ouverture-parasols.mp4', '/img/ouverture-parasols-poster.jpg', 'video.terrace']]
      .map(([src, poster, label]) => el('div', { class: 'grid-video' }, el('video', { src, poster, controls: true, playsinline: true, muted: true, preload: 'none', 'aria-label': t(label) })));
    $('#gallery').replaceChildren(...films, ...site.gallery.map((g, i) => el('button', { class: 'grid-item', type: 'button', onclick: () => openLightbox(site.gallery, i) },
      el('img', { src: g.thumb || g.src, alt: g.alt || '', loading: 'lazy', decoding: 'async' }))));
  }
  function openLightbox(set, i, mode) {
    lbSet = set; lbIndex = (i + set.length) % set.length;
    const g = set[lbIndex];
    $('#lb-img').src = g.src; $('#lb-img').alt = g.alt || ''; $('#lb-cap').textContent = g.alt || '';
    $('#lb-prev').hidden = set.length < 2; $('#lb-next').hidden = set.length < 2;
    const box = $('#lightbox'); box.dataset.mode = mode || ''; if (!box.open) box.showModal();
    box.querySelector('figure').scrollTop = 0;
  }

  function renderHours() {
    const { week, closures = [], note = {} } = site.hours;
    const now = parisNow();
    const open = (d) => !d.closed && (d.ranges || []).length;
    const key = (d) => (open(d) ? d.ranges.map((g) => `${g.from}-${g.to}`).join('+') : 'x');
    const same = week.every((d) => key(d) === key(week[0]));
    const head = $('#hours-headline');
    if (same && open(week[0]) && week[0].ranges.length === 1) {
      const [before, after] = t('hours.everyday', { a: '\u0001', b: '\u0002' }).split('\u0001');
      const [mid, end] = after.split('\u0002');
      head.replaceChildren(before, el('strong', { text: fmtTime(week[0].ranges[0].from) }), mid, el('strong', { text: fmtTime(week[0].ranges[0].to) }), end);
    } else head.replaceChildren(t('hours.week'));
    const short = (i) => { const n = new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))).replace('.', ''); return n[0].toUpperCase() + n.slice(1); };
    $('#hours-week').replaceChildren(...week.map((d, i) => {
      const today = i === weekday(now.date);
      const shut = !open(d) || dayInfo(addDays(now.date, (i - weekday(now.date) + 7) % 7)).closed;
      const times = shut ? [t('hours.closed')] : d.ranges.flatMap((g) => [fmtTime(g.from), fmtTime(g.to)]);
      return el('li', { class: `${today ? 'is-today' : ''}${shut ? ' is-closed' : ''}`, 'aria-current': today ? 'date' : null, 'aria-label': `${dayName(i)} : ${shut ? t('hours.closed') : d.ranges.map((g) => `${fmtTime(g.from)} – ${fmtTime(g.to)}`).join(', ')}` },
        el('span', { class: 'day', 'aria-hidden': 'true', text: short(i) }), times.map((x) => el('span', { class: 'time', 'aria-hidden': 'true', text: x })));
    }));
    $('#hours-note').textContent = (lang === 'en' && note.en ? note.en : note.fr) || '';
    const upcoming = closures.filter((c) => (c.to || c.from) >= now.date).sort((a, b) => a.from.localeCompare(b.from));
    const d = (date) => fmtDate(date, { day: 'numeric', month: 'long', year: 'numeric' });
    $('#closures').replaceChildren(...upcoming.map((c) => el('li', { text: (c.to && c.to !== c.from ? t('closure.range', { a: d(c.from), b: d(c.to) }) : t('closure.one', { a: d(c.from) })) + (c.label ? ` (${c.label})` : '') })));
  }

  // ───────── Réservation
  const form = $('#book-form');
  let avail = null;
  function setupForm() {
    const now = parisNow();
    const dateInput = $('#f-date');
    dateInput.min = now.date; dateInput.max = addDays(now.date, site.booking.maxDaysAhead);
    if (!dateInput.value) dateInput.value = now.date;
    const guests = $('#f-guests'); const current = guests.value || '2';
    guests.replaceChildren(...Array.from({ length: site.booking.maxParty }, (_, i) => el('option', { value: i + 1, text: guestsLabel(i + 1) })));
    guests.value = current;
  }
  async function loadSlots() {
    const date = $('#f-date').value; const n = Number($('#f-guests').value);
    const list = $('#slots'); const msg = $('#slots-msg');
    const picked = form.elements.time ? form.elements.time.value : '';
    if (!site.booking.enabled) { list.replaceChildren(); msg.textContent = t('slots.disabled', { tel: tel() }); $('#book-submit').disabled = true; return; }
    if (!date) { list.replaceChildren(); msg.textContent = t('slots.pick'); return; }
    msg.textContent = t('slots.loading');
    try {
      const r = await fetch(`/api/availability?date=${encodeURIComponent(date)}`);
      if (!r.ok) throw new Error(r.status);
      avail = await r.json();
    } catch { list.replaceChildren(); msg.textContent = t('slots.offline', { tel: tel() }); return; }
    if (!avail.open) {
      list.replaceChildren();
      msg.textContent = t(`slots.${avail.reason}`, { tel: tel(), n: site.booking.maxDaysAhead }) + (avail.label ? ` (${avail.label})` : '');
      return;
    }
    list.replaceChildren(...avail.slots.map((s) => el('label', { class: 'slot' },
      el('input', { type: 'radio', name: 'time', value: s.time, disabled: s.left < n, checked: s.time === picked && s.left >= n }), el('span', { text: fmtTime(s.time) }))));
    msg.textContent = avail.slots.every((s) => s.left < n) ? t(avail.reason === 'late' ? 'slots.late' : 'slots.full', { n: guestsLabel(n), tel: tel() }) : '';
  }
  function showErrors(errors) {
    $$('[data-err]', form).forEach((p) => { const k = p.dataset.err; p.textContent = errors[k] ? t(`err.${k}`) : ''; p.closest('.field').classList.toggle('has-error', !!errors[k]); });
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form)); data.lang = lang;
    const errors = {};
    if (!data.date) errors.date = 1;
    if (!data.time) errors.time = 1;
    if (!data.name || data.name.trim().length < 2) errors.name = 1;
    if ((data.phone || '').replace(/\D/g, '').length < 8) errors.phone = 1;
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = 1;
    showErrors(errors);
    const msg = $('#form-msg'); msg.textContent = '';
    if (Object.keys(errors).length) { const first = $('.has-error input, .has-error select', form); if (first) first.focus(); return; }
    const btn = $('#book-submit'); btn.disabled = true; btn.textContent = t('form.sending');
    try {
      const r = await fetch('/api/reservations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const out = await r.json().catch(() => ({}));
      if (r.status === 400 && out.errors) showErrors(out.errors);
      else if (r.status === 409) { msg.textContent = out.error === 'full' || out.error === 'bad_slot' ? t('err.full') : t(`slots.${out.error}`, { tel: tel(), n: site.booking.maxDaysAhead }); loadSlots(); }
      else if (r.status === 429) msg.textContent = t('err.too_many');
      else if (!r.ok) throw new Error(r.status);
      else {
        const vars = { n: guestsLabel(Number(data.guests)), d: fmtDate(data.date), t: fmtTime(data.time), tel: tel() };
        const ok = out.status === 'confirmed';
        $('#done-title').textContent = t(ok ? 'done.okTitle' : 'done.pendingTitle');
        $('#done-text').textContent = t(ok ? 'done.okText' : 'done.pendingText', vars);
        form.hidden = true; $('#book-done').hidden = false; $('#book-done').focus();
      }
    } catch { msg.textContent = t('err.server', { tel: tel() }); }
    btn.disabled = false; btn.textContent = t('form.submit');
  });
  const clearError = (e) => { const f = e.target.closest('.field'); if (!f) return; f.classList.remove('has-error'); const p = $('.err', f); if (p) p.textContent = ''; };
  form.addEventListener('input', clearError); form.addEventListener('change', clearError);
  $('#book-again').addEventListener('click', () => { form.reset(); $('#book-done').hidden = true; form.hidden = false; setupForm(); loadSlots(); });
  $('#f-date').addEventListener('change', loadSlots);
  $('#f-guests').addEventListener('change', loadSlots);

  // ───────── Vidéo d'accueil
  const video = $('#hero-video');
  const toggle = $('#video-toggle');
  function syncVideoLabel() { toggle.setAttribute('aria-pressed', String(video.paused)); $('span', toggle).textContent = t(video.paused ? 'video.play' : 'video.pause'); }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  toggle.addEventListener('click', () => { if (video.paused) video.play().catch(() => {}); else video.pause(); });
  video.addEventListener('play', syncVideoLabel); video.addEventListener('pause', syncVideoLabel);
  if (!calm && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { if (entry.isIntersecting) video.play().catch(() => {}); else video.pause(); }, { threshold: 0.25 }).observe(video);
  }

  // ───────── Fil de fromage, barre mobile, menu, carte, visionneuse
  const dock = $('#dock');
  function onScroll() {
    const book = $('#reserver').getBoundingClientRect();
    dock.classList.toggle('is-on', scrollY > innerHeight * 0.6 && book.top > innerHeight * 0.75);
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);

  const nav = $('#nav'); const burger = $('#burger');
  burger.addEventListener('click', () => { const open = nav.classList.toggle('is-open'); burger.setAttribute('aria-expanded', String(open)); });
  nav.addEventListener('click', (e) => { if (e.target.tagName === 'A') { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); } });

  $('#map-load').addEventListener('click', () => {
    const { lat, lng } = site.info; const dx = 0.012; const dy = 0.007;
    $('#map').classList.add('is-loaded');
    $('#map').replaceChildren(el('iframe', { title: 'OpenStreetMap', loading: 'lazy', src: `https://www.openstreetmap.org/export/embed.html?bbox=${lng - dx}%2C${lat - dy}%2C${lng + dx}%2C${lat + dy}&layer=mapnik&marker=${lat}%2C${lng}` }));
  });

  const box = $('#lightbox');
  $('#lb-close').addEventListener('click', () => box.close());
  $('#lb-prev').addEventListener('click', () => openLightbox(lbSet, lbIndex - 1, box.dataset.mode));
  $('#lb-next').addEventListener('click', () => openLightbox(lbSet, lbIndex + 1, box.dataset.mode));
  box.addEventListener('click', (e) => { if (e.target === box || e.target.tagName === 'FIGURE') box.close(); });
  box.addEventListener('keydown', (e) => { if (lbSet.length < 2) return; if (e.key === 'ArrowLeft') openLightbox(lbSet, lbIndex - 1, box.dataset.mode); if (e.key === 'ArrowRight') openLightbox(lbSet, lbIndex + 1, box.dataset.mode); });

  $('#lang').addEventListener('click', () => { lang = lang === 'fr' ? 'en' : 'fr'; store.set('cb-lang', lang); renderAll(); });

  function renderAll() {
    applyStatic(); renderInfo(); renderStatus(); renderMenu(); renderGallery(); renderHours(); setupForm(); loadSlots(); onScroll();
  }
  async function start() {
    const inline = $('#site-data');
    if (inline) site = JSON.parse(inline.textContent);
    else site = await (await fetch('/api/site')).json();
    renderAll();
    setInterval(renderStatus, 60e3);
  }
  start();
})();
