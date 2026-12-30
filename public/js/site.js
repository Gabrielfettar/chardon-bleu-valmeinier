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

  // ───────── Textes : la langue est celle de la page (/ en français, /en en anglais)
  const I = window.CB_I18N;
  const lang = I.langs.includes(document.documentElement.lang) ? document.documentElement.lang : 'fr';
  const t = (key, vars) => I.t(lang, key, vars);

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
  const fmtTime = (s) => I.fmtTime(lang, s);
  const locale = () => I.locales[lang];
  const fmtDate = (date, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat(locale(), { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  const dayName = (i) => { const s = new Intl.DateTimeFormat(locale(), { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))); return s[0].toUpperCase() + s.slice(1); };

  let site = null;
  const telHref = () => { const d = site.info.phone.replace(/\D/g, ''); return `tel:${d.startsWith('0') ? `+33${d.slice(1)}` : `+${d}`}`; };
  const dayInfo = (date) => {
    const c = (site.hours.closures || []).find((x) => x.from <= date && date <= (x.to || x.from));
    if (c) return { closed: true, label: c.label };
    const d = site.hours.week[weekday(date)] || {};
    return { closed: !!d.closed || !(d.ranges || []).length, ranges: d.ranges || [] };
  };

  // ───────── Rendu
  function renderInfo() {
    const { info } = site;
    const a = info.announcement || {};
    const text = a.active ? I.owner(lang, a) : '';
    $('#announce').hidden = !text; $('#announce').textContent = text || '';
    $('#address').replaceChildren(el('strong', { text: info.name }), `${info.address1}`, el('br'), `${info.address2}`, el('br'), `${info.postal} ${info.city}`);
    $('#maps-link').href = info.googleMaps || `https://www.google.com/maps/search/?api=1&query=${info.lat},${info.lng}`;
    $('#foot-address').replaceChildren(...[`${info.address1}`, el('br'), `${info.address2}`, el('br'), `${info.postal} ${info.city}`, el('br'), el('a', { href: telHref(), text: info.phone }), info.email ? el('a', { href: `mailto:${info.email}`, text: info.email }) : null].filter(Boolean));
    const rv = info.reviews || {};
    const num = (v) => Number(String(v || '').replace(',', '.')) || 0;
    const rating = (v) => I.rating(lang, v);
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
    menuPages = files.filter(isImage).map((f, i) => ({ src: f.src, alt: (lang === 'fr' && f.label) || t('menu.page', { n: i + 1 }) }));
    $('#menu-files').replaceChildren(...files.filter((f) => !isImage(f)).map((f) => el('a', { class: 'btn', href: f.src, target: '_blank', rel: 'noopener', text: (lang === 'fr' && f.label) || t('menu.file') })));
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
      const { title, note } = I.cat(lang, c);
      return el('section', { class: 'menu-cat' },
        el('h3', { text: title }),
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
    $('#hours-note').textContent = I.note(lang, note);
    const upcoming = closures.filter((c) => (c.to || c.from) >= now.date).sort((a, b) => a.from.localeCompare(b.from));
    const d = (date) => fmtDate(date, { day: 'numeric', month: 'long', year: 'numeric' });
    $('#closures').replaceChildren(...upcoming.map((c) => el('li', { text: (c.to && c.to !== c.from ? t('closure.range', { a: d(c.from), b: d(c.to) }) : t('closure.one', { a: d(c.from) })) + (c.label ? ` (${c.label})` : '') })));
  }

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

  // ───────── Barre mobile, menu, carte, visionneuse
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

  // Un clic sur une langue est un choix : on le retient un an, il passe avant la langue du navigateur
  $$('.langs a').forEach((a) => a.addEventListener('click', () => { document.cookie = `cb_lang=${a.hreflang}; path=/; max-age=31536000; SameSite=Lax`; }));

  function renderAll() {
    renderInfo(); renderStatus(); renderMenu(); renderGallery(); renderHours(); syncVideoLabel(); onScroll();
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
