// Fiesta 2026 · servidor del juego
// Datos en DATA_DIR (en Railway: un Volume montado en /data)
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const ADMIN_KEY = process.env.ADMIN_KEY || 'dev';
const HOST_KEY = process.env.HOST_KEY || 'elias';
const PHOTOS = path.join(DATA, 'photos');
const MEDIA = path.join(DATA, 'media');
['music', 'sfx'].forEach(k => fs.mkdirSync(path.join(MEDIA, k), { recursive: true }));
const DB_FILE = path.join(DATA, 'db.json');
fs.mkdirSync(PHOTOS, { recursive: true });

const COMPANIES = ['Amigos de Jaim', 'Amigos de Yehuda', 'Amigos de los dos'];

// ---------- base de datos (JSON en disco, escritura atómica) ----------
let db = { people: {}, settings: { registrationOpen: true, chingones: 45, live: false } };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch (e) {}
if (!db.settings.chingones) db.settings.chingones = 45;
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  }, 150);
}
function saveNow() { clearTimeout(saveTimer); const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, DB_FILE); }
process.on('SIGTERM', () => { try { saveNow(); } catch (e) {} process.exit(0); });

const rid = (n = 8) => crypto.randomBytes(n).toString('base64url');
const hashPin = (pin, salt) => crypto.createHash('sha256').update(salt + ':' + pin).digest('hex');
const clean = (s, max) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
const cleanLong = (s, max) => String(s == null ? '' : s).trim().slice(0, max);

function publicPerson(p) {
  return { id: p.id, name: p.name, nick: p.nick, company: p.company, photo: p.photoV ? `/photos/${p.id}.jpg?v=${p.photoV}` : null, nc: p.noComp ? 1 : 0 };
}
function ownPerson(p) {
  return Object.assign(publicPerson(p), { slug: p.slug, anecdotes: p.anecdotes, consent: p.consent, fact: p.fact, survey: p.survey, token: p.token, complete: isComplete(p) });
}
function isComplete(p) {
  return !!(p.name && p.company && p.photoV && p.anecdotes && p.anecdotes.length && p.survey && p.survey.filter(Boolean).length === 4);
}
const RESERVED = new Set(['admin','api','assets','fonts','photos','p','pantalla','host','presentador','index','neon','play','control','elias','qr','socket','juego','shared','sfx','media','tap','show','game','vendor','seed','fx']);
function slugify(x) {
  return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20);
}
function uniqueSlug(base, selfId) {
  let b = slugify(base) || 'jugador'; if (RESERVED.has(b)) b += '1';
  let s = b, n = 2;
  while (Object.values(db.people).some(p => p.id !== selfId && p.slug === s)) s = b + n++;
  return s;
}
function ensureSlug(p) { if (!p.slug) p.slug = uniqueSlug(p.nick || (p.name || '').split(' ')[0], p.id); }
Object.values(db.people).forEach(ensureSlug);
function byToken(t) { return t ? Object.values(db.people).find(p => p.token === t) : null; }

function savePhoto(p, dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl || '');
  if (!m) return false;
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 900 * 1024) return false;
  fs.writeFileSync(path.join(PHOTOS, p.id + '.jpg'), buf);
  p.photoV = Date.now().toString(36);
  return true;
}

function applyFields(p, b, isNew) {
  if (b.name !== undefined) p.name = clean(b.name, 60);
  if (b.nick !== undefined) p.nick = clean(b.nick, 30);
  if (b.company !== undefined && COMPANIES.includes(b.company)) p.company = b.company;
  if (Array.isArray(b.anecdotes)) p.anecdotes = b.anecdotes.map(a => cleanLong(a, 600)).filter(a => a.length).slice(0, 2);
  if (b.consent !== undefined) p.consent = !!b.consent;
  if (b.fact !== undefined) p.fact = cleanLong(b.fact, 300);
  if (Array.isArray(b.survey)) p.survey = [0, 1, 2, 3].map(i => clean(b.survey[i], 40));
  if (b.photo) savePhoto(p, b.photo);
  if (b.slug !== undefined && slugify(b.slug)) p.slug = uniqueSlug(b.slug, p.id);
  if (b.pin) { if (!/^\d{4}$/.test(b.pin)) throw new Error('PIN inválido'); p.salt = rid(6); p.pin = hashPin(b.pin, p.salt); }
  p.updatedAt = Date.now();
}

