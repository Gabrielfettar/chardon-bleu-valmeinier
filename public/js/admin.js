/* Le Chardon Bleu — espace restaurateur */
(() => {
  'use strict';
  const app = document.getElementById('app');
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'value') n.value = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid);
    return n;
  };
  const toast = (text, bad = false) => {
    const t = document.getElementById('toast');
    t.textContent = text; t.className = `toast is-on${bad ? ' is-bad' : ''}`;
    clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.className = 'toast'; }, 3200);
  };
  async function api(path, { method = 'GET', body, raw } = {}) {
    const opts = { method, headers: { 'X-Requested-With': 'chardon-admin' } };
    if (raw) opts.body = raw;
    else if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    const r = await fetch(`/api/admin${path}`, opts);
    const out = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== '/login') { state = null; renderLogin(); throw new Error('Session expirée. Reconnectez-vous.'); }
    if (!r.ok) throw new Error(out.message || (out.errors && Object.values(out.errors)[0]) || 'Une erreur est survenue. Réessayez.');
    return out;
  }
  const guard = (fn) => async (...args) => { try { await fn(...args); } catch (e) { toast(e.message, true); } };

  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const frDate = (date, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('fr-FR', { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
  const hm = (t) => t.replace(':', 'h');
  const STATUS = { pending: 'En attente', confirmed: 'Confirmée', declined: 'Refusée', cancelled: 'Annulée' };

  let state = null; // contenu du site
  let tab = 'reservations';
  let resv = { rows: [], pending: 0 };
  let range = 'week';
  let onlyPending = false;
  let adding = false;
  let poll = null;

  // ───────── Connexion
  function renderLogin(msg = '') {
    clearInterval(poll);
    document.title = 'Espace restaurateur | Le Chardon Bleu';
    const pw = el('input', { type: 'password', id: 'pw', autocomplete: 'current-password', required: true });
    app.replaceChildren(el('main', { class: 'login' },
      el('h1', { text: 'Le Chardon Bleu' }),
      el('p', { class: 'muted', text: 'Espace restaurateur' }),
      el('form', { onsubmit: guard(async (e) => { e.preventDefault(); await api('/login', { method: 'POST', body: { password: pw.value } }); await boot(); }) },
        el('label', { for: 'pw', text: 'Mot de passe' }), pw,
        msg ? el('p', { class: 'bad', text: msg }) : null,
        el('button', { class: 'btn btn-main', type: 'submit', text: 'Se connecter' })),
      el('p', {}, el('a', { href: '/', text: 'Revenir au site' }))));
    pw.focus();
  }

  // ───────── Ossature
  const TABS = [['reservations', 'Réservations'], ['hours', 'Horaires'], ['menu', 'Carte'], ['photos', 'Photos'], ['info', 'Infos'], ['settings', 'Réglages']];
  function render() {
    document.title = `${resv.pending ? `(${resv.pending}) ` : ''}Espace restaurateur | Le Chardon Bleu`;
    const view = { reservations: viewReservations, hours: viewHours, menu: viewMenu, photos: viewPhotos, info: viewInfo, settings: viewSettings }[tab]();
    app.replaceChildren(
      el('header', { class: 'bar' },
        el('div', { class: 'bar-top' },
          el('strong', { class: 'brand', text: 'Le Chardon Bleu' }),
          el('span', { class: 'bar-links' },
            el('a', { href: '/', target: '_blank', rel: 'noopener', text: 'Voir le site' }),
            el('button', { class: 'link', type: 'button', text: 'Se déconnecter', onclick: guard(async () => { await api('/logout', { method: 'POST' }); renderLogin(); }) }))),
        el('nav', { class: 'tabs', 'aria-label': 'Rubriques' }, TABS.map(([id, label]) => el('button', {
          class: 'tab', type: 'button', 'aria-current': id === tab ? 'page' : null,
          onclick: () => { tab = id; adding = false; render(); if (id === 'reservations') loadReservations(); },
        }, label, id === 'reservations' && resv.pending ? el('span', { class: 'count', text: String(resv.pending) }) : null)))),
      el('main', { class: 'wrap' }, view));
  }
  const section = (title, help, ...kids) => el('section', { class: 'card' }, el('h2', { text: title }), help ? el('p', { class: 'muted', text: help }) : null, ...kids);
  const field = (label, input, hint) => el('label', { class: 'f' }, el('span', { class: 'f-label', text: label }), input, hint ? el('span', { class: 'f-hint', text: hint }) : null);
  const input = (obj, key, attrs = {}) => el('input', { type: 'text', value: obj[key] ?? '', ...attrs, oninput: (e) => { obj[key] = attrs.type === 'number' ? Number(e.target.value) : e.target.value; } });
  const area = (obj, key, attrs = {}) => { const a = el('textarea', { rows: 2, ...attrs, oninput: (e) => { obj[key] = e.target.value; } }); a.value = obj[key] ?? ''; return a; };
  const check = (obj, key, label, onchange) => el('label', { class: 'check' }, (() => { const c = el('input', { type: 'checkbox', onchange: (e) => { obj[key] = e.target.checked; if (onchange) onchange(); } }); c.checked = !!obj[key]; return c; })(), el('span', { text: label }));
  const saveBtn = (label, key, done) => el('button', { class: 'btn btn-main', type: 'button', text: label, onclick: guard(async () => { const out = await api(`/settings/${key}`, { method: 'PUT', body: state[key] }); state[key] = out.value; toast(done); render(); }) });
  const move = (list, i, d) => { const j = i + d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; render(); };

  // ───────── Réservations
  async function loadReservations() {
    const today = state.today.date;
    const [from, to] = { today: [today, today], week: [today, addDays(today, 7)], all: [today, addDays(today, 400)], past: [addDays(today, -60), addDays(today, -1)] }[range];
    try { resv = await api(`/reservations?from=${from}&to=${to}`); } catch (e) { toast(e.message, true); return; }
    if (tab === 'reservations' && !document.querySelector('.card-edit input:focus, .card-edit textarea:focus, .res-note:focus')) render();
  }
  const patch = (id, body, done) => guard(async () => { await api(`/reservations/${id}`, { method: 'PATCH', body }); toast(done); await loadReservations(); });
  function reservationCard(r) {
    const note = el('input', { class: 'res-note', type: 'text', value: r.admin_note || '', placeholder: 'Note interne (table, allergie…)', 'aria-label': 'Note interne', onchange: (e) => patch(r.id, { admin_note: e.target.value }, 'Note enregistrée')() });
    const actions = [];
    if (r.status === 'pending') actions.push(el('button', { class: 'btn btn-ok', type: 'button', text: 'Confirmer', onclick: patch(r.id, { status: 'confirmed' }, r.email && state.mail ? 'Réservation confirmée, le client est prévenu par e-mail' : 'Réservation confirmée') }),
      el('button', { class: 'btn btn-quiet', type: 'button', text: 'Refuser', onclick: patch(r.id, { status: 'declined' }, 'Réservation refusée') }));
    if (r.status === 'confirmed') actions.push(el('button', { class: 'btn btn-quiet', type: 'button', text: 'Annuler', onclick: patch(r.id, { status: 'cancelled' }, 'Réservation annulée') }));
    if (r.status === 'declined' || r.status === 'cancelled') actions.push(el('button', { class: 'btn btn-quiet', type: 'button', text: 'Rétablir', onclick: patch(r.id, { status: 'confirmed', notify: false }, 'Réservation rétablie') }),
      el('button', { class: 'btn btn-danger', type: 'button', text: 'Supprimer', onclick: guard(async () => { if (!confirm(`Supprimer définitivement la réservation de ${r.name} ?`)) return; await api(`/reservations/${r.id}`, { method: 'DELETE' }); toast('Réservation supprimée'); await loadReservations(); }) }));
    return el('article', { class: `res is-${r.status}` },
      el('div', { class: 'res-time', text: hm(r.time) }),
      el('div', { class: 'res-main' },
        el('p', { class: 'res-name' }, el('strong', { text: `${r.name}, ${r.guests} pers.` }), el('span', { class: `badge is-${r.status}`, text: STATUS[r.status] }), r.source === 'admin' ? el('span', { class: 'badge', text: 'Saisie par vous' }) : null),
        el('p', { class: 'res-contact' }, r.phone ? el('a', { href: `tel:${r.phone.replace(/[^\d+]/g, '')}`, text: r.phone }) : null, r.email ? el('a', { href: `mailto:${r.email}`, text: r.email }) : null),
        r.message ? el('p', { class: 'res-msg', text: `« ${r.message} »` }) : null,
        note),
      el('div', { class: 'res-actions' }, actions));
  }
  function addForm() {
    const d = { date: state.today.date, time: state.booking.slots[0] || '19:30', guests: 2, name: '', phone: '', admin_note: '' };
    return el('form', { class: 'card card-edit', onsubmit: guard(async (e) => { e.preventDefault(); await api('/reservations', { method: 'POST', body: d }); adding = false; toast('Réservation ajoutée'); await loadReservations(); }) },
      el('h2', { text: 'Ajouter une réservation' }),
      el('p', { class: 'muted', text: 'Pour une réservation prise au téléphone ou au comptoir. Elle est confirmée directement.' }),
      el('div', { class: 'cols' },
        field('Date', input(d, 'date', { type: 'date', required: true })),
        field('Heure', input(d, 'time', { type: 'time', required: true })),
        field('Personnes', input(d, 'guests', { type: 'number', min: 1, max: 200, required: true })),
        field('Nom', input(d, 'name', { required: true })),
        field('Téléphone', input(d, 'phone', { type: 'tel' })),
        field('Note', input(d, 'admin_note'))),
      el('div', { class: 'row' }, el('button', { class: 'btn btn-main', type: 'submit', text: 'Ajouter la réservation' }), el('button', { class: 'btn btn-quiet', type: 'button', text: 'Fermer', onclick: () => { adding = false; render(); } })));
  }
  function viewReservations() {
    const rows = resv.rows.filter((r) => !onlyPending || r.status === 'pending');
    const byDate = new Map();
    for (const r of rows) { if (!byDate.has(r.date)) byDate.set(r.date, []); byDate.get(r.date).push(r); }
    const dates = [...byDate.keys()]; if (range === 'past') dates.reverse();
    const chip = (id, label) => el('button', { class: 'chip', type: 'button', 'aria-pressed': String(range === id), text: label, onclick: () => { range = id; loadReservations(); } });
    const empty = { today: "Aucune réservation pour aujourd'hui.", week: 'Aucune réservation sur les 7 prochains jours.', all: 'Aucune réservation à venir.', past: 'Aucune réservation sur les 60 derniers jours.' }[range];
    return el('div', {},
      resv.pending ? el('p', { class: 'notice' }, el('strong', { text: resv.pending > 1 ? `${resv.pending} demandes attendent votre réponse.` : 'Une demande attend votre réponse.' }), state.mail ? ' Le client qui a laissé son e-mail est prévenu dès que vous confirmez.' : ' Pensez à prévenir le client par téléphone une fois la table confirmée.') : null,
      el('div', { class: 'toolbar' },
        el('div', { class: 'chips' }, chip('today', "Aujourd'hui"), chip('week', '7 jours'), chip('all', 'Tout à venir'), chip('past', 'Passées'),
          el('button', { class: 'chip', type: 'button', 'aria-pressed': String(onlyPending), text: 'En attente seulement', onclick: () => { onlyPending = !onlyPending; render(); } })),
        el('div', { class: 'row' },
          el('button', { class: 'btn btn-main', type: 'button', text: 'Ajouter une réservation', onclick: () => { adding = true; render(); } }),
          el('a', { class: 'btn btn-quiet', href: '/api/admin/reservations.csv', text: 'Exporter (CSV)' }))),
      adding ? addForm() : null,
      dates.length ? dates.map((date) => {
        const list = byDate.get(date);
        const covers = (s) => list.filter((r) => r.status === s).reduce((n, r) => n + r.guests, 0);
        const parts = [`${covers('confirmed')} couverts confirmés`]; if (covers('pending')) parts.push(`${covers('pending')} en attente`);
        return el('section', { class: 'day' }, el('h2', {}, frDate(date).replace(/^./, (c) => c.toUpperCase()), date === state.today.date ? el('span', { class: 'badge is-today', text: "aujourd'hui" }) : null, el('span', { class: 'day-sum', text: parts.join(', ') })), list.map(reservationCard));
      }) : el('p', { class: 'empty', text: onlyPending ? 'Aucune demande en attente sur cette période.' : empty }));
  }

  // ───────── Horaires
  function viewHours() {
    const h = state.hours;
    h.closures = h.closures || []; h.note = h.note || { fr: '', en: '' };
    return el('div', {},
      section('Horaires de la semaine', "Affichés sur le site, avec l'indication « Ouvert » ou « Fermé » en temps réel.",
        el('div', { class: 'week' }, h.week.map((d, i) => {
          d.ranges = d.ranges && d.ranges.length ? d.ranges : [{ from: '09:30', to: '22:30' }];
          return el('div', { class: `week-row${d.closed ? ' is-closed' : ''}` },
            el('strong', { class: 'week-day', text: DAYS[i] }),
            check(d, 'closed', 'Fermé', render),
            d.closed ? null : el('div', { class: 'ranges' }, d.ranges.map((g, k) => el('span', { class: 'range' },
              input(g, 'from', { type: 'time', 'aria-label': `${DAYS[i]}, ouverture` }), 'à', input(g, 'to', { type: 'time', 'aria-label': `${DAYS[i]}, fermeture` }),
              d.ranges.length > 1 ? el('button', { class: 'link', type: 'button', text: 'Retirer', onclick: () => { d.ranges.splice(k, 1); render(); } }) : null)),
            d.ranges.length < 2 ? el('button', { class: 'link', type: 'button', text: 'Ajouter une coupure', onclick: () => { d.ranges = [{ from: d.ranges[0].from, to: '14:30' }, { from: '18:30', to: d.ranges[0].to }]; render(); } }) : null));
        })),
        el('div', { class: 'row' }, el('button', { class: 'btn btn-quiet', type: 'button', text: 'Copier le lundi sur toute la semaine', onclick: () => { h.week = h.week.map(() => JSON.parse(JSON.stringify(h.week[0]))); render(); } }))),
      section('Fermetures', "Jours fériés, congés, intersaison. Ces jours-là, le site affiche « Fermé » et la réservation est bloquée.",
        h.closures.length ? h.closures.map((c, i) => el('div', { class: 'cols closure' },
          field('Du', input(c, 'from', { type: 'date' })), field('Au (inclus)', input(c, 'to', { type: 'date' })), field('Motif affiché (facultatif)', input(c, 'label', { placeholder: 'Fermeture intersaison' })),
          el('button', { class: 'link', type: 'button', text: 'Retirer', onclick: () => { h.closures.splice(i, 1); render(); } }))) : el('p', { class: 'empty', text: 'Aucune fermeture prévue.' }),
        el('div', { class: 'row' }, el('button', { class: 'btn btn-quiet', type: 'button', text: 'Ajouter une fermeture', onclick: () => { h.closures.push({ from: state.today.date, to: state.today.date, label: '' }); render(); } }))),
      section('Précision sous les horaires', null, field('En français', area(h.note, 'fr')), field('En anglais', area(h.note, 'en'))),
      el('div', { class: 'sticky' }, saveBtn('Enregistrer les horaires', 'hours', 'Horaires enregistrés')));
  }

  // ───────── Carte
  let openCat = 0;
  function viewMenu() {
    const menu = state.menu;
    const info = state.info; info.menuFiles = info.menuFiles || [];
    const saveFiles = guard(async (done) => { const out = await api('/settings/info', { method: 'PUT', body: state.info }); state.info = out.value; toast(done); render(); });
    const pickMenu = el('input', { type: 'file', accept: 'application/pdf,image/jpeg,image/png,image/webp', multiple: true, class: 'hide', onchange: guard(async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      toast('Envoi en cours…');
      for (const file of files) {
        const fd = new FormData();
        if (file.type === 'application/pdf') fd.append('photo', file, 'carte.pdf'); else fd.append('photo', await shrink(file, 2400), 'carte.jpg');
        const out = await api('/upload', { method: 'POST', raw: fd });
        info.menuFiles.push({ src: out.src, label: info.menuFiles.length ? `Voir la carte (${info.menuFiles.length + 1})` : 'Voir la vraie carte' });
      }
      await saveFiles('Carte envoyée');
    }) });
    return el('div', {},
      section('La vraie carte, en PDF ou en photos', 'Le fichier de la carte du restaurant. Sur le site, un bouton permet de l’ouvrir, au-dessus de la carte détaillée.',
        info.menuFiles.length ? info.menuFiles.map((f, k) => el('div', { class: 'row closure' },
          el('a', { href: f.src, target: '_blank', rel: 'noopener', text: 'Ouvrir le fichier' }),
          el('input', { type: 'text', value: f.label || '', 'aria-label': 'Texte du bouton', placeholder: 'Texte du bouton', onchange: (e) => { f.label = e.target.value; saveFiles('Texte du bouton enregistré'); } }),
          el('button', { class: 'link bad', type: 'button', text: 'Retirer', onclick: () => { if (confirm('Retirer ce fichier du site ?')) { info.menuFiles.splice(k, 1); saveFiles('Fichier retiré'); } } }))) : el('p', { class: 'empty', text: 'Aucun fichier pour le moment.' }),
        el('div', { class: 'row' }, pickMenu, el('button', { class: 'btn btn-main', type: 'button', text: 'Envoyer la carte (PDF ou photos)', onclick: () => pickMenu.click() }))),
      el('p', { class: 'muted', text: 'Laissez le prix vide pour ne pas l’afficher. Une rubrique sans plat n’apparaît pas sur le site.' }),
      menu.map((c, i) => el('section', { class: 'card cat' },
        el('div', { class: 'cat-head' },
          el('button', { class: 'cat-title', type: 'button', 'aria-expanded': String(openCat === i), onclick: () => { openCat = openCat === i ? -1 : i; render(); } }, el('strong', { text: c.title || 'Rubrique sans nom' }), el('span', { class: 'muted', text: ` ${c.items.length} plat${c.items.length > 1 ? 's' : ''}` })),
          el('span', { class: 'row' },
            el('button', { class: 'link', type: 'button', text: 'Monter', disabled: i === 0, onclick: () => { move(menu, i, -1); } }),
            el('button', { class: 'link', type: 'button', text: 'Descendre', disabled: i === menu.length - 1, onclick: () => { move(menu, i, 1); } }))),
        openCat === i ? el('div', { class: 'cat-body' },
          el('div', { class: 'cols' }, field('Nom de la rubrique', input(c, 'title')), field('Nom en anglais', input(c, 'titleEn')), field('Précision', input(c, 'note', { placeholder: 'Uniquement le midi' })), field('Précision en anglais', input(c, 'noteEn'))),
          el('div', { class: 'items' }, c.items.map((it, k) => el('div', { class: 'item' },
            input(it, 'name', { placeholder: 'Nom du plat', 'aria-label': 'Nom du plat' }),
            input(it, 'price', { placeholder: 'Prix', 'aria-label': 'Prix', class: 'price' }),
            input(it, 'desc', { placeholder: 'Description (facultatif)', 'aria-label': 'Description', class: 'desc' }),
            el('span', { class: 'row item-tools' },
              el('button', { class: 'link', type: 'button', text: '↑', 'aria-label': 'Monter le plat', disabled: k === 0, onclick: () => move(c.items, k, -1) }),
              el('button', { class: 'link', type: 'button', text: '↓', 'aria-label': 'Descendre le plat', disabled: k === c.items.length - 1, onclick: () => move(c.items, k, 1) }),
              el('button', { class: 'link', type: 'button', text: 'Retirer', onclick: () => { c.items.splice(k, 1); render(); } }))))),
          el('div', { class: 'row' },
            el('button', { class: 'btn btn-quiet', type: 'button', text: 'Ajouter un plat', onclick: () => { c.items.push({ name: '', desc: '', price: '' }); render(); } }),
            el('button', { class: 'btn btn-danger', type: 'button', text: 'Supprimer la rubrique', onclick: () => { if (confirm(`Supprimer la rubrique « ${c.title} » et ses ${c.items.length} plats ?`)) { menu.splice(i, 1); openCat = -1; render(); } } }))) : null)),
      el('div', { class: 'row' }, el('button', { class: 'btn btn-quiet', type: 'button', text: 'Ajouter une rubrique', onclick: () => { menu.push({ title: '', titleEn: '', note: '', noteEn: '', items: [] }); openCat = menu.length - 1; render(); } })),
      el('div', { class: 'sticky' }, el('button', { class: 'btn btn-main', type: 'button', text: 'Enregistrer la carte', onclick: guard(async () => {
        for (const c of state.menu) c.items = c.items.filter((it) => it.name.trim());
        const out = await api('/settings/menu', { method: 'PUT', body: state.menu }); state.menu = out.value; toast('Carte enregistrée'); render();
      }) })));
  }

  // ───────── Photos
  const saveGallery = guard(async (done) => { const out = await api('/settings/gallery', { method: 'PUT', body: state.gallery }); state.gallery = out.value; toast(done); render(); });
  const shrink = (file, max = 1600) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Image illisible.'))), 'image/jpeg', 0.84);
    };
    img.onerror = () => reject(new Error(`« ${file.name} » n'est pas une image lisible (JPEG, PNG ou WebP).`));
    img.src = URL.createObjectURL(file);
  });
  function viewPhotos() {
    const g = state.gallery;
    const pick = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true, class: 'hide', onchange: guard(async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      toast(`Envoi de ${files.length} photo${files.length > 1 ? 's' : ''}…`);
      for (const file of files) {
        const fd = new FormData(); fd.append('photo', await shrink(file), 'photo.jpg');
        const out = await api('/upload', { method: 'POST', raw: fd });
        g.push({ src: out.src, thumb: out.src, alt: '' });
      }
      await saveGallery(files.length > 1 ? 'Photos ajoutées' : 'Photo ajoutée');
    }) });
    return el('div', {},
      section('Photos du site', "Elles s'affichent dans la rubrique Photos, dans cet ordre. Les photos sont réduites automatiquement avant l'envoi.",
        el('div', { class: 'row' }, pick, el('button', { class: 'btn btn-main', type: 'button', text: 'Ajouter des photos', onclick: () => pick.click() })),
        g.length ? el('div', { class: 'shots' }, g.map((p, i) => el('figure', { class: 'shot' },
          el('img', { src: p.thumb || p.src, alt: '', loading: 'lazy' }),
          el('input', { type: 'text', value: p.alt || '', placeholder: 'Description de la photo', 'aria-label': 'Description de la photo', onchange: (e) => { p.alt = e.target.value; saveGallery('Description enregistrée'); } }),
          el('div', { class: 'row' },
            el('button', { class: 'link', type: 'button', text: 'Avancer', disabled: i === 0, onclick: () => { [g[i - 1], g[i]] = [g[i], g[i - 1]]; saveGallery('Ordre enregistré'); } }),
            el('button', { class: 'link', type: 'button', text: 'Reculer', disabled: i === g.length - 1, onclick: () => { [g[i + 1], g[i]] = [g[i], g[i + 1]]; saveGallery('Ordre enregistré'); } }),
            el('button', { class: 'link bad', type: 'button', text: 'Retirer', onclick: () => { if (confirm('Retirer cette photo du site ?')) { g.splice(i, 1); saveGallery('Photo retirée'); } } }))))) : el('p', { class: 'empty', text: 'Aucune photo. Ajoutez-en pour remplir la rubrique Photos du site.' })));
  }

  // ───────── Infos
  function viewInfo() {
    const i = state.info; i.announcement = i.announcement || {}; i.legal = i.legal || {}; i.reviews = i.reviews || {};
    return el('div', {},
      section("Bandeau d'annonce", "Un message en haut du site : ouverture de saison, soirée spéciale, fermeture exceptionnelle…",
        check(i.announcement, 'active', 'Afficher le bandeau'), field('Message', input(i.announcement, 'fr', { placeholder: 'Ouverture de la saison le 19 décembre' })), field('Message en anglais (facultatif)', input(i.announcement, 'en'))),
      section('Coordonnées', null, el('div', { class: 'cols' },
        field('Téléphone', input(i, 'phone', { type: 'tel' })), field('E-mail affiché sur le site (facultatif)', input(i, 'email', { type: 'email' })),
        field('Adresse', input(i, 'address1')), field("Complément d'adresse", input(i, 'address2')), field('Code postal', input(i, 'postal')), field('Ville', input(i, 'city')))),
      section('Liens', 'Laissez vide pour ne pas afficher un lien.', el('div', { class: 'cols' },
        field('Facebook', input(i, 'facebook', { type: 'url' })), field('Instagram', input(i, 'instagram', { type: 'url' })), field('Tripadvisor', input(i, 'tripadvisor', { type: 'url' })), field('Google Maps', input(i, 'googleMaps', { type: 'url' })))),
      section('Avis affichés sur le site', 'La note apparaît sous le slogan et en bas de page, avec un lien vers la fiche. Laissez la note vide pour ne rien afficher.', el('div', { class: 'cols' },
        field('Note Google sur 5', input(i.reviews, 'googleRating', { placeholder: '4,2' })), field("Nombre d'avis Google, arrondi", input(i.reviews, 'googleCount', { placeholder: '500' }), 'Affiché sous la forme « plus de 500 avis ».'),
        field('Note Tripadvisor sur 5', input(i.reviews, 'tripRating', { placeholder: '4,0' }), 'Affichée seulement si le lien Tripadvisor est rempli.'))),
      section('Mentions légales', 'Ces informations alimentent la page Mentions légales.', el('div', { class: 'cols' },
        field('Société', input(i.legal, 'company')), field('Forme', input(i.legal, 'form')), field('Capital social', input(i.legal, 'capital')), field('Siège social', input(i.legal, 'siege')),
        field('RCS', input(i.legal, 'rcs')), field("SIRET de l'établissement", input(i.legal, 'siret')), field('TVA intracommunautaire', input(i.legal, 'tva')),
        field('Directeur de la publication', input(i.legal, 'director', { placeholder: 'Prénom Nom, fonction' }), 'Obligatoire : le représentant légal.'),
        field('Hébergeur', input(i.legal, 'host', { placeholder: 'Nom, adresse, téléphone' }), "Obligatoire : la société qui héberge le site."))),
      el('div', { class: 'sticky' }, saveBtn('Enregistrer les infos', 'info', 'Infos enregistrées')));
  }

  // ───────── Réglages
  function viewSettings() {
    const b = state.booking;
    const slots = el('input', { type: 'text', value: b.slots.join(', '), oninput: (e) => { b.slots = e.target.value.split(/[\s,;]+/).map((s) => s.trim().replace('h', ':')).filter(Boolean).map((s) => (/^\d:/.test(s) ? `0${s}` : s)); } });
    const pw = { current: '', next: '' };
    return el('div', {},
      section('Réservation en ligne', null,
        check(b, 'enabled', 'Accepter les réservations depuis le site'),
        check(b, 'autoConfirm', 'Confirmer automatiquement (sans validation de votre part)'),
        el('div', { class: 'cols' },
          field('Heures proposées', slots, 'Séparées par des virgules, par exemple 18:30, 19:00, 19:30'),
          field('Couverts maximum par heure', input(b, 'maxCoversPerSlot', { type: 'number', min: 1 })),
          field('Couverts maximum par soir', input(b, 'maxCoversPerService', { type: 'number', min: 1 })),
          field('Taille maximum d’un groupe en ligne', input(b, 'maxParty', { type: 'number', min: 1 }), 'Au-delà, le site invite à téléphoner.'),
          field('Délai minimum avant l’arrivée (minutes)', input(b, 'minLeadMinutes', { type: 'number', min: 0 })),
          field('Ouverture des réservations (jours à l’avance)', input(b, 'maxDaysAhead', { type: 'number', min: 1 })),
          field('E-mail qui reçoit les demandes', input(b, 'notifyEmail', { type: 'email', placeholder: 'vous@exemple.fr' }), state.mail ? "Un e-mail part à chaque nouvelle demande." : "L'envoi d'e-mails n'est pas encore branché sur ce site : les demandes arrivent ici, dans l'onglet Réservations.")),
        el('div', { class: 'row' }, saveBtn('Enregistrer les réglages', 'booking', 'Réglages enregistrés'))),
      section('Mot de passe', '10 caractères au moins.',
        el('form', { class: 'cols', onsubmit: guard(async (e) => { e.preventDefault(); await api('/password', { method: 'POST', body: pw }); e.target.reset(); pw.current = ''; pw.next = ''; toast('Mot de passe changé'); }) },
          field('Mot de passe actuel', input(pw, 'current', { type: 'password', autocomplete: 'current-password', required: true })),
          field('Nouveau mot de passe', input(pw, 'next', { type: 'password', autocomplete: 'new-password', minlength: 10, required: true })),
          el('div', { class: 'row' }, el('button', { class: 'btn btn-main', type: 'submit', text: 'Changer le mot de passe' })))));
  }

  // ───────── Démarrage
  async function boot() {
    const me = await (await fetch('/api/admin/me')).json();
    if (!me.logged) return renderLogin();
    state = await api('/state');
    render();
    await loadReservations();
    clearInterval(poll);
    poll = setInterval(() => { if (tab === 'reservations' && !adding && !document.hidden) loadReservations(); }, 60e3);
  }
  boot().catch((e) => renderLogin(e.message));
})();
