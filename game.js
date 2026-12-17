// =====================================================================
//  Motor del juego · La Gran Peda Corporativa 2026
//  El servidor es la única fuente de verdad. Cada pantalla (jugadores,
//  pantalla gigante, Elias, admin) recibe el estado por socket.io.
//  Todo queda guardado en db.game, así que si el servidor se reinicia
//  la fiesta sigue exactamente donde iba.
// =====================================================================
const DEFAULTS = require('./content');

const ROUNDS = {
  r1: { n: 1, name: 'Suelta el chisme', logo: 'logo-r1' },
  r2: { n: 2, name: '¿Y tú quién eres?', logo: 'logo-r2' },
  r3: { n: 3, name: 'Chingones dijeron', logo: 'logo-r3' },
  r4: { n: 4, name: '¡Atínale al precio!', logo: 'logo-r4' },
  r5: { n: 5, name: 'Shark Tank · El vendedor de humo', logo: 'logo-r5' },
  r6: { n: 6, name: '¿A que no puedes?', logo: 'logo-r6' },
};
const CAP = { r1: 5, r4: 5 };          // tope de puntos por ronda (en unidades base)
const PTS = 1000;                        // cada unidad base vale 1,000 puntos en pantalla
const T = { intro: 44, r1q: 20, r2pair: 60, r2talk: 300, r4q: 25, r5prep: 300, r5pitch: 120, r5vote: 45, r6bet: 25, awvote: 90, toma: 30 };

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();

