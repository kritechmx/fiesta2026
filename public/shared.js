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
    socket.on('connect', () => {
      document.body.classList.remove('offline');
      socket.emit('hello', hello(), r => {
        if (!r || !r.ok) { onReady && onReady(r); return; }
        (r.people || []).forEach(p => S.people[p.id] = p);
        S.offset = r.now - Date.now();
        sync(); onReady && onReady(r);
      });
    });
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
  S.SFX = ['aplausos', 'aplauso', 'fanfarria', 'ganador', 'correcto', 'incorrecto', 'tache', 'redoble', 'suspenso', 'revelar', 'whoosh', 'pop', 'ruleta', 'salud', 'confeti', 'fuegos', 'caja', 'tictac', 'tick', 'tiempo', 'cuenta', 'boom', 'campana', 'corneta', 'trombon', 'grillos', 'entrada'];
  const ALIAS = { ding: 'correcto', x: 'tache', tock: 'tick', reveal: 'revelar', fanfare: 'fanfarria', drum: 'redoble', applause: 'aplausos', buzz: 'corneta', win: 'ganador', spin: 'ruleta' };
  const urlOf = n => n.startsWith('u:') ? '/media/sfx/' + encodeURIComponent(n.slice(2)) : '/sfx/' + n + '.mp3';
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
  const duck = (secs) => {
    if (!musBus) return; const t = ac.currentTime; duckUntil = Math.max(duckUntil, t + secs);
    musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(.22, t, .08);
    musBus.gain.setTargetAtTime(1, duckUntil, .5);
  };
  S.sfx = (name, vol = 1) => {
    if (!ac || S.muted || !name) return;
    name = ALIAS[name] || name;
    if (!name.startsWith('u:') && S.custom[name]) name = 'u:' + S.custom[name];
    const play = b => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start(); if (b.duration > .4) duck(b.duration); };
    if (BUF[name]) play(BUF[name]); else { const p = load(name); p && p.then(b => b && play(b)); }
  };
  // música: un <audio> conectado al bus de música (para bajarle cuando suena un efecto)
  let mus = null, musFile = null, musVol = .5, fadeT = null, onEnd = null;
  const POS = {};   // dónde se quedó cada canción de fondo, para retomarla
  const ensure = () => {
    if (mus || !ac) return mus;
    mus = new Audio(); mus.preload = 'auto';
    try { ac.createMediaElementSource(mus).connect(musBus); } catch (e) { }
    mus.addEventListener('ended', () => { const f = onEnd; onEnd = null; f && f(); });
    return mus;
  };
  const fadeTo = (v, ms, cb) => {
    clearInterval(fadeT); const a = mus.volume, t0 = performance.now();
    fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); mus.volume = Math.max(0, Math.min(1, a + (v - a) * k)); if (k >= 1) { clearInterval(fadeT); cb && cb(); } }, 30);
  };
  // file: nombre en /media/music; opts: { loop, resume, onend }
  S.mplay = (file, opts = {}) => {
    if (!ensure()) return;
    if (file === musFile && !opts.restart) { mus.loop = !!opts.loop; onEnd = opts.onend || null; if (mus.paused) mus.play().catch(() => { }); return; }
    const go = () => {
      if (musFile && !mus.paused) POS[musFile] = mus.currentTime;
      musFile = file; mus.loop = !!opts.loop; onEnd = opts.onend || null;
      mus.src = '/media/music/' + encodeURIComponent(file);
      if (opts.resume && POS[file]) mus.currentTime = POS[file];
      mus.volume = 0; mus.play().catch(() => { }); fadeTo(musVol, 700);
    };
    if (musFile && !mus.paused) fadeTo(0, 350, go); else go();
  };
  S.mstop = () => { if (!mus || mus.paused) return; fadeTo(0, 500, () => { if (musFile) POS[musFile] = mus.currentTime; mus.pause(); }); };
  S.mvol = v => { musVol = Math.max(0, Math.min(1, v)); if (mus && !mus.paused && !fadeT) mus.volume = musVol; else if (mus && !mus.paused) fadeTo(musVol, 300); };
  S.mnow = () => mus && !mus.paused ? musFile : null;
  S.custom = {};   // efectos subidos que reemplazan a los integrados (mismo nombre)
  S.vibe = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
})();
