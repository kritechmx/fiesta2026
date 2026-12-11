// Simulador: 45 jugadores + admin juegan la fiesta completa contra el servidor.
// Uso: node tools/sim.js http://localhost:3111 test [personas.json] [--stop-at=<id>] [--slow]
const { io } = require('socket.io-client');
const fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:3111';
const KEY = process.argv[3] || 'test';
const PEOPLE = process.argv[4] && !process.argv[4].startsWith('--') ? JSON.parse(fs.readFileSync(process.argv[4])) : [];
const STOP = (process.argv.find(a => a.startsWith('--stop-at=')) || '').split('=')[1];
const SLOW = process.argv.includes('--slow');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const ANEC = ['Me quedé dormido en el cine y desperté en la función siguiente.', 'Llegué a una boda equivocada y me quedé hasta el vals.', 'Gané una apuesta comiéndome 30 tacos al pastor.', 'Me encerré en el baño de un avión y tuvieron que abrir desde afuera.', 'Compré un caballo en una subasta por accidente.', 'Me confundieron con un actor de telenovela en el aeropuerto.'];
const SURV = [['Café', 'Cafe', 'Impresora', 'Computadora', 'Clips', 'Plumas'], ['Pagar deudas', 'Comer rico', 'Ahorrar', 'Ir de fiesta', 'Pagar renta'], ['Tráfico', 'Trafico', 'La alarma', 'El metro', 'Me dormí'], ['Música', 'Alcohol', 'Amigos', 'Comida', 'Baile']];

(async () => {
  let t0 = Date.now();
  // 1) registrar
  const tokens = [];
  for (const [i, p] of PEOPLE.entries()) {
    const body = { name: p.name, nick: '', company: p.company, photo: p.photo, anecdotes: [rnd(ANEC)], consent: true, fact: 'Dato ' + i, survey: SURV.map(rnd), pin: '1234' };
    const r = await fetch(BASE + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
    tokens.push(r.token);
  }
  if (!tokens.length) { const ppl = await fetch(BASE + '/api/admin/people', { headers: { 'x-admin-key': KEY } }).then(r => r.json()); ppl.people.forEach(p => tokens.push(p.token)); }
  console.log('registrados', tokens.length, 'en', Date.now() - t0, 'ms');

  // 2) conectar
  let bytes = 0, msgs = 0;
  const players = tokens.map(token => {
    const s = io(BASE, { transports: ['websocket'], forceNew: true });
    const P = { s, st: null };
    s.on('connect', () => s.emit('hello', { role: 'player', token }, r => { P.id = r.pid; }));
    s.on('state', st => { P.st = st; bytes += JSON.stringify(st).length; msgs++; });
    return P;
  });
  const admin = io(BASE, { transports: ['websocket'], forceNew: true });
  let A = null; admin.on('state', st => A = st);
  await new Promise(r => admin.on('connect', () => admin.emit('hello', { role: 'ctl', key: KEY }, r)));
  await sleep(1500);
  const ctl = a => new Promise(r => admin.emit('ctl', a, r));
  const act = (P, a) => new Promise(r => P.s.emit('act', a, r));
  console.log('conectados', players.filter(p => p.id).length);

  // 3) jugar
  const lat = [];
  while (true) {
    const st = A; if (!st) { await sleep(100); continue; }
    const t = st.step.type, d = st.d, id = st.step.id;
    if (STOP && id === STOP) { console.log('alto en', id); break; }
    const actors = players.filter(p => p.st && p.id);
    const each = async fn => Promise.all(actors.map(async P => { if (Math.random() < 0.08) return; const t1 = Date.now(); await fn(P); lat.push(Date.now() - t1); }));
    // los jugadores contestan tomas pendientes siempre
    await Promise.all(actors.map(P => P.st.me && P.st.me.toma ? act(P, { t: 'toma', k: P.st.me.toma, v: rnd(['trago', 'trago', 'reto', 'agua']) }) : null));
    await Promise.all(actors.map(P => P.st.me && P.st.me.giftFrom ? act(P, { t: 'giftSeen', i: P.st.me.giftFrom.i }) : null));
    switch (t) {
      case 'r1q': await each(P => act(P, { t: 'answer', i: st.step.i, v: Math.random() < .5 ? d.opts[0] : rnd(d.opts) })); break;
      case 'r2pair': await each(P => act(P, { t: 'found' })); break;
      case 'r2spot': await ctl({ t: 'r2ok', v: Math.random() < .5 }); break;
      case 'r3m': {
        const M = d.match; await ctl({ t: 'r3', v: 'control', team: M.a });
        await ctl({ t: 'r3', v: 'reveal', k: 0 }); await ctl({ t: 'r3', v: 'strike' }); await ctl({ t: 'r3', v: 'reveal', k: 2 });
        await ctl({ t: 'r3', v: 'strike' }); await ctl({ t: 'r3', v: 'strike' }); await ctl({ t: 'r3', v: 'steal', ok: Math.random() < .5 });
        await sleep(100); const pts = A.d.match.pts; await ctl({ t: 'r3', v: 'winner', team: (pts[M.a] || 0) >= (pts[M.b] || 0) ? M.a : M.b }); break;
      }
      case 'r4q': await each(P => act(P, { t: 'guess', i: st.step.i, v: Math.round(Math.exp(Math.log(1000) + (Math.random() - .5) * 8)) })); break;
      case 'r4rev': await Promise.all(actors.map(P => P.st.me.canGift ? act(P, { t: 'gift', i: st.step.i, to: rnd(actors).id }) : null)); break;
      case 'r5vote': await each(P => { const k = rnd([0, 1, 2, 3, 4].filter(x => x !== P.st.me.team)); return act(P, { t: 'vote', v: k }); }); break;
      case 'r6bet': await each(P => P.st.me.inDuel ? null : act(P, { t: 'bet', v: rnd(d.duel.ids) })); break;
      case 'r6play': await ctl({ t: 'r6win', v: rnd(d.duel.ids) }); break;
      case 'retos': await ctl({ t: 'spin' }); await ctl({ t: 'spin', re: true }); break;
      case 'awvote': for (const a of d.awards) await each(P => act(P, { t: 'aw', cat: a.id, v: rnd(actors).id })); break;
      case 'raffle': for (let k = 0; k < 5; k++) await ctl({ t: 'draw', prize: 'Premio ' + (k + 1) }); break;
    }
    if (t === 'lobby') await ctl({ t: 'salud' });
    await sleep(SLOW ? 900 : 120);
    if (t === 'end') break;
    const before = st.idx;
    await ctl({ t: 'next' });
    for (let k = 0; k < 40 && A.idx === before; k++) await sleep(25);
  }
  await sleep(500);
  const r = await fetch(BASE + '/api/admin/backup', { headers: { 'x-admin-key': KEY } }).then(r => r.json());
  const g = r.game;
  const scores = Object.values(g.scores).sort((a, b) => b - a);
  lat.sort((a, b) => a - b);
  console.log('pasos', A.total, '· tragos', g.drinks, '· puntos top', scores.slice(0, 5).join(','), '· min', scores[scores.length - 1]);
  console.log('boletos', g.raffle.total, '· sorteados', g.raffle.drawn.length, '· rondas', Object.keys(g.rs).join(','));
  console.log('latencia acciones ms p50', lat[Math.floor(lat.length / 2)], 'p95', lat[Math.floor(lat.length * .95)], 'max', lat[lat.length - 1]);
  console.log('mensajes a jugadores', msgs, '· promedio', Math.round(bytes / Math.max(1, msgs)), 'bytes', '· tiempo total', Math.round((Date.now() - t0) / 1000), 's');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