module.exports = function attachGame(io, ctx) {
  const { db, save, publicPerson, ADMIN_KEY, HOST_KEY } = ctx;
  db.content = Object.assign({}, JSON.parse(JSON.stringify(DEFAULTS)), db.content || {});
  // migraciones de contenido ya guardado
  if ((db.content.awards || []).some(x => x.id === 'dupla' || x.id === 'impro')) db.content.awards = JSON.parse(JSON.stringify(DEFAULTS.awards));
  // productos de Atínale: nombres/precios finales (v3) — solo si el contenido es el de fábrica
  if ((db.content._v || 0) < 3) { const D = {}; DEFAULTS.r4.forEach(p => D[p.id] = p); (db.content.r4 || []).forEach(p => { if (D[p.id]) Object.assign(p, { name: D[p.id].name, desc: D[p.id].desc, price: D[p.id].price }); }); db.content._v = 3; }
  if ((db.content._v || 0) < 4) { if ((db.content.roles || []).length <= 5) db.content.roles = DEFAULTS.roles; db.content._v = 4; }
  // tableros de "Chingones dijeron" con las respuestas reales de la encuesta ya agrupadas (+ algunas de relleno)
  // premios de la rifa (el iPhone al final)
  if ((db.content._v || 0) < 7) {
    db.content.prizes = ['Llavero Bitty Box de Buzz Lightyear', 'Bocina Bitty Boomers de Grogu', 'Licuadora Brentwood de 12 velocidades', 'Bocina-peluche Bitty Boomers de Spider-Man', 'Cafetera Brentwood de 4 tazas', 'Bocina Bitty Boomers de Mickey', 'Batidora retro Brentwood de pedestal', 'Bocina-peluche Bitty Boomers de Deadpool', 'Licuadora Brentwood Multi Pro (20 piezas)', 'Bocina Bitty Boomers de Spider-Man', 'Bocina Bitty Boomers de Mickey de 8"', 'iPhone 18 Pro Max 256 GB'];
    db.content._v = 7;
  }
  if ((db.content._v || 0) < 6) {
    db.content.r3 = [
      { q: '¿Qué objeto nunca puede faltar en una oficina?', answers: [{ a: 'Computadora / laptop', n: 14 }, { a: 'Pluma', n: 10 }, { a: 'Café', n: 4 }, { a: 'Internet', n: 2 }, { a: 'Libreta / hojas', n: 2 }, { a: 'Cajas 😂', n: 2 }, { a: 'Impresora', n: 2 }, { a: 'Audífonos', n: 1 }] },
      { q: '¿Qué es lo primero que haces cuando llega la quincena?', answers: [{ a: 'Pagar deudas', n: 19 }, { a: 'Gastármela', n: 5 }, { a: 'Irme de peda', n: 5 }, { a: 'Ahorrar', n: 4 }, { a: 'Comida', n: 3 }, { a: 'Darle a mi mamá', n: 2 }, { a: 'Ir al súper', n: 2 }, { a: 'Sacarla toda del cajero', n: 1 }] },
      { q: '¿Cuál es la excusa más utilizada para llegar tarde al trabajo?', answers: [{ a: 'El tráfico', n: 24 }, { a: 'Me quedé dormido', n: 5 }, { a: 'Problemas con el transporte', n: 5 }, { a: 'Se ponchó la llanta', n: 3 }, { a: 'Tuve que llevar a mi hijo a la escuela', n: 2 }, { a: 'Ninguna, siempre llego temprano', n: 2 }, { a: 'Inventar que se murió un familiar', n: 2 }, { a: 'Manifestación', n: 1 }] },
      { q: '¿Qué no puede faltar en una buena fiesta?', answers: [{ a: 'Alcohol / chupe', n: 20 }, { a: 'Música', n: 13 }, { a: 'Bailar', n: 2 }, { a: 'Comida / carne asada', n: 2 }, { a: 'Hielo', n: 2 }, { a: 'Chisme del bueno', n: 1 }, { a: 'Los colados', n: 1 }, { a: 'Perder en la rifa', n: 1 }] },
    ];
    db.content.r3auto = false; db.settings.chingones = 40; db.content._v = 6;
  }
  if ((db.content.retos || []).length === 10 && db.content.retos[1] === '10 lagartijas') { db.content.retos = JSON.parse(JSON.stringify(DEFAULTS.retos)); db.content.retosCorto = JSON.parse(JSON.stringify(DEFAULTS.retosCorto)); }
  db.game = db.game || {};
  const g = db.game;
  function fresh() {
    Object.keys(g).forEach(k => delete g[k]);
    Object.assign(g, {
      stepIdx: 0, endsAt: null, timerFor: null, paused: false, overlay: null,
      checkin: {}, gone: {}, scores: {}, rs: {}, rankSnap: [], drinks: 0,
      tomas: {}, retos: {}, gifts: {},
      r1: { ans: {}, scored: {} }, r2: { pairs: null, found: {}, spot: [] },
      r3: { teams: null, m: [] }, r4: { ans: {}, scored: {} },
      r5: { teams: null, votes: {}, done: false }, r6: { duels: [], onstage: {} },
      aw: { votes: {} }, raffle: { tickets: null, drawn: [], spin: null }, datos: {},
    });
  }
  if (!g.r1) fresh();
  g.datos = g.datos || {}; Object.keys(g.datos).forEach(k => { if (!Array.isArray(g.datos[k].ids)) delete g.datos[k]; });
  // música y efectos (viven en settings para que "Borrar juego" no los toque)
  db.settings = db.settings || {};
  db.settings.media = db.settings.media || { music: [], sfx: [] };
  db.settings.media.roles = db.settings.media.roles || {};
  db.settings.music = db.settings.music || { on: false, idx: 0, vol: 0.5, at: 0 };
  if (!db.settings.music.mode) db.settings.music.mode = 'auto';
  let fx = null;

  const C = () => db.content;
  const people = () => Object.values(db.people);
  const P = id => db.people[id];
  const active = () => people().filter(p => g.checkin[p.id] && !g.gone[p.id]).map(p => p.id);
  const isActive = id => !!(g.checkin[id] && !g.gone[id]);

  // ------------------------------------------------------------- plan
  let plan = [];
  function buildPlan() {
    const s = [], add0 = (type, round, i, extra) => s.push(Object.assign({ id: type + (i != null ? ':' + i : ''), type, round, i }, extra || {}));
    const add = (type, round, i, extra) => { if (type === 'rank') add0('dato', round, i); add0(type, round, i, extra); };
    add('lobby', null);
    add('intro', null);
    // R1
    const nq = C().r1.length || 6;
    add('title', 'r1', 1);
    for (let i = 0; i < nq; i++) {
      add('r1read', 'r1', i); add('r1q', 'r1', i); add('r1res', 'r1', i); add('r1rev', 'r1', i);
      if (i === 2) add('toma', 'r1', 'r1a', { from: 0, to: 2 });
    }
    add('toma', 'r1', 'r1b', { from: 3, to: nq - 1 });
    add('retos', 'r1', 'r1'); add('rank', 'r1', 'r1');
    // R2
    add('title', 'r2', 2); add('r2pair', 'r2'); add('r2talk', 'r2');
    for (let k = 0; k < 4; k++) add('r2spot', 'r2', k);
    add('toma', 'r2', 'r2'); add('retos', 'r2', 'r2'); add('rank', 'r2', 'r2');
    // R3
    add('title', 'r3', 3); add('r3teams', 'r3');
    for (let m = 0; m < 3; m++) add('r3m', 'r3', m);
    add('toma', 'r3', 'r3'); add('retos', 'r3', 'r3'); add('rank', 'r3', 'r3');
    // R4
    const np = C().r4.length;
    add('title', 'r4', 4);
    for (let i = 0; i < np; i++) {
      add('r4q', 'r4', i); add('r4rev', 'r4', i);
      if (i % 4 === 3 || i === np - 1) add('toma', 'r4', 'r4' + 'abcdefgh'[Math.floor(i / 4)], { from: Math.floor(i / 4) * 4, to: i });
    }
    add('retos', 'r4', 'r4'); add('rank', 'r4', 'r4');
    // R5
    add('title', 'r5', 5); add('r5teams', 'r5'); add('r5prep', 'r5');
    for (let t = 0; t < 5; t++) add('r5pitch', 'r5', t);
    add('r5vote', 'r5'); add('r5res', 'r5'); add('toma', 'r5', 'r5'); add('retos', 'r5', 'r5'); add('rank', 'r5', 'r5');
    // R6
    add('title', 'r6', 6);
    for (let d = 0; d < 4; d++) { add('r6pick', 'r6', d); add('r6bet', 'r6', d); add('r6play', 'r6', d); add('r6res', 'r6', d); add('toma', 'r6', 'r6' + d, { duel: d }); }
    add('retos', 'r6', 'r6'); add('rank', 'r6', 'r6');
    // Cierre
    add('awvote', 'fin'); for (let k = 0; k < C().awards.length; k++) add('aw', 'fin', k);
    add('pedos', 'fin'); add('podio', 'fin'); add('raffle', 'fin'); add('end', 'fin');
    // conservar la posición actual por id
    const cur = plan[g.stepIdx] && plan[g.stepIdx].id;
    plan = s;
    if (cur) { const k = plan.findIndex(x => x.id === cur); g.stepIdx = k >= 0 ? k : Math.min(g.stepIdx, plan.length - 1); }
  }
  buildPlan();
  const step = () => plan[g.stepIdx] || plan[0];

  // ------------------------------------------------------------- puntos
  function award(round, pid, pts) {
    g.rs[round] = g.rs[round] || {};
    const cur = g.rs[round][pid] || 0;
    const cap = CAP[round];
    const add = (cap && pts > 0) ? Math.max(0, Math.min(pts, cap - cur)) : pts;
    g.rs[round][pid] = cur + add;
    g.scores[pid] = (g.scores[pid] || 0) + add * PTS;
  }
  function ranking() {
    return people().filter(p => g.checkin[p.id] && !p.noComp).map(p => ({ id: p.id, pts: g.scores[p.id] || 0 }))
      .sort((a, b) => b.pts - a.pts || (P(a.id).name || '').localeCompare(P(b.id).name || ''));
  }
  const tickets = pts => Math.min(5, 1 + Math.floor(pts / (4 * PTS)));

  // ------------------------------------------------------------- R1
  function r1q(i) {
    const q = C().r1[i];
    if (q && P(q.author)) return q;
    return null;
  }
  function genR1() {
    // Respaldo automático: anécdotas autorizadas al azar con 3 distractores de otras empresas
    const ppl = people().filter(p => !p.bot && p.consent && p.anecdotes && p.anecdotes.length);
    const qs = shuffle(ppl).slice(0, 6).map(p => {
      const others = shuffle(people().filter(x => x.id !== p.id && x.photoV));
      const diff = others.filter(x => x.company !== p.company);
      const pick = (diff.length >= 3 ? diff : others).slice(0, 3).map(x => x.id);
      return { text: p.anecdotes[0], author: p.id, opts: shuffle([p.id, ...pick]) };
    });
    C().r1 = qs; C().r1auto = true; save();
  }
  // ------------------------------------------------------------- R2
  function makePairs() {
    const ids = shuffle(active());
    const byCo = {}; ids.forEach(id => (byCo[P(id).company] = byCo[P(id).company] || []).push(id));
    // intercalar empresas para que las parejas casi siempre sean de empresas distintas
    const queues = Object.values(byCo).sort((a, b) => b.length - a.length);
    const order = [];
    while (queues.some(q => q.length)) { queues.sort((a, b) => b.length - a.length); for (const q of queues) if (q.length) order.push(q.shift()); }
    const half = Math.ceil(order.length / 2), A = order.slice(0, half), B = order.slice(half);
    const pairs = [];
    for (let i = 0; i < A.length; i++) pairs.push(B[i] ? [A[i], B[i]] : [A[i]]);
    // arreglar parejas de la misma empresa intercambiando
    for (let i = 0; i < pairs.length; i++) {
      const p = pairs[i]; if (p.length < 2 || P(p[0]).company !== P(p[1]).company) continue;
      for (let j = 0; j < pairs.length; j++) {
        const q = pairs[j]; if (j === i || q.length < 2) continue;
        if (P(q[1]).company !== P(p[0]).company && P(p[1]).company !== P(q[0]).company) { const t = p[1]; p[1] = q[1]; q[1] = t; break; }
      }
    }
    const lone = pairs.findIndex(p => p.length === 1);
    if (lone >= 0) { const solo = pairs.splice(lone, 1)[0][0]; if (pairs.length) pairs[pairs.length - 1].push(solo); else pairs.push([solo]); }
    const cols = C().pairColors, emo = C().pairEmojis;
    g.r2.pairs = pairs.map((ids, k) => ({ ids, color: cols[k % cols.length], emoji: emo[(k + Math.floor(k / cols.length)) % emo.length] + (k >= cols.length * emo.length ? k : '') }));
    g.r2.found = {}; g.r2.spot = [];
  }
  // los que llegan tarde: se acomodan solos en la pareja / equipo con menos gente
  function placeLate(pid) {
    if (!isActive(pid) || P(pid).bot) return false; let ch = false;
    const smallest = (list, co) => { let best = -1, bs = 1e9; list.forEach((t, k) => { const n = t.ids.filter(isActive).length + (co && t.ids.some(id => P(id) && P(id).company === co) ? .5 : 0); if (n < bs) { bs = n; best = k; } }); return best; };
    if (g.r2.pairs && g.r2.pairs.length && pairOf(pid) < 0) { const k = smallest(g.r2.pairs, P(pid).company); if (k >= 0) { g.r2.pairs[k].ids.push(pid); ch = true; } }
    if (g.r3.teams && !g.r3.teams.some(t => t.ids.includes(pid))) { const k = smallest(g.r3.teams); if (k >= 0) { g.r3.teams[k].ids.push(pid); ch = true; } }
    if (g.r5.teams && !g.r5.teams.some(t => t.ids.includes(pid))) { const k = smallest(g.r5.teams); if (k >= 0) { const t = g.r5.teams[k]; t.ids.push(pid); t.roles = t.roles || {}; const used = new Set(Object.values(t.roles)); const free = (C().roles || []).find(r => !used.has(r.id)); t.roles[pid] = free ? free.id : 'porra'; ch = true; } }
    return ch;
  }
  function pairOf(pid) { return (g.r2.pairs || []).findIndex(p => p.ids.includes(pid)); }
  function pickSpot(k, reroll) {
    const used = g.r2.spot.filter((s, j) => j !== k && s).map(s => s.pair);
    const pool = (g.r2.pairs || []).map((p, j) => j).filter(j => !used.includes(j) && g.r2.pairs[j].ids.some(isActive));
    if (!pool.length) return;
    const pair = pool[Math.floor(Math.random() * pool.length)];
    const ids = g.r2.pairs[pair].ids.filter(isActive);
    g.r2.spot[k] = { pair, who: ids[Math.floor(Math.random() * ids.length)], ok: null };
  }
  // ------------------------------------------------------------- R3
  function makeTeams(n, names) {
    const ids = shuffle(active());
    const byCo = {}; ids.forEach(id => (byCo[P(id).company] = byCo[P(id).company] || []).push(id));
    const order = [].concat(...Object.values(byCo).sort((a, b) => b.length - a.length));
    const teams = names.slice(0, n).map(t => ({ name: t.name, color: t.color, ids: [] }));
    order.forEach((id, k) => teams[k % n].ids.push(id));
    return teams;
  }
  const R3Q = ['¿Qué objeto nunca puede faltar en una oficina?', '¿Qué es lo primero que haces cuando llega la quincena?', '¿Cuál es la excusa más utilizada para llegar tarde al trabajo?', '¿Qué no puede faltar en una buena fiesta?'];
  // respuestas crudas de la encuesta agrupadas (para el editor del admin)
  function r3raw() {
    return R3Q.map((q, i) => {
      const c = {}; people().forEach(p => { if (p.bot) return; const v = (p.survey || [])[i]; if (!v) return; const k = norm(v); if (!k) return; c[k] = c[k] || { a: v.trim().charAt(0).toUpperCase() + v.trim().slice(1), n: 0, vars: [] }; c[k].n++; if (c[k].vars.length < 6 && !c[k].vars.includes(v.trim())) c[k].vars.push(v.trim()); });
      return { q, raw: Object.values(c).sort((a, b) => b.n - a.n), board: (C().r3[i] || { answers: [] }).answers };
    });
  }
  function genR3() {
    const qs = R3Q;
    C().r3 = qs.map((q, i) => {
      const c = {}, label = {};
      people().forEach(p => { if (p.bot) return; const v = (p.survey || [])[i]; if (!v) return; const k = norm(v); if (!k) return; c[k] = (c[k] || 0) + 1; label[k] = label[k] || v.trim(); });
      const top = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ a: label[k].charAt(0).toUpperCase() + label[k].slice(1), n }));
      return { q, answers: top };
    });
    C().r3auto = true;
    const resp = people().filter(p => !p.bot && (p.survey || []).filter(Boolean).length === 4).length;
    if (resp > 0) db.settings.chingones = resp;
    save();
  }
  function r3match(m) {
    g.r3.m[m] = g.r3.m[m] || {};
    const M = g.r3.m[m];
    if (M.a == null) {
      if (m === 0) { M.a = 0; M.b = 1; } else if (m === 1) { M.a = 2; M.b = 3; }
      else { const w0 = g.r3.m[0] && g.r3.m[0].winner, w1 = g.r3.m[1] && g.r3.m[1].winner; M.a = w0 != null ? w0 : 0; M.b = w1 != null ? w1 : 2; }
      M.board = m; M.rev = [false, false, false, false, false]; M.by = [null, null, null, null, null]; M.strikes = 0; M.control = null; M.steal = null; M.winner = null; M.pts = {};
      M.reps = {}; M.buzz = null; M.qShown = false;
    }
    return M;
  }
  // cara a cara: un representante de cada equipo (no repite si se puede)
  function r3rep(M, team, avoid) {
    const T = g.r3.teams && g.r3.teams[team]; if (!T) return null;
    const used = new Set(); (g.r3.m || []).forEach(x => x && x.reps && Object.values(x.reps).forEach(id => used.add(id)));
    let pool = T.ids.filter(id => isActive(id) && !used.has(id) && id !== avoid); if (!pool.length) pool = T.ids.filter(id => isActive(id) && id !== avoid); if (!pool.length) pool = T.ids.slice();
    return pool[Math.floor(Math.random() * pool.length)] || null;
  }
  function r3ensureReps(M) { M.reps = M.reps || {}; [M.a, M.b].forEach(k => { if (M.reps[k] == null || !isActive(M.reps[k])) M.reps[k] = r3rep(M, k); }); }
  const r3N = () => db.settings.chingones || 45;
  const r3val = x => x && x.n != null ? Math.max(1, Math.round(x.n * 100 / r3N())) : null;
  const r3other = (M, t) => t === M.a ? M.b : M.a;
  function r3phase(M) { return M.winner != null ? 'done' : M.control == null ? (M.qShown ? 'fo' : 'q') : M.strikes >= 3 ? 'steal' : 'play'; }
  function r3pay(M, mi, sign) { if (mi !== 2 || M.winner == null) return; const o = r3other(M, M.winner); g.r3.teams[M.winner].ids.forEach(id => award('r3', id, 5 * sign)); g.r3.teams[o].ids.forEach(id => award('r3', id, 2 * sign)); }
  function r3win(M, mi, team) { if (M.winner === team) return; r3pay(M, mi, -1); M.winner = team; fx = { n: 'mxtriunfo', at: Date.now(), then: 'perdiste' }; r3pay(M, mi, 1); }
  const R3SNAP = ['rev', 'by', 'strikes', 'control', 'steal', 'winner', 'fo', 'buzz', 'qShown'];
  function r3snap(M) { M.hist = M.hist || []; M.hist.push(JSON.stringify(R3SNAP.reduce((o, k) => (o[k] = M[k] === undefined ? null : M[k], o), {}))); if (M.hist.length > 30) M.hist.shift(); }
  function r3fit(M, n) { while (M.rev.length < n) { M.rev.push(false); M.by.push(null); } }
  function r3points(M) {
    const b = C().r3[M.board] || { answers: [] };
    const pts = { [M.a]: 0, [M.b]: 0 };
    M.rev.forEach((r, k) => { if (r && M.by[k] != null && b.answers[k]) pts[M.by[k]] += r3val(b.answers[k]); });
    return pts;
  }
  // ------------------------------------------------------------- R4
  const err = (guess, price) => guess > 0 ? Math.abs(Math.log(guess / price)) : 99;
  function r4rank(i) {
    const prod = C().r4[i]; if (!prod) return [];
    const ans = g.r4.ans[i] || {};
    return active().map(id => ({ id, guess: ans[id] || 0, e: err(ans[id] || 0, prod.price) })).sort((a, b) => a.e - b.e);
  }
  // ------------------------------------------------------------- tomas
  function computeToma(st) {
    const key = st.i;
    if (g.tomas[key] && g.tomas[key].list) return g.tomas[key];
    let list = [];
    const act = active();
    if (st.round === 'r1') {
      for (const id of act) {
        let wrong = 0;
        let n = 0;
        for (let q = st.from; q <= st.to; q++) { const Q = r1q(q); if (!Q || !g.r1.scored[q]) continue; n++; if ((g.r1.ans[q] || {})[id] !== Q.author) wrong++; }
        if (n && wrong >= Math.ceil(n * 2 / 3)) list.push(id);
      }
    } else if (st.round === 'r2') {
      g.r2.spot.forEach(s => { if (s && s.ok === false) list.push(...g.r2.pairs[s.pair].ids); });
    } else if (st.round === 'r3') {
      [0, 1].forEach(m => { const M = g.r3.m[m]; if (M && M.winner != null) { const loser = M.winner === M.a ? M.b : M.a; list.push(...g.r3.teams[loser].ids); } });
    } else if (st.round === 'r4') {
      const tot = {};
      act.forEach(id => tot[id] = 0);
      for (let i = st.from; i <= st.to; i++) r4rank(i).forEach((r, k) => { tot[r.id] += k; });
      const sorted = act.slice().sort((a, b) => tot[b] - tot[a]);
      list = sorted.slice(0, Math.floor(sorted.length / 2));
    } else if (st.round === 'r5') {
      const res = r5results(); res.slice(-2).forEach(t => list.push(...g.r5.teams[t.t].ids));
    } else if (st.round === 'r6') {
      const D = g.r6.duels[st.duel];
      if (D && D.winner) act.forEach(id => { if (!D.ids.includes(id) && D.bets[id] !== D.winner) list.push(id); });
    }
    list = [...new Set(list)].filter(isActive);
    g.tomas[key] = { list, choice: {}, round: st.round, phase: 0 };
    return g.tomas[key];
  }
  function tomaSeal(T) { T.list.forEach(id => { if (!T.choice[id]) T.choice[id] = 'reto'; }); }   // el que no eligió a tiempo… reto 🎯
  function tomaNext(T) {
    const ph = T.phase || 0;
    const anyTrago = T.list.some(id => (T.choice[id] || 'reto') === 'trago'), anyAgua = T.list.some(id => T.choice[id] === 'agua');
    if (ph < 1 && anyTrago) return 1;
    if (ph < 2 && anyAgua) return 2;
    return 0;
  }
  function tomaPhase(T, ph) {
    tomaSeal(T);
    T.phase = ph;
    setTimer(ph === 2 ? 10 : 0);
    fx = { n: ph === 1 ? 'salud' : 'cuenta', at: Date.now() };
  }
  // ¿Sabías que…? 3 datos curiosos entre rondas (se leen en voz alta, sin votación)
  const factPeople = () => people().filter(p => !p.bot && p.fact && String(p.fact).trim().length > 3);
  function makeDato(key) {
    if (g.datos[key]) return g.datos[key];
    const used = new Set(); Object.values(g.datos).forEach(x => (x.ids || []).forEach(id => used.add(id)));
    let pool = shuffle(factPeople().filter(p => !used.has(p.id)));
    pool = pool.filter(p => isActive(p.id)).concat(pool.filter(p => !isActive(p.id)));
    if (!pool.length) return null;
    return g.datos[key] = { ids: pool.slice(0, 3).map(p => p.id), show: 0 };
  }
  // los más pedos: shots que les tocaron en "¡A tomar!" + tragos regalados
  function shotsOf(id) {
    let n = 0;
    Object.values(g.tomas || {}).forEach(t => { if (t && (t.list || []).includes(id) && t.choice && t.choice[id] === 'trago') n++; });
    Object.values(g.gifts || {}).forEach(gf => { if (gf && gf.to === id) n++; });
    return n;
  }
  function pedosTop() { return active().map(id => ({ id, n: shotsOf(id) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1)).slice(0, 3); }
  // premios que faltan por rifar (en orden; el último es el gran premio)
  function prizesLeft() { const out = (g.raffle.drawn || []).map(x => x.prize); const left = []; (C().prizes || []).forEach(p => { const k = out.indexOf(p); if (k >= 0) out.splice(k, 1); else left.push(p); }); return left; }
  function retoList(round) {
    const ids = [];
    Object.values(g.tomas).forEach(t => { if (t.round === round) Object.entries(t.choice).forEach(([id, c]) => { if (c === 'reto' && !ids.includes(id)) ids.push(id); }); });
    return ids;
  }
  // ------------------------------------------------------------- R5
  function r5results() {
    const n = (g.r5.teams || []).length, votes = Array(n).fill(0);
    Object.values(g.r5.votes).forEach(t => { if (votes[t] != null) votes[t]++; });
    return votes.map((v, t) => ({ t, v })).sort((a, b) => b.v - a.v);
  }
  // ------------------------------------------------------------- R6
  function pickDuel(d) {
    const taken = new Set(); g.r6.duels.forEach((D, k) => { if (D && k !== d) D.ids.forEach(id => taken.add(id)); });
    let pool = shuffle(active().filter(id => !taken.has(id) && !g.r6.onstage[id]));
    if (pool.length < 4) pool = pool.concat(shuffle(active().filter(id => !pool.includes(id) && !taken.has(id))));
    if (pool.length < 4) pool = pool.concat(shuffle(active().filter(id => !pool.includes(id))));
    const ch = C().r6[d] || C().r6[0];
    g.r6.duels[d] = { ch: d, ids: pool.slice(0, 4), bets: {}, winner: null, out: [] };
    return g.r6.duels[d];
  }
  // ------------------------------------------------------------- rifa
  function makeTickets() {
    const man = g.raffle.manual;   // boletos puestos a mano desde el admin (si existen, mandan)
    const ids = man ? Object.keys(man).filter(id => P(id) && man[id] > 0) : people().filter(p => g.checkin[p.id] && !g.gone[p.id]).map(p => p.id);
    let all = []; ids.forEach(id => { const n = man ? man[id] : P(id).noComp ? 1 : tickets(g.scores[id] || 0); for (let k = 0; k < n; k++) all.push(id); });
    all = shuffle(all);
    const t = {}; all.forEach((id, k) => (t[id] = t[id] || []).push(k + 1));
    Object.values(t).forEach(a => a.sort((x, y) => x - y));
    g.raffle.tickets = t; g.raffle.total = all.length;
  }

  // ------------------------------------------------------------- timers
  function setTimer(secs) { g.endsAt = secs ? Date.now() + secs * 1000 : null; g.timerFor = secs ? step().id : null; g.timerSecs = secs || 0; g.allIn = null; }
  function enter(st, fromBack) {
    g.overlay = null;
    setTimer(0);
    switch (st.type) {
      case 'title': if (db.settings.music && db.settings.music.mode === 'manual') { db.settings.music.mode = 'auto'; db.settings.music.at = Date.now(); }
        if (st.round === 'r1' && !C().r1.length) genR1(); if (st.round === 'r3' && !C().r3.length) genR3(); break;
      case 'r1q': if (!r1q(st.i)) break; if (!(g.r1.ans[st.i] && Object.keys(g.r1.ans[st.i]).length && fromBack)) setTimer(T.r1q); break;
      case 'r1rev': {
        const Q = r1q(st.i);
        if (Q && !g.r1.scored[st.i]) { g.r1.scored[st.i] = true; Object.entries(g.r1.ans[st.i] || {}).forEach(([id, a]) => { if (a === Q.author) award('r1', id, 1); }); }
        break;
      }
      case 'toma': computeToma(st); setTimer(T.toma); break;
      case 'intro': if (!fromBack) setTimer(T.intro); break;
      case 'dato': { const D = makeDato(st.i); if (D) D.show = Math.max(D.show || 0, 1); break; }
      case 'pedos': g.pedos = g.pedos || { v: {} }; break;
      case 'retos': g.retos[st.i] = g.retos[st.i] || { spin: null, respins: 0 }; break;
      case 'rank': break;
      case 'r2pair': if (!g.r2.pairs) makePairs(); setTimer(T.r2pair); break;
      case 'r2talk': setTimer(T.r2talk); break;
      case 'r2spot': if (!g.r2.pairs) makePairs(); if (!g.r2.spot[st.i]) pickSpot(st.i); break;
      case 'r3teams': if (!g.r3.teams) g.r3.teams = makeTeams(4, C().teamNames3); if (!C().r3.length) genR3(); break;
      case 'r3m': { if (!g.r3.teams) g.r3.teams = makeTeams(4, C().teamNames3); const M = r3match(st.i); r3ensureReps(M); break; }
      case 'r4q': if (!(g.r4.ans[st.i] && fromBack)) setTimer(T.r4q); break;
      case 'r4rev': {
        if (!g.r4.scored[st.i]) {
          g.r4.scored[st.i] = true;
          const rk = r4rank(st.i).filter(r => r.guess > 0);
          rk.slice(0, 3).forEach(r => award('r4', r.id, 1));
          if (rk[0]) g.gifts[st.i] = { from: rk[0].id, to: null };
        }
        break;
      }
      case 'r5teams':
        if (!g.r5.teams) {
          const teams = makeTeams(5, C().teamNames5);
          const prods = C().r5.slice(0, 5);
          teams.forEach((t, k) => {
            t.product = k % prods.length; t.roles = {};
            shuffle(t.ids).forEach((id, j) => { t.roles[id] = C().roles[j] ? C().roles[j].id : 'porra'; });
          });
          g.r5.teams = teams;
        }
        break;
      case 'r5prep': setTimer(T.r5prep); break;
      case 'r5pitch': setTimer(T.r5pitch); break;
      case 'r5vote': setTimer(T.r5vote); break;
      case 'r5res':
        if (!g.r5.done) {
          g.r5.done = true; const res = r5results();
          if (res[0]) g.r5.teams[res[0].t].ids.forEach(id => award('r5', id, 5));
          if (res[1]) g.r5.teams[res[1].t].ids.forEach(id => award('r5', id, 2));
        }
        break;
      case 'r6pick': if (!g.r6.duels[st.i]) pickDuel(st.i); break;
      case 'r6bet': if (!g.r6.duels[st.i]) pickDuel(st.i); g.r6.duels[st.i].ids.forEach(id => g.r6.onstage[id] = true); setTimer(T.r6bet); break;
      case 'r6play': { if (!g.r6.duels[st.i]) pickDuel(st.i); const D = g.r6.duels[st.i]; const ch = D && C().r6[D.ch]; if (ch && ch.secs && !D.winner) setTimer(ch.secs); break; }
      case 'r6res': {
        const D = g.r6.duels[st.i];
        if (D && D.winner && !D.scored) { D.scored = true; award('r6', D.winner, 3); Object.entries(D.bets).forEach(([id, b]) => { if (b === D.winner) award('r6', id, 1); }); }
        break;
      }
      case 'awvote': setTimer(T.awvote); break;
      case 'raffle': if (!g.raffle.tickets) makeTickets(); break;
    }
  }
  function leave(st) {
    if (st.type === 'rank') g.rankSnap = ranking().map(r => r.id);
  }
  // R1 flexible: si Elias decide pasar al siguiente juego, los chismes que faltan se brincan
  function r1skip(s) {
    if (!s || s.round !== 'r1') return false;
    if (/^r1(read|q|res|rev)$/.test(s.type)) return g.r1.stop != null && s.i >= g.r1.stop;
    if (s.type === 'toma') { if (g.tomas[s.i] && g.tomas[s.i].list) return false; for (let q = s.from; q <= s.to; q++) if (g.r1.scored[q]) return false; return g.r1.stop != null && s.from >= g.r1.stop; }
    return false;
  }
  function go(idx, fromBack) {
    idx = Math.max(0, Math.min(plan.length - 1, idx));
    if (idx === g.stepIdx && !fromBack) return;
    leave(step());
    const dir = fromBack ? -1 : 1; let guard = 0;
    while (r1skip(plan[idx]) && guard++ < 300 && idx + dir >= 0 && idx + dir < plan.length) idx += dir;
    g.stepIdx = idx; g.paused = false;
    enter(step(), fromBack);
    if (step().type === 'dato' && !g.datos[step().i]) { const nx = idx + (fromBack ? -1 : 1); if (nx >= 0 && nx < plan.length) { g.stepIdx = nx; enter(step(), fromBack); } }
    save(); emit();
  }
  function onTimeout() {
    const st = step();
    if (!g.endsAt || g.timerFor !== st.id || Date.now() < g.endsAt || g.paused) return;
    g.endsAt = null;
    if (st.type === 'toma') { const T = g.tomas[st.i]; if (T && !(T.phase > 0)) { tomaSeal(T); save(); return emit(); } }
    // pasos que avanzan solos al acabar el tiempo
    if (['intro', 'r1q', 'r4q', 'r6bet', 'r5vote'].includes(st.type)) return go(g.stepIdx + 1);
    emit();
  }
  setInterval(() => { try { onTimeout(); } catch (e) { console.error('timeout', e); } }, 250);

  // si ya contestaron todos los presentes, el tiempo se recorta a 2 s
  // si ya contestaron TODOS los que están, el tiempo se acorta a 5 s (y se avisa en pantalla)
  function hurry() {
    const st = step(); if (!g.endsAt || g.endsAt - Date.now() < 5500) return;
    const act = active(); if (!act.length) return;
    const cnt = o => Object.keys(o || {}).filter(isActive).length;
    let n = 0, need = act.length;
    if (st.type === 'r1q') n = cnt(g.r1.ans[st.i]);
    else if (st.type === 'r4q') n = cnt(g.r4.ans[st.i]);
    else if (st.type === 'r5vote') n = cnt(g.r5.votes);
    else if (st.type === 'r6bet') { const D = g.r6.duels[st.i]; n = D ? cnt(D.bets) + D.ids.filter(isActive).length : 0; }
    else if (st.type === 'toma') { const t = g.tomas[st.i]; if (!t || !t.list.length) return; n = Object.keys(t.choice).length; need = t.list.length; }
    else return;
    if (n >= need) { g.endsAt = Date.now() + 5000; g.allIn = st.id; }
  }

  // ------------------------------------------------------------- bots de prueba
  const BOTN = ['Bot Pancho', 'Bot Lupita', 'Bot Chuy', 'Bot Mari', 'Bot Toño', 'Bot Conchita', 'Bot Beto', 'Bot Rosy', 'Bot Memo', 'Bot Paty', 'Bot Lalo', 'Bot Chela', 'Bot Pepe', 'Bot Nena', 'Bot Quique', 'Bot Tere', 'Bot Neto', 'Bot Vicky', 'Bot Fito', 'Bot Lola'];
  function addBots(n) {
    const cos = ['KRITECH', 'Shipsei', 'Studio Aroma', 'PilloBox', 'MT Logistics'];
    for (let k = 0; k < n; k++) {
      const id = 'bot' + Math.random().toString(36).slice(2, 7);
      db.people[id] = { id, token: 'bot-' + id, name: BOTN[k % BOTN.length] + (k >= BOTN.length ? ' ' + k : ''), nick: '', company: cos[k % cos.length], bot: true, createdAt: Date.now(), updatedAt: Date.now(),
        anecdotes: ['Soy un bot de prueba y una vez me desconecté en plena fiesta.'], consent: true, survey: ['Café', 'Pagar deudas', 'Tráfico', 'Música'], slug: id };
      g.checkin[id] = Date.now();
    }
    save(); if (ctx.onPeopleChange) ctx.onPeopleChange();
  }
  function removeBots() {
    Object.values(db.people).forEach(p => { if (p.bot) { delete db.people[p.id]; delete g.checkin[p.id]; } });
    save(); if (ctx.onPeopleChange) ctx.onPeopleChange();
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  setInterval(() => { try { botTick(); } catch (e) { console.error('bots', e); } }, 1200);
  function botTick() {
    const bots = people().filter(p => p.bot && isActive(p.id)); if (!bots.length) return;
    const st = step(); let changed = false;
    for (const b of bots) {
      if (Math.random() < .5) continue; const id = b.id;
      Object.entries(g.tomas).forEach(([k, t]) => { if (t.list.includes(id) && !t.choice[id]) { const v = pick(['trago', 'trago', 'reto', 'agua']); t.choice[id] = v; if (v === 'trago') g.drinks++; changed = true; } });
      Object.values(g.gifts).forEach(gf => { if (gf.to === id && !gf.seen) { gf.seen = true; g.drinks++; changed = true; } });
      if (st.type === 'r1q') { const Q = r1q(st.i); const a = g.r1.ans[st.i] = g.r1.ans[st.i] || {}; if (Q && !a[id]) { a[id] = Math.random() < .45 ? Q.author : pick(Q.opts); changed = true; } }
      if (st.type === 'r2pair' && !g.r2.found[id]) { g.r2.found[id] = true; changed = true; }
      if (st.type === 'r4q') { const p = C().r4[st.i]; const a = g.r4.ans[st.i] = g.r4.ans[st.i] || {}; if (p && !a[id]) { a[id] = Math.max(1, Math.round(p.price * Math.exp((Math.random() - .5) * 2.4))); changed = true; } }
      if (st.type === 'r4rev') { const gf = g.gifts[st.i]; if (gf && gf.from === id && !gf.to) { gf.to = pick(active().filter(x => x !== id)); changed = true; } }
      if (st.type === 'r5vote' && g.r5.teams && g.r5.votes[id] == null) { const mine = g.r5.teams.findIndex(t => t.ids.includes(id)); g.r5.votes[id] = pick(g.r5.teams.map((t, k) => k).filter(k => k !== mine)); changed = true; }
      if (st.type === 'r6bet') { const D = g.r6.duels[st.i]; if (D && !D.ids.includes(id) && !D.bets[id]) { D.bets[id] = pick(D.ids); changed = true; } }
      if (st.type === 'awvote') C().awards.forEach(a => { const v = g.aw.votes[a.id] = g.aw.votes[a.id] || {}; if (!v[id]) { v[id] = pick(active().filter(x => x !== id)); changed = true; } });
    }
    if (changed) { hurry(); save(); emit(); }
  }

  // ------------------------------------------------------------- vistas
  const pubPeople = () => people().map(publicPerson);
  function stepData(st, secret) {
    const d = {};
    switch (st.type) {
      case 'lobby': d.ids = active(); break;
      case 'dato': { const D = g.datos[st.i]; if (!D) { d.missing = true; break; } d.items = D.ids.slice(0, D.show).map(id => ({ id, text: String((P(id) || {}).fact || '').trim() })); d.n = D.ids.length; break; }
      case 'pedos': { d.top = pedosTop(); d.v = (g.pedos || {}).v || {}; break; }
      case 'r1read': case 'r1q': case 'r1res': case 'r1rev': {
        const Q = r1q(st.i); if (!Q) { d.missing = true; break; }
        d.text = Q.text; d.opts = Q.opts; d.n = C().r1.length;
        const ans = g.r1.ans[st.i] || {};
        d.answered = Object.keys(ans).length; d.total = active().length;
        if (st.type !== 'r1q') { d.counts = {}; Q.opts.forEach(o => d.counts[o] = 0); Object.values(ans).forEach(a => { if (d.counts[a] != null) d.counts[a]++; }); }
        if (st.type === 'r1rev' || secret) d.author = Q.author;
        if (st.type === 'r1rev') { const mv = (g.r1.more || {})[st.i] || {}; d.more = { mas: 0, sig: 0 }; Object.values(mv).forEach(v => d.more[v] != null && d.more[v]++); d.last = st.i >= C().r1.length - 1; }
        break;
      }
      case 'toma': { const t = g.tomas[st.i] || { list: [], choice: {} }; d.list = t.list; d.choice = t.choice; d.phase = t.phase || 0; break; }
      case 'retos': {
        const R = g.retos[st.i] || {}; d.ids = retoList(st.i); d.spin = R.spin; d.respins = R.respins || 0; d.retos = C().retos; d.retosCorto = C().retosCorto || []; break;
      }
      case 'rank': case 'podio': {
        const rk = ranking(); d.rank = rk.slice(0, 15); d.prev = g.rankSnap; d.round = st.i; d.rs = Object.fromEntries(Object.entries(g.rs[st.i] || {}).map(([k, v]) => [k, v * PTS])); break;
      }
      case 'r2pair': case 'r2talk': case 'r2spot': {
        d.pairs = g.r2.pairs; d.found = Object.keys(g.r2.found).length; d.guide = C().guide;
        if (st.type === 'r2spot') d.spot = g.r2.spot[st.i]; d.spots = g.r2.spot;
        break;
      }
      case 'r3teams': case 'r3m': {
        d.teams = g.r3.teams;
        if (st.type === 'r3m') {
          const M = r3match(st.i), b = C().r3[M.board] || { q: '—', answers: [] };
          if (g.r3.teams) r3ensureReps(M); r3fit(M, b.answers.length);
          d.match = { a: M.a, b: M.b, strikes: M.strikes, control: M.control, steal: M.steal, winner: M.winner, rev: M.rev, by: M.by, pts: r3points(M), phase: r3phase(M), fo: (M.fo && M.fo.order) || [], undo: (M.hist || []).length, fx: M.lastFx || null, reps: M.reps || {}, buzz: M.buzz || null, qShown: !!M.qShown };
          d.q = (M.qShown || M.control != null || secret) ? b.q : null; d.answers = b.answers.map((x, k) => (M.rev[k] || secret) ? { a: x.a, n: r3val(x), c: secret ? x.n : undefined } : { a: null, n: null });
          d.nAns = b.answers.length; d.final = st.i === 2;
        }
        break;
      }
      case 'r4q': case 'r4rev': {
        const prod = C().r4[st.i]; if (!prod) { d.missing = true; break; }
        d.prod = { id: prod.id, name: prod.name, desc: prod.desc, emoji: prod.emoji }; d.n = C().r4.length;
        const ans = g.r4.ans[st.i] || {}; d.answered = Object.keys(ans).length; d.total = active().length;
        if (st.type === 'r4rev' || secret) d.prod.price = prod.price;
        if (st.type === 'r4rev') { const rk = r4rank(st.i).filter(r => r.guess > 0); d.top = rk.slice(0, 3); d.worst = rk.length ? rk[rk.length - 1] : null; d.gift = g.gifts[st.i] || null; }
        break;
      }
      case 'r5teams': case 'r5prep': case 'r5pitch': case 'r5vote': case 'r5res': {
        d.teams = g.r5.teams; d.products = C().r5.slice(0, 5); d.roles = C().roles;
        if (st.type === 'r5vote' || st.type === 'r5res') { d.voted = Object.keys(g.r5.votes).length; d.total = active().length; }
        if (st.type === 'r5res') d.res = r5results();
        break;
      }
      case 'r6pick': case 'r6bet': case 'r6play': case 'r6res': {
        const D = g.r6.duels[st.i]; if (!D) break;
        d.duel = { ids: D.ids, winner: D.winner, ch: C().r6[D.ch] || null, n: st.i, out: D.out || [] };
        const counts = {}; D.ids.forEach(id => counts[id] = 0); Object.values(D.bets).forEach(b => { if (counts[b] != null) counts[b]++; });
        d.bets = counts; d.betTotal = Object.keys(D.bets).length;
        break;
      }
      case 'awvote': case 'aw': {
        d.awards = C().awards;
        if (st.type === 'aw') {
          const a = C().awards[st.i]; const v = g.aw.votes[a.id] || {}; const c = {};
          Object.values(v).forEach(t => c[t] = (c[t] || 0) + 1);
          d.award = a; d.top = Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id, n]) => ({ id, n }));
        } else { d.voted = Object.keys(Object.values(g.aw.votes).reduce((o, v) => Object.assign(o, v), {})).length; d.total = active().length; }
        break;
      }
      case 'raffle': { d.drawn = g.raffle.drawn; d.spin = g.raffle.spin; d.total = g.raffle.total || 0; const pz = prizesLeft(); d.next = g.raffle.next || pz[0] || ''; d.left = pz; d.nPrizes = (C().prizes || []).length; d.grand = !!d.next && d.next === (C().prizes || []).slice(-1)[0]; break; }
    }
    return d;
  }
  function pub(secret) {
    const st = step();
    return {
      now: Date.now(), idx: g.stepIdx, total: plan.length,
      step: { id: st.id, type: st.type, round: st.round, i: st.i }, rounds: ROUNDS,
      endsAt: g.endsAt, timerSecs: g.timerSecs, paused: g.paused, overlay: g.overlay, drinks: g.drinks,
      fx, music: db.settings.music, media: db.settings.media,
      allIn: g.allIn === step().id && !!g.endsAt,
      active: active().length, online: onlineCount(), chingones: db.settings.chingones || 45,
      gone: secret ? Object.keys(g.gone).filter(k => g.gone[k]) : undefined,
      d: stepData(st, secret),
    };
  }
  function mine(pid) {
    const st = step(), m = { id: pid, pts: g.scores[pid] || 0, gone: !!g.gone[pid] };
    const rk = ranking(); m.rank = rk.findIndex(r => r.id === pid) + 1; m.of = rk.length;
    m.tk = g.raffle.manual ? (g.raffle.manual[pid] || 0) : null;
    // toma pendiente de cualquier paso (la decisión se puede tomar aunque ya avanzó la pantalla)
    const pend = Object.entries(g.tomas).find(([k, t]) => t.list.includes(pid) && !t.choice[pid]);
    if (pend) m.toma = pend[0];
    if (st.type === 'toma') { const t = g.tomas[st.i]; if (t) { m.inToma = t.list.includes(pid); m.choice = t.choice[pid] || null; } }
    if (st.type.startsWith('r1')) { m.ans = (g.r1.ans[st.i] || {})[pid] || null; m.more = ((g.r1.more || {})[st.i] || {})[pid] || null; }
    if (st.type === 'retos') m.reto = retoList(st.i).includes(pid);
    if (st.type.startsWith('r2')) {
      const k = pairOf(pid); if (k >= 0) { const pr = g.r2.pairs[k]; m.pair = { k, others: pr.ids.filter(x => x !== pid), color: pr.color, emoji: pr.emoji }; }
      m.found = !!g.r2.found[pid];
      if (st.type === 'r2spot') { const s = g.r2.spot[st.i]; m.spotMe = !!(s && s.who === pid); m.spotPair = !!(s && g.r2.pairs[s.pair].ids.includes(pid)); }
    }
    if (st.type.startsWith('r3') && g.r3.teams) m.team = g.r3.teams.findIndex(t => t.ids.includes(pid));
    if (st.type.startsWith('r4')) {
      m.guess = (g.r4.ans[st.i] || {})[pid] || null;
      if (st.type === 'r4rev') { const rk = r4rank(st.i); m.place = rk.findIndex(r => r.id === pid) + 1; const gf = g.gifts[st.i]; m.canGift = !!(gf && gf.from === pid && !gf.to); }
    }
    const recv = Object.entries(g.gifts).find(([i, gf]) => gf.to === pid && !gf.seen);
    if (recv) m.giftFrom = { i: recv[0], from: recv[1].from };
    if (st.type.startsWith('r5') && g.r5.teams) { m.team = g.r5.teams.findIndex(t => t.ids.includes(pid)); if (m.team >= 0) m.role = g.r5.teams[m.team].roles[pid]; m.vote = g.r5.votes[pid] != null ? g.r5.votes[pid] : null; }
    if (st.type.startsWith('r6')) { const D = g.r6.duels[st.i]; if (D) { m.inDuel = D.ids.includes(pid); m.bet = D.bets[pid] || null; } }
    if (st.type === 'awvote') { m.aw = {}; Object.entries(g.aw.votes).forEach(([cat, v]) => { if (v[pid]) m.aw[cat] = v[pid]; }); }
    if (st.type === 'raffle' && g.raffle.tickets) { m.tickets = g.raffle.tickets[pid] || []; m.won = g.raffle.drawn.filter(x => x.pid === pid && (!g.raffle.spin || g.raffle.spin.num !== x.num)).length > 0; }
    return m;
  }

  // ------------------------------------------------------------- sockets
  const sockets = new Map(); // socket.id -> {role, pid}
  function onlineCount() { const s = new Set(); sockets.forEach(v => { if (v.role === 'player') s.add(v.pid); }); return s.size; }
  let emitTimer = null;
  function emit() {
    if (emitTimer) return;
    emitTimer = setTimeout(() => {
      emitTimer = null;
      const p = pub(false), ps = pub(true);
      const scrP = (step().type === 'lobby' || g.paused) ? Object.assign({}, p, { facts: shuffle(factPeople().map(x => ({ id: x.id, t: String(x.fact).trim() }))).slice(0, 30) }) : p;
      io.to('screen').emit('state', scrP);
      io.to('ctl').emit('state', Object.assign(ps, { plan: plan.map(s => ({ id: s.id, type: s.type, round: s.round })), online: onlineCount() }));
      const pp = Object.assign({}, p, { fx: undefined, music: undefined, media: undefined });
      sockets.forEach((v, sid) => { if (v.role === 'player') { const s = io.sockets.sockets.get(sid); if (s) s.emit('state', Object.assign({}, pp, { me: mine(v.pid) })); } });
    }, 60);
  }
  ctx.onPeopleChange = () => { io.emit('roster', pubPeople()); emit(); };

  io.on('connection', socket => {
    socket.on('hello', (a, cb) => {
      a = a || {};
      let role = null, pid = null;
      if (a.role === 'player') { const p = ctx.byToken(a.token); if (p) { role = 'player'; pid = p.id; } }
      else if (a.role === 'screen') role = 'screen';
      else if (a.role === 'ctl' && (a.key === ADMIN_KEY || a.key === HOST_KEY)) role = a.key === ADMIN_KEY ? 'admin' : 'host';
      if (!role) return cb && cb({ ok: false });
      sockets.set(socket.id, { role, pid });
      if (role === 'player') {
        socket.join('players');
        if (!g.checkin[pid]) g.checkin[pid] = Date.now();
        placeLate(pid); save();
      } else socket.join(role === 'screen' ? 'screen' : 'ctl');
      cb && cb({ ok: true, role, pid, people: pubPeople(), now: Date.now() });
      emit();
    });
    socket.on('disconnect', () => { sockets.delete(socket.id); emit(); });
    socket.on('ping2', (t, cb) => cb && cb(Date.now()));

    // ---------------- acciones de jugador
    socket.on('act', (a, cb) => { try { playerAct(socket, a, cb); } catch (e) { console.error('act', e); cb && cb({ ok: false }); } });
    function playerAct(socket, a, cb) {
      const who = sockets.get(socket.id); if (!who || who.role !== 'player') return;
      const pid = who.pid, st = step(), ok = r => cb && cb(r || { ok: true });
      if (g.gone[pid]) g.gone[pid] = false;
      const open = !g.endsAt || Date.now() < g.endsAt + 1500;
      switch (a && a.t) {
        case 'answer':
          if (st.type === 'r1q' && st.i === a.i && open) { const Q = r1q(st.i); if (Q && Q.opts.includes(a.v)) { (g.r1.ans[st.i] = g.r1.ans[st.i] || {})[pid] = a.v; } }
          break;
        case 'found': if (st.type === 'r2pair') g.r2.found[pid] = true; break;
        case 'more': if (st.type === 'r1rev' && (a.v === 'mas' || a.v === 'sig')) { g.r1.more = g.r1.more || {}; (g.r1.more[st.i] = g.r1.more[st.i] || {})[pid] = a.v; } break;
        case 'buzz': {
          const M = st.type === 'r3m' && g.r3.m[st.i];
          if (M && !M.buzz && M.control == null && M.reps) { const team = [M.a, M.b].find(k => M.reps[k] === pid); if (team != null) { M.buzz = { pid, team, at: Date.now() }; fx = { n: 'correcto', at: Date.now() }; } }
          break;
        }
        case 'guess':
          if (st.type === 'r4q' && st.i === a.i && open) { const v = Math.round(+a.v); if (v > 0 && v < 1e9) (g.r4.ans[st.i] = g.r4.ans[st.i] || {})[pid] = v; }
          break;
        case 'gift': {
          const gf = g.gifts[a.i]; if (gf && gf.from === pid && !gf.to && P(a.to) && a.to !== pid) { gf.to = a.to; }
          break;
        }
        case 'giftSeen': { const gf = g.gifts[a.i]; if (gf && gf.to === pid && !gf.seen) { gf.seen = true; g.drinks++; } break; }
        case 'toma': {
          const t = g.tomas[a.k]; if (t && t.list.includes(pid) && !t.choice[pid] && ['trago', 'reto', 'agua'].includes(a.v)) { t.choice[pid] = a.v; if (a.v === 'trago') g.drinks++; }
          break;
        }
        case 'vote': if (st.type === 'r5vote' && open && g.r5.teams && g.r5.teams[a.v] && !g.r5.teams[a.v].ids.includes(pid)) g.r5.votes[pid] = a.v; break;
        case 'bet': { const D = g.r6.duels[st.i]; if (st.type === 'r6bet' && open && D && D.ids.includes(a.v) && !D.ids.includes(pid)) D.bets[pid] = a.v; break; }
        case 'aw': if (st.type === 'awvote' && C().awards.find(x => x.id === a.cat) && P(a.v) && a.v !== pid) (g.aw.votes[a.cat] = g.aw.votes[a.cat] || {})[pid] = a.v; break;
      }
      hurry();
      save(); emit(); ok();
    }

    // ---------------- controles (Elias y admin)
    socket.on('ctl', (a, cb) => {
      const who = sockets.get(socket.id); if (!who || (who.role !== 'admin' && who.role !== 'host')) return cb && cb({ ok: false });
      const isAdmin = who.role === 'admin' || who.role === 'host', st = step();
      const done = r => { save(); emit(); cb && cb(r || { ok: true }); };
      try {
        switch (a && a.t) {
          case 'next': {
            // en "¡A tomar!" primero van las rondas: 1) los que toman, 2) los del vaso de agua
            if (st.type === 'toma') { const T = g.tomas[st.i]; if (T) tomaSeal(T); const nx = T && tomaNext(T); if (nx) { tomaPhase(T, nx); return done(); } }
            if (st.type === 'dato') { const D = g.datos[st.i]; if (D && D.show < D.ids.length) { D.show++; fx = { n: 'pop', at: Date.now() }; return done(); } }
            return go(g.stepIdx + 1), done();
          }
          case 'prev': {
            if (st.type === 'toma') { const T = g.tomas[st.i]; if (T && T.phase > 0) { T.phase = T.phase === 2 && T.list.some(id => (T.choice[id] || 'reto') === 'trago') ? 1 : 0; setTimer(0); return done(); } }
            return go(g.stepIdx - 1, true), done();
          }
          case 'tomaPhase': { const T = g.tomas[st.i]; if (st.type === 'toma' && T && [1, 2].includes(a.v)) tomaPhase(T, a.v); return done(); }
          case 'goto': { const k = typeof a.v === 'number' ? a.v : plan.findIndex(s => s.id === a.v); if (k >= 0) go(k, true); return done(); }
          case 'pause': g.paused = !g.paused; if (g.paused && g.endsAt) { g.pausedLeft = g.endsAt - Date.now(); g.endsAt = null; } else if (!g.paused && g.pausedLeft) { g.endsAt = Date.now() + g.pausedLeft; g.pausedLeft = null; } return done();
          case 'salud': g.overlay = { t: 'salud', at: Date.now() }; g.drinks += active().length; return done();
          case 'overlayOff': g.overlay = null; return done();
          case 'sfx': fx = { n: String(a.v || '').slice(0, 80), at: Date.now() }; emit(); return cb && cb({ ok: true });
          case 'music': {
            const M = db.settings.music, n = (db.settings.media.music || []).length;
            if (a.v === 'toggle') M.on = !M.on;
            else if (a.v === 'play') M.on = true;
            else if (a.v === 'pause') M.on = false;
            else if (a.v === 'next' && n) { M.idx = (M.idx + 1) % n; M.on = true; M.skip = Date.now(); }
            else if (a.v === 'prev' && n) { M.idx = (M.idx - 1 + n) % n; M.on = true; M.skip = Date.now(); }
            else if (a.v === 'track' && n) { M.idx = Math.max(0, Math.min(n - 1, +a.i || 0)); M.on = true; M.mode = 'manual'; }
            else if (a.v === 'auto') { M.mode = 'auto'; M.on = true; }
            else if (a.v === 'oneshot') { M.oneshot = { file: String(a.file || ''), role: String(a.role || ''), at: Date.now() }; }
            else if (a.v === 'vol') M.vol = Math.max(0, Math.min(1, +a.vol || 0));
            M.at = Date.now(); return done();
          }
          case 'timer': if (a.v === 'stop') setTimer(0); else if (a.v === 'add') { g.endsAt = (g.endsAt || Date.now()) + 30000; g.timerFor = st.id; } else setTimer(+a.v || g.timerSecs || 30); return done();
          case 'spin': {
            const R = g.retos[st.i]; if (st.type !== 'retos' || !R) return done();
            if (R.spin && !a.re) return done();
            if (a.re) { if (R.respins >= 1 && !isAdmin) return done({ ok: false, msg: 'Ya se usó el cambio' }); R.respins++; }
            const nR = Math.min(9, C().retos.length); let idx = Math.floor(Math.random() * nR); if (R.spin && idx === R.spin.idx) idx = (idx + 1) % nR;
            R.spin = { idx, at: Date.now() }; return done();
          }
          case 'r2ok': { const s = g.r2.spot[st.i]; if (st.type === 'r2spot' && s) { fx = { n: a.v === true ? 'atino' : 'perdiste', at: Date.now() }; if (s.ok === true && a.v !== true) g.r2.pairs[s.pair].ids.forEach(id => award('r2', id, -3)); if (a.v === true && s.ok !== true) g.r2.pairs[s.pair].ids.forEach(id => award('r2', id, 3)); s.ok = a.v; } return done(); }
          case 'r2reroll': if (st.type === 'r2spot') pickSpot(st.i, true); return done();
          case 'r2repair': makePairs(); return done();
          case 'r3': {
            if (st.type !== 'r3m') return done(); const M = r3match(st.i); r3fit(M, ((C().r3[M.board] || {}).answers || []).length);
            const mi = st.i, now = Date.now();
            if (['first', 'fo', 'ans', 'miss'].includes(a.v)) r3snap(M);
            if (a.v === 'undo') {
              const h = (M.hist || []).pop(); if (h) { const S0 = JSON.parse(h); r3pay(M, mi, -1); R3SNAP.forEach(k => M[k] = S0[k]); r3pay(M, mi, 1); M.lastFx = null; }
              return done();
            }
            if (a.v === 'first') { if (M.control == null && M.winner == null && (a.team === M.a || a.team === M.b)) { r3ensureReps(M); M.buzz = { pid: M.reps[a.team], team: a.team, at: now, manual: true }; M.qShown = true; } return done(); }
            if (a.v === 'fo') {   // cara a cara: qué contestó el que va (k = respuesta, -1 = no está)
              if (M.control != null || M.winner != null) return done();
              M.qShown = true; M.fo = M.fo && M.fo.order ? M.fo : { order: [] }; const O = M.fo.order;
              const team = O.length === 0 ? (M.buzz ? M.buzz.team : a.team) : r3other(M, O[0].team);
              if (team !== M.a && team !== M.b) return done({ ok: false, msg: '¿Quién contestó primero?' });
              const k = Number.isInteger(a.k) && a.k >= 0 && a.k < M.rev.length && !M.rev[a.k] ? a.k : -1;
              if (k >= 0) { M.rev[k] = true; M.lastFx = { t: 'ding', at: now }; } else M.lastFx = { t: 'x', at: now, n: 1 };
              O.push({ team, k }); let win = null;
              if (O.length === 1 && k === 0) win = team;
              else if (O.length === 2) { const [x, y] = O; if (x.k < 0 && y.k < 0) { M.fo = { order: [] }; M.buzz = null; } else win = (y.k >= 0 && (x.k < 0 || y.k < x.k)) ? y.team : x.team; }
              if (win != null) { M.control = win; O.forEach(o => { if (o.k >= 0) M.by[o.k] = win; }); fx = { n: 'correcto', at: now }; if (M.rev.every(Boolean)) r3win(M, mi, win); }
              return done();
            }
            if (a.v === 'ans') {   // le atinaron a la respuesta k (equipo con control, o robo)
              const k = a.k; if (M.control == null || M.winner != null || !(k >= 0 && k < M.rev.length) || M.rev[k]) return done();
              M.rev[k] = true; M.lastFx = { t: 'ding', at: now };
              if (M.strikes >= 3) { const o = r3other(M, M.control); M.steal = 'ok'; M.by[k] = o; M.by = M.by.map(b => b != null ? o : b); r3win(M, mi, o); }
              else { M.by[k] = M.control; if (M.rev.every(Boolean)) r3win(M, mi, M.control); }
              return done();
            }
            if (a.v === 'miss') {
              if (M.control == null || M.winner != null) return done();
              if (M.strikes >= 3) { M.steal = 'fail'; M.lastFx = { t: 'x', at: now, n: 1 }; r3win(M, mi, M.control); }
              else { M.strikes++; M.lastFx = { t: 'x', at: now, n: M.strikes }; }
              return done();
            }
            if (a.v === 'reveal') { if (!M.rev[a.k]) { M.rev[a.k] = true; M.by[a.k] = M.steal === 'ok' ? (M.control === M.a ? M.b : M.a) : M.control; } else { M.rev[a.k] = false; M.by[a.k] = null; } M.lastFx = { t: 'ding', at: Date.now() }; }
            else if (a.v === 'strike') { M.strikes = Math.min(3, M.strikes + 1); M.lastFx = { t: 'x', at: Date.now(), n: M.strikes }; }
            else if (a.v === 'unstrike') M.strikes = Math.max(0, M.strikes - 1);
            else if (a.v === 'control') { r3snap(M); M.control = a.team; M.qShown = true; }
            else if (a.v === 'steal') {
              M.steal = a.ok ? 'ok' : 'fail'; fx = { n: a.ok ? 'correcto' : 'trombon', at: Date.now() };
              if (a.ok) { const other = M.control === M.a ? M.b : M.a; M.by = M.by.map(b => b != null ? other : b); }
            }
            else if (a.v === 'revealAll') { M.rev = M.rev.map(() => true); }
            else if (a.v === 'winner') {
              r3snap(M); r3win(M, st.i, a.team);
            }
            else if (a.v === 'reteams') { g.r3.teams = makeTeams(4, C().teamNames3); g.r3.m = []; }
            else if (a.v === 'showq') { M.qShown = true; fx = { n: 'revelar', at: Date.now() }; }
            else if (a.v === 'rebuzz') { r3snap(M); M.buzz = null; M.fo = { order: [] }; }
            else if (a.v === 'rep' && [M.a, M.b].includes(a.team)) { const T = g.r3.teams[a.team]; M.reps[a.team] = a.pid && T.ids.includes(a.pid) ? a.pid : r3rep(M, a.team, M.reps[a.team]); if (M.buzz && M.buzz.team === a.team) M.buzz = null; }
            return done();
          }
          case 'r5reteams': g.r5.teams = null; g.r5.votes = {}; g.r5.done = false; enter({ type: 'r5teams' }); return done();
          case 'r6win': { const D = g.r6.duels[st.i]; if (D && D.ids.includes(a.v)) { D.winner = a.v; D.auto = false; setTimer(0); fx = { n: 'ganador', at: Date.now() }; } return done(); }
          case 'r6out': {   // eliminatoria: el que repite / tarda / pierde queda fuera; el último en pie gana solo
            const D = g.r6.duels[st.i]; if (!D || !D.ids.includes(a.v) || !['r6play', 'r6res'].includes(st.type)) return done();
            D.out = D.out || []; const was = D.out.includes(a.v);
            if (was) { D.out = D.out.filter(x => x !== a.v); if (D.auto) { D.winner = null; D.auto = false; } }
            else { if (D.winner && !D.auto) return done(); D.out.push(a.v); fx = { n: 'incorrecto', at: Date.now() }; }
            const rem = D.ids.filter(x => !D.out.includes(x));
            if (rem.length === 1 && !D.winner) { D.winner = rem[0]; D.auto = true; setTimer(0); fx = { n: 'ganador', at: Date.now() }; }
            return done();
          }
          case 'pedo': { if (st.type === 'pedos' && P(a.id)) { g.pedos = g.pedos || { v: {} }; if (g.pedos.v[a.id] === a.v) delete g.pedos.v[a.id]; else { g.pedos.v[a.id] = a.v; fx = { n: a.v === 'si' ? 'despedido' : 'trombon', at: Date.now() }; } } return done(); }
          case 'r1stop': { if (st.round === 'r1' && /^r1/.test(st.type)) { g.r1.stop = st.i + 1; go(g.stepIdx + 1); return done(); } return done(); }
          case 'r1go': { g.r1.stop = null; return done(); }
          case 'r6swap': {
            const D = g.r6.duels[st.i]; if (!['r6pick', 'r6bet'].includes(st.type) || !D || !D.ids.includes(a.pid)) return done();
            const taken = new Set(); g.r6.duels.forEach(x => x && x.ids.forEach(id => taken.add(id)));
            let pool = shuffle(active().filter(id => !taken.has(id) && !g.r6.onstage[id])); if (!pool.length) pool = shuffle(active().filter(id => !taken.has(id)));
            if (!pool.length) return done({ ok: false, msg: 'No hay a quién más elegir' });
            D.ids[D.ids.indexOf(a.pid)] = pool[0]; delete D.bets[a.pid]; Object.keys(D.bets).forEach(k => { if (D.bets[k] === a.pid) delete D.bets[k]; });
            return done();
          }
          case 'r6reroll': { if (['r6pick', 'r6bet'].includes(st.type)) { pickDuel(st.i); } return done(); }
          case 'draw': {
            if (st.type !== 'raffle') return done();
            if (!g.raffle.tickets) makeTickets();
            const won = new Set(g.raffle.drawn.map(x => x.pid));
            const pool = []; Object.entries(g.raffle.tickets).forEach(([id, ns]) => { if (!won.has(id)) ns.forEach(n => pool.push({ n, id })); });
            if (!pool.length) return done({ ok: false, msg: 'Ya no hay boletos' });
            const w = pool[Math.floor(Math.random() * pool.length)];
            g.raffle.spin = { num: w.n, pid: w.id, at: Date.now() };
            g.raffle.drawn.push({ num: w.n, pid: w.id, at: Date.now(), prize: String(a.prize || g.raffle.next || prizesLeft()[0] || '').slice(0, 80) }); g.raffle.next = '';
            return done();
          }
          case 'prizeNext': if (st.type === 'raffle') { g.raffle.next = String(a.v || '').slice(0, 80); if (g.raffle.next && g.raffle.spin && Date.now() - g.raffle.spin.at > 4000) g.raffle.spin = null; } return done();
          case 'nocomp': if (isAdmin && P(a.pid)) { P(a.pid).noComp = !!a.v; save(); if (ctx.onPeopleChange) ctx.onPeopleChange(); } return done();
          case 'undraw': if (isAdmin) { g.raffle.drawn.pop(); g.raffle.spin = null; } return done();
          // ------- solo admin
          case 'score': if (isAdmin && P(a.pid)) award(a.round || 'admin', a.pid, +a.v || 0); return done();
          case 'gone': if (isAdmin && P(a.pid)) { g.gone[a.pid] = !!a.v; if (!a.v) { g.checkin[a.pid] = g.checkin[a.pid] || Date.now(); placeLate(a.pid); } } return done();
          case 'checkin': if (isAdmin && P(a.pid)) { if (a.v) g.checkin[a.pid] = Date.now(); else delete g.checkin[a.pid]; } return done();
          case 'drinks': if (isAdmin) g.drinks = Math.max(0, g.drinks + (+a.v || 0)); return done();
          case 'resetRound': if (isAdmin) { resetRound(a.v); if (st.round === a.v) enter(st, true); } return done();
          case 'resetGame': if (isAdmin && a.confirm === 'BORRAR') { fresh(); if (C().r1auto) { C().r1 = []; C().r1auto = false; } if (C().r3auto) { C().r3 = []; C().r3auto = false; } buildPlan(); } return done();
          case 'bots': if (isAdmin) { if (a.v > 0) addBots(Math.min(+a.v, 60)); else removeBots(); } return done();
          case 'regen': if (isAdmin) { if (a.v === 'r1') genR1(); if (a.v === 'r3') genR3(); buildPlan(); } return done();
        }
      } catch (e) { console.error(e); return cb && cb({ ok: false, msg: e.message }); }
      done();
    });
  });
  function resetRound(r) {
    if (g.rs[r]) { Object.entries(g.rs[r]).forEach(([id, n]) => g.scores[id] = (g.scores[id] || 0) - n); delete g.rs[r]; }
    Object.keys(g.tomas).forEach(k => { if (g.tomas[k].round === r) delete g.tomas[k]; }); delete g.retos[r];
    if (r === 'r1') g.r1 = { ans: {}, scored: {} };
    if (r === 'r2') g.r2 = { pairs: null, found: {}, spot: [] };
    if (r === 'r3') g.r3 = { teams: null, m: [] };
    if (r === 'r4') { g.r4 = { ans: {}, scored: {} }; g.gifts = {}; }
    if (r === 'r5') g.r5 = { teams: null, votes: {}, done: false };
    if (r === 'r6') g.r6 = { duels: [], onstage: {} };
    if (r === 'fin') { g.aw = { votes: {} }; g.raffle = { tickets: null, drawn: [], spin: null }; }
  }

  return {
    content: () => db.content,
    setContent(c) { Object.keys(c).forEach(k => { if (k in DEFAULTS) { db.content[k] = c[k]; if (k === 'r1') db.content.r1auto = false; if (k === 'r3') db.content.r3auto = false; } }); buildPlan(); save(); emit(); },
    genR1() { genR1(); buildPlan(); emit(); }, genR3() { genR3(); emit(); }, r3raw,
    state: () => pub(true), plan: () => plan, emit,
    tickets: () => g.raffle.manual || null,
    setTickets(map) {
      const clean = {}; Object.entries(map || {}).forEach(([id, n]) => { n = Math.max(0, Math.min(99, parseInt(n) || 0)); if (P(id) && n) clean[id] = n; });
      g.raffle.manual = Object.keys(clean).length ? clean : null;
      if (g.raffle.tickets) { g.raffle.tickets = null; makeTickets(); }
      save(); emit(); return g.raffle.manual;
    },
  };
};
