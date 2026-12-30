'use strict';
/*
 * Le Chardon Bleu — site + espace admin.
 * Un seul processus Node : pages publiques (rendues côté serveur, en français et en anglais) et API admin.
 * Données : SQLite dans DATA_DIR (horaires, carte, galerie, infos). Les réservations se prennent par téléphone.
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const Database = require('better-sqlite3');
const multer = require('multer');
const defaults = require('./src/defaults');
const legal = require('./src/legal');
const render = require('./src/render');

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

const CONTENT_KEYS = ['info', 'hours', 'menu', 'gallery'];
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
if (getSetting('content_version') < 6) {
  // Ouverture à 9h (et non 9h30)
  const hours = getSetting('hours');
  for (const d of hours.week) for (const g of d.ranges || []) if (g.from === '09:30') g.from = '09:00';
  setSetting('hours', hours);
  setSetting('content_version', 6);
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
const addDays = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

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
const publicSite = () => ({
  info: getSetting('info'),
  hours: getSetting('hours'),
  menu: getSetting('menu'),
  gallery: getSetting('gallery'),
  today: parisNow(),
});
app.get('/api/site', (req, res) => res.json(publicSite()));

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
  // La réservation en ligne est arrêtée : on signale seulement s'il reste d'anciennes demandes à exporter
  const out = { today: parisNow(), oldReservations: db.prepare('SELECT COUNT(*) AS n FROM reservations').get().n };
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

// Export des anciennes demandes de réservation en ligne (le service est arrêté)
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
const indexTpl = () => fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
const cachedIndex = PROD ? indexTpl() : null;
const LANGS = ['fr', 'en', 'nl', 'de'];
const pathFor = (lang) => (lang === 'fr' ? '/' : `/${lang}`);
// Robots et aperçus de liens : toujours la page demandée, jamais de redirection selon la langue
const BOTS = /bot\b|bot[\/;) ]|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|google-inspectiontool|googleother|mediapartners|apis-google|feedfetcher|gpt|claude|anthropic|perplexity|openai|bytespider|ia_archiver|lighthouse|pagespeed|headless|curl|wget|python|node-fetch|axios/i;
// Langue du visiteur : son choix s'il a déjà cliqué sur une langue (cookie cb_lang), sinon celle de son navigateur
function visitorLang(req) {
  const chosen = readCookie(req, 'cb_lang');
  if (LANGS.includes(chosen)) return chosen;
  const ua = req.get('user-agent') || '';
  const header = req.get('accept-language');
  if (!ua || BOTS.test(ua) || !header) return 'fr';
  const wanted = header.split(',').map((part) => { const [tag, q] = part.trim().split(';q='); return { tag: tag.toLowerCase().slice(0, 2), q: q === undefined ? 1 : Number(q) || 0 }; })
    .filter((x) => x.q > 0).sort((x, y) => y.q - x.q);
  const match = wanted.find((x) => LANGS.includes(x.tag));
  return match ? match.tag : 'en'; // ni français, ni anglais, ni néerlandais, ni allemand : l'anglais
}
const sendPage = (lang) => (req, res) => {
  if (req.path !== pathFor(lang)) return res.redirect(301, pathFor(lang));
  if (lang === 'fr') {
    // Seule l'adresse d'accueil s'adapte au visiteur ; /en, /nl et /de s'affichent toujours tels quels
    res.vary('Accept-Language').vary('Cookie');
    const best = visitorLang(req);
    if (best !== 'fr') return res.redirect(302, pathFor(best));
  }
  res.set({ 'Cache-Control': 'no-cache', 'Content-Language': lang }).type('html').send(render.page(cachedIndex || indexTpl(), publicSite(), lang, SITE_URL));
};
for (const lang of LANGS) app.get(pathFor(lang), sendPage(lang));
app.get(['/index.html', '/fr', '/fr/'], (req, res) => res.redirect(301, '/'));
app.get('/admin', (req, res) => res.set('Cache-Control', 'no-store').sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/mentions-legales', (req, res) => res.type('html').send(legal.mentions(getSetting('info'), esc)));
app.get('/confidentialite', (req, res) => res.type('html').send(legal.privacy(getSetting('info'), esc)));
// Les moteurs de recherche et les assistants IA sont les bienvenus ; seuls l'admin et l'API restent à l'écart
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'MistralAI-User', 'meta-externalagent', 'CCBot'];
app.get('/robots.txt', (req, res) => res.type('text').send(
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\n${AI_BOTS.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /admin\nDisallow: /api/\n`).join('\n')}\nSitemap: ${SITE_URL}/sitemap.xml\n`));
const STARTED = new Date().toISOString().slice(0, 10);
app.get('/sitemap.xml', (req, res) => {
  const alt = [...LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${render.urlFor(SITE_URL, l)}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/"/>`].join('');
  const images = [...new Set(['/img/marmotte-enseigne-1400.jpg', ...getSetting('gallery').map((g) => g.src), ...(getSetting('info').menuFiles || []).filter((f) => /\.(jpe?g|png|webp)$/i.test(f.src)).map((f) => f.src)])]
    .map((src) => `<image:image><image:loc>${render.esc(SITE_URL + src)}</image:loc></image:image>`).join('');
  res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`
    + `${LANGS.map((l) => `<url><loc>${render.urlFor(SITE_URL, l)}</loc><lastmod>${STARTED}</lastmod>${alt}${l === 'fr' ? images : ''}</url>`).join('\n')}\n</urlset>\n`);
});
app.get('/llms.txt', (req, res) => res.set('Cache-Control', 'no-cache').type('text/plain; charset=utf-8').send(render.llmsTxt(publicSite(), SITE_URL)));
// IndexNow : la clé publique qui prouve que les adresses signalées à Bing et consorts sont bien celles du site
const INDEXNOW_KEY = 'c7b1d04e9f6a4c2b8e35a1d7f09b6c42';
app.get(`/${INDEXNOW_KEY}.txt`, (req, res) => res.type('text').send(INDEXNOW_KEY));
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

// RGPD : les anciennes demandes de réservation en ligne sont effacées au bout de 13 mois
const purge = () => db.prepare('DELETE FROM reservations WHERE date < ?').run(addDays(parisNow().date, -396));
purge();
setInterval(purge, 24 * 3600e3).unref();

process.on('uncaughtException', (err) => { console.error('[fatal]', err); process.exit(1); });
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[boot] Le Chardon Bleu écoute sur le port ${PORT} (admin : /admin)`);
  console.log(`[boot] anciennes réservations en base : ${db.prepare('SELECT COUNT(*) AS n FROM reservations').get().n}`);
  // À chaque mise en ligne, on signale les pages aux moteurs qui suivent IndexNow (Bing, et donc Copilot et ChatGPT)
  if (PROD && !/localhost|127\.0\.0\.1|railway\.app/.test(SITE_HOST)) {
    fetch('https://api.indexnow.org/indexnow', {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, signal: AbortSignal.timeout(10e3),
      body: JSON.stringify({ host: SITE_HOST, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: [...LANGS.map((l) => render.urlFor(SITE_URL, l)), `${SITE_URL}/llms.txt`] }),
    }).then((r) => console.log(`[indexnow] ${r.status}`)).catch((err) => console.log(`[indexnow] ${err.message}`));
  }
});
