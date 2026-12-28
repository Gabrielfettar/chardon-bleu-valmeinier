'use strict';
/*
 * Le Chardon Bleu — site + espace admin.
 * Un seul processus Node : pages publiques, API de réservation, API admin.
 * Données : SQLite dans DATA_DIR (réservations, horaires, carte, galerie, infos).
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const Database = require('better-sqlite3');
const multer = require('multer');
const defaults = require('./src/defaults');
const legal = require('./src/legal');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const SITE_URL = (process.env.SITE_URL || 'https://le-chardon-bleu-valmeinier.com').replace(/\/$/, '');
const PROD = process.env.NODE_ENV === 'production' || !!process.env.RAILWAY_ENVIRONMENT;
console.log(`[boot] Node ${process.version}, port ${PORT}, données dans ${DATA_DIR}`);
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
console.log('[boot] dossier de données prêt');

// ───────────────────────── Base de données
const db = new Database(path.join(DATA_DIR, 'chardon-bleu.db'), { timeout: 8000 });
console.log('[boot] base ouverte');
try { db.pragma('journal_mode = WAL'); } catch (err) { console.error('[boot] WAL indisponible, journal classique :', err.message); }
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL, time TEXT NOT NULL, guests INTEGER NOT NULL,
    name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT DEFAULT '',
    message TEXT DEFAULT '', admin_note TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    source TEXT NOT NULL DEFAULT 'web', lang TEXT DEFAULT 'fr',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_res_date ON reservations(date);
`);

const getSetting = (key) => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? JSON.parse(row.value) : undefined;
};
const setSetting = (key, value) =>
  db.prepare('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));

const CONTENT_KEYS = ['info', 'hours', 'booking', 'menu', 'gallery'];
for (const key of CONTENT_KEYS) if (getSetting(key) === undefined) setSetting(key, defaults[key]);

// Mises à jour du contenu déjà enregistré (ne touche que ce qui n'a pas été modifié dans l'admin)
if ((getSetting('content_version') || 1) < 2) {
  const info = getSetting('info');
  if (info.facebook === 'https://www.facebook.com/valmeinierchardonbleu') info.facebook = '';
  if (info.address2 === 'Front de neige, Valmeinier 1800') info.address2 = defaults.info.address2;
  if (!info.reviews) info.reviews = defaults.info.reviews;
  setSetting('info', info);
  setSetting('content_version', 2);
}
if (getSetting('content_version') < 3) {
  // Emplacement pour la vraie carte (PDF ou photos)
  const info = getSetting('info');
  if (!info.menuFiles) info.menuFiles = [];
  setSetting('info', info);
  // Apostrophes typographiques dans la carte
  const menu = getSetting('menu');
  const fix = (v) => (typeof v === 'string' ? v.replace(/'/g, '’') : v);
  for (const c of menu) { for (const k of ['title', 'note', 'titleEn', 'noteEn']) c[k] = fix(c[k]); for (const it of c.items) { it.name = fix(it.name); it.desc = fix(it.desc); } }
  setSetting('menu', menu);
  setSetting('content_version', 3);
}
if (getSetting('content_version') < 4) {
  // Les images extraites des vidéos sont retirées de la galerie
  const stills = ['parasol', 'terrasse-salons', 'terrasse-couverte', 'front-de-neige', 'salle-service', 'comptoir', 'entree-terrasse'].map((n) => `/img/${n}-700.jpg`);
  setSetting('gallery', getSetting('gallery').filter((g) => !stills.includes(g.src)));
  setSetting('content_version', 4);
}
if (getSetting('content_version') < 5) {
  // La vraie carte du restaurant : pages et PDF, et sa version texte avec les prix
  const info = getSetting('info');
  if (!info.menuFiles || !info.menuFiles.length) info.menuFiles = defaults.info.menuFiles;
  setSetting('info', info);
  setSetting('menu', defaults.menu);
  setSetting('content_version', 5);
}

// ───────────────────────── Mot de passe admin
const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) =>
  `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
const checkPassword = (pw, stored) => {
  const [salt, hash] = String(stored).split(':');
  const test = crypto.scryptSync(pw, salt, 64);
  const ref = Buffer.from(hash, 'hex');
  return ref.length === test.length && crypto.timingSafeEqual(ref, test);
};
if (!getSetting('admin_password')) {
  let initial = process.env.ADMIN_PASSWORD;
  if (!initial) {
    initial = crypto.randomBytes(9).toString('base64url');
    console.log(`\n[admin] Aucun ADMIN_PASSWORD défini. Mot de passe provisoire : ${initial}\n        À changer dans /admin > Réglages.\n`);
  }
  setSetting('admin_password', hashPassword(initial));
}

// ───────────────────────── Dates (toujours en heure de Paris)
const parisNow = () => {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(new Date()); // "2026-12-26 00:37"
  const [date, hm] = parts.split(' ');
  const [h, m] = hm.split(':').map(Number);
  return { date, minutes: (h % 24) * 60 + m };
};
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const weekdayIndex = (date) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7; // 0 = lundi
const closureFor = (hours, date) => (hours.closures || []).find((c) => c.from <= date && date <= (c.to || c.from));
const dayInfo = (hours, date) => {
  const closure = closureFor(hours, date);
  if (closure) return { closed: true, label: closure.label || '' };
  const d = hours.week[weekdayIndex(date)] || { closed: true };
  return { closed: !!d.closed || !(d.ranges || []).length, ranges: d.ranges || [] };
};

// ───────────────────────── Disponibilités
const ACTIVE = "('pending','confirmed')";
function availability(date, ignoreLead = false) {
  const booking = getSetting('booking');
  const hours = getSetting('hours');
  const now = parisNow();
  const out = { date, open: true, reason: '', slots: [] };
  if (!booking.enabled) return { ...out, open: false, reason: 'disabled' };
  if (date < now.date) return { ...out, open: false, reason: 'past' };
  if (date > addDays(now.date, booking.maxDaysAhead)) return { ...out, open: false, reason: 'too_far' };
  const day = dayInfo(hours, date);
  if (day.closed) return { ...out, open: false, reason: 'closed', label: day.label || '' };
  const rows = db.prepare(`SELECT time, SUM(guests) AS covers FROM reservations WHERE date = ? AND status IN ${ACTIVE} GROUP BY time`).all(date);
  const bySlot = Object.fromEntries(rows.map((r) => [r.time, r.covers]));
  const total = rows.reduce((s, r) => s + r.covers, 0);
  let late = 0;
  out.slots = booking.slots.map((time) => {
    const tooSoon = !ignoreLead && date === now.date && toMin(time) - now.minutes < booking.minLeadMinutes;
    const left = Math.max(0, Math.min(booking.maxCoversPerSlot - (bySlot[time] || 0), booking.maxCoversPerService - total));
    if (tooSoon) late += 1;
    return { time, left: tooSoon ? 0 : left };
  });
  if (out.slots.length && late === out.slots.length) out.reason = 'late';
  else if (out.slots.every((s) => s.left === 0)) out.reason = 'full';
  return out;
}

// ───────────────────────── E-mails (facultatif : Resend ou SMTP)
async function sendMail({ to, subject, text, replyTo }) {
  if (!to) return false;
  const from = process.env.MAIL_FROM || 'Le Chardon Bleu <reservation@le-chardon-bleu-valmeinier.com>';
  try {
    if (process.env.RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, text, reply_to: replyTo || undefined }),
      });
      if (!r.ok) throw new Error(`Resend ${r.status} ${await r.text()}`);
      return true;
    }
    if (process.env.SMTP_HOST) {
      const nodemailer = require('nodemailer');
      const port = Number(process.env.SMTP_PORT || 465);
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port, secure: port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });
      await transport.sendMail({ from, to, subject, text, replyTo });
      return true;
    }
  } catch (err) {
    console.error('[mail]', err.message);
  }
  return false;
}
const frDate = (date) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
const enDate = (date) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));

function mailCustomer(r, kind) {
  if (!r.email) return;
  const info = getSetting('info');
  const en = r.lang === 'en';
  const when = en ? `${enDate(r.date)} at ${r.time}` : `${frDate(r.date)} à ${r.time.replace(':', 'h')}`;
  const sign = `\n\nLe Chardon Bleu ${info.byline}\n${info.address1}, ${info.postal} ${info.city}\n${info.phone}`;
  const T = {
    received: en
      ? ['We have received your booking request', `Hello ${r.name},\n\nWe have received your request for ${r.guests} on ${when}. It is not confirmed yet: we will get back to you shortly.`]
      : ['Nous avons bien reçu votre demande', `Bonjour ${r.name},\n\nNous avons bien reçu votre demande pour ${r.guests} personne(s), ${when}. Elle n'est pas encore confirmée : nous revenons vers vous très vite.`],
    confirmed: en
      ? ['Your table is booked', `Hello ${r.name},\n\nYour table for ${r.guests} on ${when} is confirmed. See you on the snow front!\n\nIf your plans change, please call us on ${info.phone}.`]
      : ['Votre table est réservée', `Bonjour ${r.name},\n\nVotre table pour ${r.guests} personne(s), ${when}, est confirmée. À très vite sur le front de neige !\n\nUn empêchement ? Prévenez-nous au ${info.phone}.`],
    declined: en
      ? ['We cannot take your booking', `Hello ${r.name},\n\nUnfortunately we cannot seat ${r.guests} on ${when}. Call us on ${info.phone} and we will find another time together.`]
      : ['Nous ne pouvons pas prendre votre réservation', `Bonjour ${r.name},\n\nNous ne pouvons malheureusement pas vous accueillir ${when} pour ${r.guests} personne(s). Appelez-nous au ${info.phone}, nous trouverons un autre créneau ensemble.`],
  }[kind];
  if (T) sendMail({ to: r.email, subject: `${T[0]} — Le Chardon Bleu`, text: T[1] + sign, replyTo: info.email || undefined });
}
function mailRestaurant(r) {
  const to = getSetting('booking').notifyEmail || getSetting('info').email;
  sendMail({
    to, replyTo: r.email || undefined,
    subject: `Nouvelle réservation : ${r.guests} pers. ${frDate(r.date)} ${r.time}`,
    text: `${r.name} — ${r.guests} personne(s)\n${frDate(r.date)} à ${r.time}\nTél. ${r.phone}${r.email ? `\nE-mail ${r.email}` : ''}${r.message ? `\n\nMessage : ${r.message}` : ''}\n\nStatut : ${r.status === 'confirmed' ? 'confirmée automatiquement' : 'en attente de votre confirmation'}\n${SITE_URL}/admin`,
  });
}

// ───────────────────────── Application
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
// L'adresse avec www renvoie vers l'adresse principale du site
const SITE_HOST = new URL(SITE_URL).hostname;
app.use((req, res, next) => {
  if (req.hostname === `www.${SITE_HOST}`) return res.redirect(301, SITE_URL + req.originalUrl);
  next();
});
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy':
      "default-src 'self'; img-src 'self' data: blob:; media-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-src https://www.openstreetmap.org; object-src 'none'; base-uri 'self'; form-action 'self'",
  });
  next();
});
app.use(express.json({ limit: '300kb' }));

// Limiteur simple en mémoire (par IP)
const hits = new Map();
const limit = (name, max, windowMs) => (req, res, next) => {
  const key = `${name}:${req.ip}`;
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) return res.status(429).json({ error: 'too_many', message: 'Trop de tentatives. Réessayez dans quelques minutes.' });
  list.push(now);
  hits.set(key, list);
  next();
};
setInterval(() => hits.clear(), 3600e3).unref();

// ── Données publiques
const publicSite = () => {
  const booking = getSetting('booking');
  return {
    info: getSetting('info'),
    hours: getSetting('hours'),
    menu: getSetting('menu'),
    gallery: getSetting('gallery'),
    booking: { enabled: booking.enabled, slots: booking.slots, maxParty: booking.maxParty, maxDaysAhead: booking.maxDaysAhead },
    today: parisNow(),
  };
};
app.get('/api/site', (req, res) => res.json(publicSite()));

app.get('/api/availability', (req, res) => {
  const { date } = req.query;
  if (!isDate(String(date))) return res.status(400).json({ error: 'bad_date' });
  res.json(availability(String(date)));
});

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max);
function readReservation(body, { admin = false } = {}) {
  const booking = getSetting('booking');
  const r = {
    date: clean(body.date, 10), time: clean(body.time, 5), guests: Number.parseInt(body.guests, 10),
    name: clean(body.name, 80), phone: clean(body.phone, 30), email: clean(body.email, 120),
    message: clean(body.message, 600), lang: body.lang === 'en' ? 'en' : 'fr',
  };
  const errors = {};
  if (!isDate(r.date)) errors.date = 'Choisissez une date.';
  if (!isTime(r.time)) errors.time = 'Choisissez une heure.';
  if (!(r.guests >= 1 && r.guests <= (admin ? 200 : booking.maxParty))) errors.guests = `Indiquez un nombre de personnes entre 1 et ${booking.maxParty}.`;
  if (r.name.length < 2) errors.name = 'Indiquez votre nom.';
  if (r.phone.replace(/\D/g, '').length < 8 && !(admin && !r.phone)) errors.phone = 'Indiquez un numéro de téléphone valide.';
  if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.email)) errors.email = "Cette adresse e-mail n'est pas valide.";
  return { r, errors };
}
const insertReservation = db.prepare(`INSERT INTO reservations(date, time, guests, name, phone, email, message, admin_note, status, source, lang, created_at)
  VALUES(@date, @time, @guests, @name, @phone, @email, @message, @admin_note, @status, @source, @lang, @created_at)`);

app.post('/api/reservations', limit('book', 6, 15 * 60e3), (req, res) => {
  if (req.body.website) return res.json({ ok: true, status: 'pending' }); // champ piège anti-robots
  const { r, errors } = readReservation(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ error: 'invalid', errors });
  const booking = getSetting('booking');
  const result = db.transaction(() => {
    const av = availability(r.date);
    if (!av.open) return { error: av.reason };
    const slot = av.slots.find((s) => s.time === r.time);
    if (!slot) return { error: 'bad_slot' };
    if (slot.left < r.guests) return { error: 'full' };
    const row = { ...r, admin_note: '', status: booking.autoConfirm ? 'confirmed' : 'pending', source: 'web', created_at: new Date().toISOString() };
    row.id = insertReservation.run(row).lastInsertRowid;
    return { row };
  })();
  if (result.error) return res.status(409).json({ error: result.error });
  mailRestaurant(result.row);
  mailCustomer(result.row, result.row.status === 'confirmed' ? 'confirmed' : 'received');
  res.json({ ok: true, status: result.row.status });
});

// ── Authentification admin
const COOKIE = 'cb_admin';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const readCookie = (req, name) => {
  const m = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : '';
};
const isLogged = (req) => {
  const token = readCookie(req, COOKIE);
  if (!token) return false;
  const row = db.prepare('SELECT expires FROM sessions WHERE token_hash = ?').get(sha(token));
  return !!row && row.expires > Date.now();
};
const requireAdmin = (req, res, next) => {
  if (!isLogged(req)) return res.status(401).json({ error: 'auth' });
  // Les requêtes qui modifient doivent venir du site lui-même.
  if (req.method !== 'GET' && req.get('X-Requested-With') !== 'chardon-admin') return res.status(403).json({ error: 'csrf' });
  next();
};
const cookieOpts = `Path=/; HttpOnly; SameSite=Lax${PROD ? '; Secure' : ''}`;

app.post('/api/admin/login', limit('login', 8, 15 * 60e3), (req, res) => {
  if (!checkPassword(String(req.body.password || ''), getSetting('admin_password'))) {
    return res.status(401).json({ error: 'bad_password', message: 'Mot de passe incorrect.' });
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const ttl = 30 * 864e5;
  db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
  db.prepare('INSERT INTO sessions(token_hash, expires) VALUES(?, ?)').run(sha(token), Date.now() + ttl);
  res.set('Set-Cookie', `${COOKIE}=${token}; Max-Age=${ttl / 1000}; ${cookieOpts}`);
  res.json({ ok: true });
});
app.post('/api/admin/logout', (req, res) => {
  const token = readCookie(req, COOKIE);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
  res.set('Set-Cookie', `${COOKIE}=; Max-Age=0; ${cookieOpts}`);
  res.json({ ok: true });
});
app.get('/api/admin/me', (req, res) => res.json({ logged: isLogged(req) }));

const admin = express.Router();
admin.use(requireAdmin);

admin.get('/state', (req, res) => {
  const out = { today: parisNow(), mail: !!(process.env.RESEND_API_KEY || process.env.SMTP_HOST) };
  for (const key of CONTENT_KEYS) out[key] = getSetting(key);
  res.json(out);
});

admin.put('/settings/:key', (req, res) => {
  const { key } = req.params;
  if (!CONTENT_KEYS.includes(key)) return res.status(404).json({ error: 'unknown' });
  const value = req.body;
  const bad = (message) => res.status(400).json({ error: 'invalid', message });
  if (key === 'hours') {
    if (!Array.isArray(value.week) || value.week.length !== 7) return bad('Horaires incomplets.');
    for (const d of value.week) {
      for (const g of d.ranges || []) if (!isTime(g.from) || !isTime(g.to)) return bad('Une heure est mal saisie (format 09:30).');
    }
    for (const c of value.closures || []) {
      if (!isDate(c.from) || (c.to && !isDate(c.to))) return bad('Une date de fermeture est mal saisie.');
      if (c.to && c.to < c.from) return bad('Une fermeture se termine avant de commencer.');
    }
  }
  if (key === 'booking') {
    if (!Array.isArray(value.slots) || !value.slots.every(isTime)) return bad('Un créneau est mal saisi (format 19:30).');
    value.slots = [...new Set(value.slots)].sort();
    for (const k of ['maxCoversPerSlot', 'maxCoversPerService', 'maxParty', 'minLeadMinutes', 'maxDaysAhead']) {
      value[k] = Math.max(0, Number.parseInt(value[k], 10) || 0);
    }
  }
  if ((key === 'menu' || key === 'gallery') && !Array.isArray(value)) return bad('Format inattendu.');
  if (key === 'info') {
    const kept = new Set((value.menuFiles || []).map((f) => f.src));
    for (const old of getSetting('info').menuFiles || []) {
      if (old.src.startsWith('/media/') && !kept.has(old.src)) fs.rm(path.join(UPLOAD_DIR, path.basename(old.src)), { force: true }, () => {});
    }
  }
  if (key === 'gallery') {
    // Supprime du disque les photos envoyées qui ne sont plus dans la galerie
    const kept = new Set(value.map((g) => g.src));
    for (const old of getSetting('gallery')) {
      if (old.src.startsWith('/media/') && !kept.has(old.src)) fs.rm(path.join(UPLOAD_DIR, path.basename(old.src)), { force: true }, () => {});
    }
  }
  setSetting(key, value);
  res.json({ ok: true, value });
});

admin.get('/reservations', (req, res) => {
  const from = isDate(String(req.query.from)) ? req.query.from : parisNow().date;
  const to = isDate(String(req.query.to)) ? req.query.to : addDays(from, 365);
  const rows = db.prepare('SELECT * FROM reservations WHERE date BETWEEN ? AND ? ORDER BY date, time, id').all(from, to);
  const pending = db.prepare("SELECT COUNT(*) AS n FROM reservations WHERE status = 'pending' AND date >= ?").get(parisNow().date).n;
  res.json({ rows, pending });
});
admin.post('/reservations', (req, res) => {
  const { r, errors } = readReservation(req.body, { admin: true });
  if (Object.keys(errors).length) return res.status(400).json({ error: 'invalid', errors });
  const row = { ...r, admin_note: clean(req.body.admin_note, 600), status: 'confirmed', source: 'admin', created_at: new Date().toISOString() };
  row.id = insertReservation.run(row).lastInsertRowid;
  res.json({ ok: true, row });
});
admin.patch('/reservations/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'not_found' });
  const b = req.body;
  const next = { ...row };
  if (b.status && ['pending', 'confirmed', 'declined', 'cancelled'].includes(b.status)) next.status = b.status;
  if (b.admin_note !== undefined) next.admin_note = clean(b.admin_note, 600);
  if (b.date && isDate(b.date)) next.date = b.date;
  if (b.time && isTime(b.time)) next.time = b.time;
  if (b.guests && Number(b.guests) >= 1) next.guests = Number.parseInt(b.guests, 10);
  db.prepare('UPDATE reservations SET status=@status, admin_note=@admin_note, date=@date, time=@time, guests=@guests WHERE id=@id').run(next);
  if (next.status !== row.status && b.notify !== false && (next.status === 'confirmed' || next.status === 'declined')) mailCustomer(next, next.status);
  res.json({ ok: true, row: next });
});
admin.delete('/reservations/:id', (req, res) => {
  db.prepare('DELETE FROM reservations WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
admin.get('/reservations.csv', (req, res) => {
  const rows = db.prepare('SELECT * FROM reservations ORDER BY date, time').all();
  const cols = ['date', 'time', 'guests', 'name', 'phone', 'email', 'status', 'message', 'admin_note', 'source', 'created_at'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="reservations-chardon-bleu.csv"' });
  res.send('\ufeff' + [cols.join(';'), ...rows.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\r\n'));
});

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(10).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, !!EXT[file.mimetype]),
});
admin.post('/upload', upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'invalid', message: 'Envoyez une image (JPEG, PNG, WebP) ou un PDF de moins de 20 Mo.' });
  res.json({ ok: true, src: `/media/${req.file.filename}` });
});
admin.post('/password', (req, res) => {
  const { current, next } = req.body;
  if (!checkPassword(String(current || ''), getSetting('admin_password'))) return res.status(400).json({ error: 'invalid', message: "Le mot de passe actuel n'est pas le bon." });
  if (String(next || '').length < 10) return res.status(400).json({ error: 'invalid', message: 'Choisissez un mot de passe de 10 caractères au moins.' });
  setSetting('admin_password', hashPassword(String(next)));
  db.prepare('DELETE FROM sessions WHERE token_hash != ?').run(sha(readCookie(req, COOKIE)));
  res.json({ ok: true });
});
app.use('/api/admin', admin);
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

// ── Pages
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const jsonForHtml = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function jsonLd(site) {
  const { info, hours, menu } = site;
  return {
    '@context': 'https://schema.org', '@type': 'Restaurant',
    name: `${info.name} ${info.byline}`, url: SITE_URL, telephone: info.phone,
    image: `${SITE_URL}/img/marmotte-enseigne-1400.jpg`, logo: `${SITE_URL}/img/logo-couleur.png`,
    servesCuisine: ['Savoyarde', 'Française', 'Pizza', 'Crêperie'],
    acceptsReservations: 'True',
    address: { '@type': 'PostalAddress', streetAddress: info.address1, postalCode: info.postal, addressLocality: info.city, addressCountry: 'FR' },
    geo: { '@type': 'GeoCoordinates', latitude: info.lat, longitude: info.lng },
    openingHoursSpecification: hours.week.flatMap((d, i) => (d.closed ? [] : (d.ranges || []).map((g) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[i], opens: g.from, closes: g.to })))),
    hasMenu: { '@type': 'Menu', hasMenuSection: menu.map((c) => ({ '@type': 'MenuSection', name: c.title, hasMenuItem: c.items.map((it) => ({ '@type': 'MenuItem', name: it.name })) })) },
    sameAs: [info.facebook, info.instagram, info.tripadvisor].filter(Boolean),
    ...(Number(String((info.reviews || {}).googleRating || '').replace(',', '.')) && Number((info.reviews || {}).googleCount)
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: String(info.reviews.googleRating).replace(',', '.'), bestRating: '5', reviewCount: String(info.reviews.googleCount) } } : {}),
  };
}
const indexTpl = () => fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
let cachedIndex = PROD ? indexTpl() : null;
app.get('/', (req, res) => {
  const site = publicSite();
  const html = (cachedIndex || indexTpl())
    .replace('<!--SITE_DATA-->', `<script type="application/json" id="site-data">${jsonForHtml(site)}</script>`)
    .replace('<!--JSONLD-->', `<script type="application/ld+json">${jsonForHtml(jsonLd(site))}</script>`)
    .replaceAll('{{SITE_URL}}', SITE_URL);
  res.set('Cache-Control', 'no-cache').type('html').send(html);
});
app.get('/admin', (req, res) => res.set('Cache-Control', 'no-store').sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/mentions-legales', (req, res) => res.type('html').send(legal.mentions(getSetting('info'), esc)));
app.get('/confidentialite', (req, res) => res.type('html').send(legal.privacy(getSetting('info'), esc)));
app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${SITE_URL}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE_URL}/</loc></url>\n<url><loc>${SITE_URL}/mentions-legales</loc></url>\n<url><loc>${SITE_URL}/confidentialite</loc></url>\n</urlset>\n`));
app.get('/healthz', (req, res) => res.json({ ok: true }));

app.use('/media', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));
app.use(express.static(path.join(__dirname, 'public'), {
  index: false,
  setHeaders: (res, file) => res.set('Cache-Control', /\.(woff2|jpg|png|webp|mp4|svg)$/.test(file) ? 'public, max-age=2592000' : 'no-cache'),
}));
app.use((req, res) => res.status(404).type('html').send(legal.notFound(esc)));
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'invalid', message: 'Fichier trop lourd (20 Mo maximum).' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid' });
  console.error(err);
  res.status(500).json({ error: 'server' });
});

// RGPD : on ne garde pas les réservations de plus de 13 mois
const purge = () => db.prepare('DELETE FROM reservations WHERE date < ?').run(addDays(parisNow().date, -396));
purge();
setInterval(purge, 24 * 3600e3).unref();

process.on('uncaughtException', (err) => { console.error('[fatal]', err); process.exit(1); });
app.listen(PORT, '0.0.0.0', () => console.log(`[boot] Le Chardon Bleu écoute sur le port ${PORT} (admin : /admin)`));