let game = null;
// ---------- app ----------
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use('/photos', express.static(PHOTOS, { maxAge: '30d' }));
app.use('/media', express.static(MEDIA, { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

app.get('/api/config', (req, res) => res.json({ companies: COMPANIES, registrationOpen: db.settings.registrationOpen, chingones: db.settings.chingones, live: !!db.settings.live }));

app.post('/api/register', (req, res) => {
  if (!db.settings.registrationOpen) return res.status(403).json({ error: 'El registro ya cerró. Avísale a Yshai.' });
  const b = req.body || {};
  if (!clean(b.name, 60) || !COMPANIES.includes(b.company) || !/^\d{4}$/.test(b.pin || '')) return res.status(400).json({ error: 'Faltan datos' });
  const p = { id: rid(5), token: rid(12), createdAt: Date.now() };
  try { applyFields(p, b, true); } catch (e) { return res.status(400).json({ error: e.message }); }
  db.people[p.id] = p; ensureSlug(p); save(); changed();
  res.json(ownPerson(p));
});

app.get('/api/me', (req, res) => {
  const p = byToken(req.get('x-token'));
  if (!p) return res.status(404).json({ error: 'No encontrado' });
  res.json(ownPerson(p));
});

app.put('/api/me', (req, res) => {
  const p = byToken(req.get('x-token'));
  if (!p) return res.status(404).json({ error: 'No encontrado' });
  try { applyFields(p, req.body || {}); } catch (e) { return res.status(400).json({ error: e.message }); }
  save(); changed(); res.json(ownPerson(p));
});

// Recuperar sesión: elegir tu foto + PIN
app.get('/api/people', (req, res) => {
  res.json(Object.values(db.people).filter(p => !p.deleted).map(publicPerson).sort((a, b) => a.name.localeCompare(b.name, 'es')));
});
const tries = {};
app.post('/api/recover', (req, res) => {
  const { id, pin } = req.body || {};
  const p = db.people[id];
  if (!p) return res.status(404).json({ error: 'No encontrado' });
  const t = tries[id] = (tries[id] || []).filter(x => Date.now() - x < 10 * 60e3);
  if (t.length >= 6) return res.status(429).json({ error: 'Muchos intentos. Pídele tu PIN a Yshai.' });
  if (!p.pin || hashPin(String(pin), p.salt) !== p.pin) { t.push(Date.now()); return res.status(401).json({ error: 'PIN incorrecto' }); }
  tries[id] = [];
  res.json(ownPerson(p));
});

// ---------- admin ----------
function admin(req, res, next) {
  if (req.get('x-admin-key') !== ADMIN_KEY) return res.status(401).json({ error: 'No autorizado' });
  next();
}
app.get('/api/admin/people', admin, (req, res) => {
  res.json({
    settings: db.settings,
    people: Object.values(db.people).map(p => Object.assign(ownPerson(p), { createdAt: p.createdAt, updatedAt: p.updatedAt }))
      .sort((a, b) => b.updatedAt - a.updatedAt),
  });
});
app.post('/api/admin/people', admin, (req, res) => {
  const b = req.body || {};
  if (!clean(b.name, 60) || !COMPANIES.includes(b.company)) return res.status(400).json({ error: 'Nombre y grupo' });
  const p = { id: rid(5), token: rid(12), createdAt: Date.now() };
  try { applyFields(p, b, true); } catch (e) { return res.status(400).json({ error: e.message }); }
  db.people[p.id] = p; ensureSlug(p); save(); changed(); res.json(ownPerson(p));
});
app.patch('/api/admin/people/:id', admin, (req, res) => {
  const p = db.people[req.params.id];
  if (!p) return res.status(404).json({ error: 'No encontrado' });
  try { applyFields(p, req.body || {}); } catch (e) { return res.status(400).json({ error: e.message }); }
  save(); changed(); res.json(ownPerson(p));
});
app.delete('/api/admin/people/:id', admin, (req, res) => {
  const p = db.people[req.params.id];
  if (!p) return res.status(404).json({ error: 'No encontrado' });
  delete db.people[p.id];
  try { fs.unlinkSync(path.join(PHOTOS, p.id + '.jpg')); } catch (e) {}
  save(); changed(); res.json({ ok: true });
});
app.post('/api/admin/settings', admin, (req, res) => {
  Object.assign(db.settings, req.body || {}); save(); if (game) game.emit(); res.json(db.settings);
});
app.get('/api/admin/backup', admin, (req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="fiesta2026-respaldo.json"');
  res.json(db);
});

// link corto: fiesta.kritech.mx/<apodo>
app.get('/api/slug/:slug', (req, res) => {
  const p = Object.values(db.people).find(x => x.slug === slugify(req.params.slug));
  if (!p) return res.status(404).json({ error: 'No encontrado' });
  res.json(publicPerson(p));
});
app.get('/:slug([A-Za-z0-9]+)', (req, res, next) => {
  if (RESERVED.has(req.params.slug.toLowerCase())) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// SPA: link personal /p/<token>
app.get('/p/:token', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get(['/pantalla', '/play', '/control', '/elias'], (req, res) => res.sendFile(path.join(__dirname, 'public', req.path === '/elias' ? 'control.html' : req.path.slice(1) + '.html')));

// contenido del juego (editable desde el admin)
app.get('/api/admin/content', admin, (req, res) => res.json(game.content()));
app.post('/api/admin/content', admin, (req, res) => { try { game.setContent(req.body || {}); res.json(game.content()); } catch (e) { res.status(400).json({ error: e.message }); } });
app.get('/api/admin/tickets', admin, (req, res) => res.json({ manual: game.tickets() }));
app.post('/api/admin/tickets', admin, (req, res) => res.json({ manual: game.setTickets((req.body || {}).manual) }));
app.get('/api/admin/r3raw', admin, (req, res) => res.json({ n: db.settings.chingones || 45, qs: game.r3raw() }));
app.post('/api/admin/gen/:what', admin, (req, res) => { if (req.params.what === 'r1') game.genR1(); else game.genR3(); res.json(game.content()); });

// música de fondo y efectos propios (se suben desde el admin, viven en el volumen)
const mediaName = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
app.get('/api/admin/media', admin, (req, res) => res.json(db.settings.media));
app.put('/api/admin/media/:kind', admin, express.raw({ type: () => true, limit: '30mb' }), (req, res) => {
  const kind = req.params.kind; if (!['music', 'sfx'].includes(kind)) return res.status(400).json({ error: 'tipo' });
  let name = mediaName(req.query.name); if (!/\.(mp3|m4a|ogg|wav|aac)$/i.test(name)) return res.status(400).json({ error: 'Solo audio (mp3, m4a, ogg, wav)' });
  if (!req.body || !req.body.length) return res.status(400).json({ error: 'Archivo vacío' });
  fs.writeFileSync(path.join(MEDIA, kind, name), req.body);
  const L = db.settings.media[kind]; if (!L.includes(name)) L.push(name);
  save(); game.emit(); res.json(db.settings.media);
});
app.delete('/api/admin/media/:kind/:name', admin, (req, res) => {
  const kind = req.params.kind, name = mediaName(req.params.name); if (!['music', 'sfx'].includes(kind)) return res.status(400).json({ error: 'tipo' });
  try { fs.unlinkSync(path.join(MEDIA, kind, name)); } catch (e) { }
  db.settings.media[kind] = db.settings.media[kind].filter(x => x !== name);
  if (kind === 'music' && db.settings.media.roles) delete db.settings.media.roles[name];
  if (kind === 'music') { const M = db.settings.music; if (M.idx >= db.settings.media.music.length) M.idx = 0; }
  save(); game.emit(); res.json(db.settings.media);
});
app.post('/api/admin/media/music/role', admin, (req, res) => {
  const name = String(req.body.name || ''), role = String(req.body.role || '');
  if (!db.settings.media.music.includes(name)) return res.status(404).json({ error: 'No existe' });
  if (role) db.settings.media.roles[name] = role; else delete db.settings.media.roles[name];
  save(); game.emit(); res.json(db.settings.media);
});
app.post('/api/admin/media/:kind/order', admin, (req, res) => {
  const kind = req.params.kind; if (!['music', 'sfx'].includes(kind)) return res.status(400).json({ error: 'tipo' });
  const cur = db.settings.media[kind]; const want = (req.body.order || []).filter(x => cur.includes(x));
  db.settings.media[kind] = want.concat(cur.filter(x => !want.includes(x))); save(); game.emit(); res.json(db.settings.media);
});

// QR para entrar
const QRCode = require('qrcode');
app.get('/qr.svg', async (req, res) => {
  const url = String(req.query.u || 'https://fiesta.kritech.mx').slice(0, 200);
  res.type('image/svg+xml').send(await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#0a1270', light: '#00000000' } }));
});

process.on('uncaughtException', e => console.error('uncaught', e));
process.on('unhandledRejection', e => console.error('unhandled', e));
const http = require('http');
const server = http.createServer(app);
const { Server } = require('socket.io');
const io = new Server(server, { pingInterval: 10000, pingTimeout: 12000, perMessageDeflate: { threshold: 2048 } });
const ctx = { db, save, publicPerson, byToken, ADMIN_KEY, HOST_KEY };
game = require('./game')(io, ctx);
// música incluida (jingles y fondos de Yshai): se copia una vez al volumen con su uso asignado
(function seedMusic() {
  const SEED = path.join(__dirname, 'seed', 'music'), V = 11;
  if ((db.settings.seedMusic || 0) >= V || !fs.existsSync(SEED)) return;
  const role = f => /^Jingle R(\d)/.test(f) ? 'r' + f.match(/^Jingle R(\d)/)[1] : /^(La Gran Peda|Los Gemelos)/.test(f) ? 'tema' : /^Jingle Premios/.test(f) ? 'premios' : /^Jingle Rifa/.test(f) ? 'rifa' : /^Suspenso/.test(f) ? 'suspenso' : /^Shark Tank/.test(f) ? 'sharktank' : 'fondo';
  const M = db.settings.media;
  // canciones reemplazadas por versiones nuevas
  ['Suspenso tenso.mp3', 'La Gran Peda Corporativa (v2).mp3', 'Jingle R5 - El vendedor de humo.mp3'].forEach(f => { M.music = M.music.filter(x => x !== f); delete M.roles[f]; try { fs.unlinkSync(path.join(MEDIA, 'music', f)); } catch (e) { } });
  fs.readdirSync(SEED).forEach(f => {
    const dst = path.join(MEDIA, 'music', f);
    if (!fs.existsSync(dst)) fs.copyFileSync(path.join(SEED, f), dst);
    if (!M.music.includes(f)) M.music.push(f);
    if (!M.roles[f]) M.roles[f] = role(f);
  });
  db.settings.seedMusic = V; db.settings.music.on = true; save();
})();
function changed() { if (ctx.onPeopleChange) ctx.onPeopleChange(); }
server.listen(PORT, () => console.log('Gemelos Treintones en puerto ' + PORT));
