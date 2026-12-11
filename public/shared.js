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

  // ---------- sonidos sintetizados (sin archivos) ----------
  let ac = null, master = null;
  S.audioOn = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; };
  const tone = (f, t0, dur, type = 'sine', vol = .3, f2) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime + t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + t0 + dur);
    g.gain.setValueAtTime(0, ac.currentTime + t0); g.gain.linearRampToValueAtTime(vol, ac.currentTime + t0 + .01);
    g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t0 + dur); o.connect(g); g.connect(master); o.start(ac.currentTime + t0); o.stop(ac.currentTime + t0 + dur + .05);
  };
  const noise = (t0, dur, vol = .2, freq = 1200, q = .7) => {
    const len = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(master); s.start(ac.currentTime + t0);
  };
  S.sfx = (name) => {
    if (!ac || S.muted) return;
    switch (name) {
      case 'ding': tone(880, 0, .5, 'triangle', .35); tone(1320, .08, .6, 'triangle', .3); tone(1760, .16, .7, 'sine', .2); break;
      case 'x': tone(110, 0, .7, 'sawtooth', .35); tone(116, 0, .7, 'square', .2); break;
      case 'tick': tone(1600, 0, .05, 'square', .12); break;
      case 'tock': tone(900, 0, .07, 'square', .15); break;
      case 'whoosh': noise(0, .5, .35, 900, .5); break;
      case 'pop': tone(500, 0, .12, 'sine', .3, 1200); break;
      case 'reveal': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .5, 'triangle', .28)); break;
      case 'fanfare': [[523, 0], [523, .15], [523, .3], [659, .45], [784, .75], [659, .95], [784, 1.1], [1047, 1.3]].forEach(([f, t]) => { tone(f, t, .35, 'sawtooth', .16); tone(f / 2, t, .35, 'triangle', .14); }); break;
      case 'drum': for (let i = 0; i < 36; i++) noise(i * .055, .06, .18 + i * .004, 180, 1.4); noise(2.05, .5, .5, 120, .8); tone(70, 2.05, .5, 'sine', .5); break;
      case 'applause': for (let i = 0; i < 60; i++) noise(Math.random() * 2.2, .05, .12, 1500 + Math.random() * 2000, 1.5); break;
      case 'buzz': tone(220, 0, .25, 'square', .25); tone(220, .3, .25, 'square', .25); break;
      case 'win': [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .1, .6, 'triangle', .3)); S.sfx('applause'); break;
      case 'salud': tone(1200, 0, .25, 'sine', .25); tone(1500, .05, .4, 'sine', .2); tone(1800, .1, .6, 'sine', .15); S.sfx('applause'); break;
      case 'spin': for (let i = 0; i < 40; i++) tone(1400, Math.pow(i / 40, 1.8) * 4.6, .03, 'square', .08); break;
    }
  };
  S.vibe = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
})();
