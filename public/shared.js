// Utilidades compartidas: conexión, reloj sincronizado, personas, sonidos y fondo dinámico
(function () {
  const S = window.S = {};
  S.$ = s => document.querySelector(s);
  S.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  S.people = {};
  S.offset = 0;
  S.now = () => Date.now() + S.offset;
  S.left = endsAt => endsAt ? Math.max(0, Math.ceil((endsAt - S.now()) / 1000)) : null;
  S.fmt = s => s == null ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  S.money = n => '$' + Math.round(n).toLocaleString('es-MX');
  S.P = id => S.people[id] || { id, name: '¿?', nick: '', company: '', photo: null };
  S.nm = id => { const p = S.P(id); return p.nick || (p.name || '').split(' ')[0]; };
  S.face = (id, cls = '') => { const p = S.P(id); return p.photo ? `<img class="face ${cls}" src="${S.esc(p.photo)}" alt="" loading="lazy">` : `<span class="face ph ${cls}">${S.esc((p.name || '?')[0])}</span>`; };
  S.CO = { 'KRITECH': '#22e6ff', 'Shipsei': '#7dff5a', 'Studio Aroma': '#d27bff', 'PilloBox': '#ffd83d', 'MT Logistics': '#ff8a1f' };
  // imagen de GPT con respaldo de emoji si todavía no existe el archivo
  S.img = (src, emoji, style = '', cls = 'gimg') => `<img class="${cls}" src="${src}" style="${style}" alt="" onerror="this.outerHTML='<span class=&quot;${cls} emo&quot; style=&quot;${style}&quot;>${emoji || ''}</span>'">`;
  S.cp = (e) => [...(e || '')].map(c => c.codePointAt(0).toString(16)).filter(h => h !== 'fe0f').join('-');
  S.duelImg = (ch, style) => ch ? S.img(`/assets/duel-${ch.id}.webp`, ch.emoji, style) : '';
  S.awImg = (a, style) => a ? S.img(`/assets/aw-${a.id}.webp`, a.emoji, style) : '';
  S.pairImg = (e, style) => S.img(`/assets/pair-${S.cp(e)}.webp`, e, style);
  { const im = new Image(); im.onload = () => document.documentElement.classList.add('has-av'); im.src = '/assets/avatar.webp'; }
  S.COLOGO = { 'KRITECH': 'kritech', 'Shipsei': 'shipsei', 'Studio Aroma': 'studioaroma', 'PilloBox': 'pillobox', 'MT Logistics': 'mtlogistics' };

  // ---------- conexión con reconexión automática ----------
  S.connect = (hello, onState, onReady) => {
    const socket = io({ transports: ['websocket', 'polling'], reconnectionDelay: 500, reconnectionDelayMax: 3000 });
    S.socket = socket;
    const sync = () => { const t0 = Date.now(); socket.emit('ping2', t0, srv => { const t1 = Date.now(); S.offset = srv - (t0 + t1) / 2; }); };
    const sayHello = () => socket.emit('hello', hello(), r => {
      if (!r || !r.ok) { onReady && onReady(r); return; }
      (r.people || []).forEach(p => S.people[p.id] = p);
      S.offset = r.now - Date.now();
      sync(); onReady && onReady(r);
    });
    socket.on('connect', () => { document.body.classList.remove('offline'); sayHello(); });
    // al regresar de una llamada / bloquear el cel / cambiar de app: el socket puede quedar "zombie".
    // Lo probamos y si no contesta, reconectamos y pedimos el estado de nuevo.
    let hiddenAt = 0, reviving = false;
    const revive = () => {
      if (document.hidden || reviving) return; reviving = true; setTimeout(() => reviving = false, 1500);
      if (!socket.connected) { socket.connect(); return; }
      const long = hiddenAt && Date.now() - hiddenAt > 8000; hiddenAt = 0;
      if (long) { socket.disconnect(); socket.connect(); return; }
      socket.timeout(2500).emit('ping2', Date.now(), (err) => { if (err) { document.body.classList.add('offline'); socket.disconnect(); socket.connect(); } else sayHello(); });
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else revive(); });
    window.addEventListener('pageshow', revive); window.addEventListener('focus', revive); window.addEventListener('online', revive);
    setInterval(() => { if (!document.hidden && !socket.connected) socket.connect(); }, 5000);
    socket.on('disconnect', () => document.body.classList.add('offline'));
    socket.on('roster', list => { S.people = {}; list.forEach(p => S.people[p.id] = p); });
    socket.on('state', st => { S.st = st; onState(st); });
    setInterval(sync, 30000);
    return socket;
  };
  S.act = (a) => new Promise(res => S.socket.timeout(5000).emit('act', a, (err, r) => res(err ? { ok: false } : r)));
  S.ctl = (a) => new Promise(res => S.socket.timeout(5000).emit('ctl', a, (err, r) => res(err ? { ok: false, msg: 'Sin conexión' } : r)));

  // ---------- fondo dinámico (ligero: sin blur, solo transform/opacity) ----------
  S.bg = (opts = {}) => {
    const el = document.createElement('div'); el.className = 'bgfx'; document.body.prepend(el);
    const ic = ['cerveza', 'estrella', 'brindis', 'corona', 'fuego', 'micro', 'boleto', 'trofeo', 'diana'];
    const cols = ['#ffc400', '#fff', '#ff2bb0', '#2fd4ff', '#ffc400', '#fff'];
    let h = '';
    const ns = opts.sparks ?? 22, nf = 0;
    for (let i = 0; i < ns; i++) h += `<i class="spark" style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;--c:${cols[i % 6]};--d:${2 + Math.random() * 3}s;animation-delay:${-Math.random() * 5}s"></i>`;
    for (let i = 0; i < nf; i++) h += `<img class="fly" src="/assets/ic-${ic[i % ic.length]}.webp" style="left:${5 + Math.random() * 85}%;--s:${38 + Math.random() * 34}px;--d:${20 + Math.random() * 16}s;--r:${(Math.random() > .5 ? 1 : -1) * (90 + Math.random() * 200)}deg;animation-delay:${-Math.random() * 30}s" alt="">`;
    el.innerHTML = h;
  };

  // ---------- audio: efectos (archivos en /sfx) + música de fondo con "ducking" ----------
  let ac = null, master = null, sfxBus = null, musBus = null, duckUntil = 0;
  const BUF = {}, LOADING = {};
  // nombre: cuántas versiones hay (se turnan: nombre, nombre2, nombre3…)
  S.VAR = { tiburones: 1, shark: 1, jpedos: 1, despedido: 1, perturbador: 1, mariachi: 1, cielito: 1, perdiste: 1, desgraciado: 1, mx100: 1, mxtriunfo: 1, precio: 1, colchones: 1, aplausos: 1, aplauso: 1, fanfarria: 1, ganador: 2, atino: 1, celebra: 1, correcto: 2, incorrecto: 1, tache: 1, redoble: 2, suspenso: 1, revelar: 1, whoosh: 1, pop: 1, ruleta: 1, salud: 1, confeti: 1, fuegos: 1, caja: 2, tictac: 1, tick: 1, tiempo: 1, cuenta: 1, boom: 1, campana: 1, corneta: 2, trombon: 1, grillos: 2, entrada: 2, intro: 1, noticias: 1, anuncio: 1, risas: 2, abucheo: 1, ohhh: 2 };
  S.SFX = [].concat(...Object.entries(S.VAR).map(([k, n]) => Array.from({ length: n }, (_, i) => i ? k + (i + 1) : k)));
  const TURN = {};
  const pickVar = n => { const c = S.VAR[n]; if (!c || c < 2) return n; TURN[n] = ((TURN[n] || 0) + 1) % c; return TURN[n] ? n + (TURN[n] + 1) : n; };
  const ALIAS = { ding: 'correcto', x: 'tache', tock: 'tick', reveal: 'revelar', fanfare: 'fanfarria', drum: 'redoble', applause: 'aplausos', buzz: 'corneta', win: 'ganador', spin: 'ruleta' };
  const urlOf = n => n.startsWith('u:') ? '/media/sfx/' + encodeURIComponent(n.slice(2)) : '/sfx/' + n + '.mp3?v=6';
  const load = n => {
    if (BUF[n] || LOADING[n] || !ac) return LOADING[n];
    return LOADING[n] = fetch(urlOf(n)).then(r => r.arrayBuffer()).then(b => new Promise((ok, ko) => ac.decodeAudioData(b, ok, ko))).then(b => (BUF[n] = b)).catch(() => { delete LOADING[n]; });
  };
  S.audioOn = () => {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = .9; sfxBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = 1; musBus.connect(master);
      S.SFX.forEach(load);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  let noDuck = false; const ACT = new Set();
  S.unduck = () => { if (!musBus) return; const t = ac.currentTime; duckUntil = 0; musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(1, t, .05); };
  // corta efectos largos que siguen sonando (p. ej. el noticiero del paso anterior)
  S.sfxStop = (minDur = 2.5) => { if (!ac) return; const t = ac.currentTime; ACT.forEach(x => { if (x.d >= minDur) { try { x.g.gain.setTargetAtTime(0, t, .12); x.s.stop(t + .6); } catch (e) { } ACT.delete(x); } }); S.unduck(); };
  const duck = (secs) => {
    if (!musBus || noDuck) return; const t = ac.currentTime; duckUntil = Math.max(duckUntil, t + secs);
    musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(.22, t, .08);
    musBus.gain.setTargetAtTime(1, duckUntil, .5);
  };
  S.sfx = (name, vol = 1) => {
    if (!ac || S.muted || !name) return;
    name = ALIAS[name] || name;
    if (!name.startsWith('u:') && S.custom[name]) name = 'u:' + S.custom[name]; else if (!name.startsWith('u:')) name = pickVar(name);
    const play = b => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start(); const x = { s, g, d: b.duration }; ACT.add(x); s.onended = () => ACT.delete(x); if (b.duration > .4) duck(b.duration); };
    if (BUF[name]) play(BUF[name]); else { const p = load(name); p && p.then(b => b && play(b)); }
  };
  // música: un <audio> conectado al bus de música (para bajarle cuando suena un efecto)
  let mus = null, musFile = null, musVol = .5, fadeT = null, onEnd = null, curVol = null;
  const POS = {};   // dónde se quedó cada canción de fondo, para retomarla
  const ensure = () => {
    if (mus || !ac) return mus;
    mus = new Audio(); mus.preload = 'auto';
    try { ac.createMediaElementSource(mus).connect(musBus); } catch (e) { }
    mus.addEventListener('ended', () => { noDuck = false; const f = onEnd; onEnd = null; f && f(); });
    return mus;
  };
  const fadeTo = (v, ms, cb) => {
    clearInterval(fadeT); const a = mus.volume, t0 = performance.now();
    fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); mus.volume = Math.max(0, Math.min(1, a + (v - a) * k)); if (k >= 1) { clearInterval(fadeT); fadeT = null; cb && cb(); } }, 30);
  };
  // file: nombre en /media/music; opts: { loop, resume, onend }
  S.mplay = (file, opts = {}) => {
    if (!ensure()) return;
    if (file === musFile && !opts.restart) { mus.loop = !!opts.loop; onEnd = opts.onend || null; if (mus.paused) mus.play().catch(() => { }); return; }
    curVol = null; noDuck = false;
    const go = () => {
      if (musFile && !mus.paused) POS[musFile] = mus.currentTime;
      musFile = file; mus.loop = !!opts.loop; onEnd = opts.onend || null;
      mus.src = '/media/music/' + encodeURIComponent(file);
      if (opts.resume && POS[file]) mus.currentTime = POS[file];
      curVol = opts.vol ?? null; noDuck = !!opts.noduck; if (noDuck) S.unduck(); mus.volume = 0; mus.play().catch(() => { }); fadeTo(curVol ?? musVol, opts.noduck ? 150 : 700);
    };
    if (musFile && !mus.paused) fadeTo(0, opts.noduck ? 150 : 350, go); else go();
  };
  S.mstop = () => { if (!mus || mus.paused) return; fadeTo(0, 500, () => { if (musFile) POS[musFile] = mus.currentTime; mus.pause(); }); };
  S.mvol = v => { const nv = Math.max(0, Math.min(1, v)); if (nv === musVol) return; musVol = nv; if (mus && !mus.paused && !fadeT && curVol == null) fadeTo(musVol, 300); };
  S.mwarm = files => files.forEach(f => { if (!POS['w:' + f]) { POS['w:' + f] = 1; fetch('/media/music/' + encodeURIComponent(f)).catch(() => { }); } });
  S.mnow = () => mus && !mus.paused ? musFile : null;
  S.custom = {};   // efectos subidos que reemplazan a los integrados (mismo nombre)
  S.vibe = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
})();
