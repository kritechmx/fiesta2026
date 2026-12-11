// Efectos visuales: confeti de verdad (canvas-confetti, ISC) y "sacudida".
// Cualquier <div class="confetti" data-k="..."> que se inserte en la página dispara el confeti.
(function () {
  const C = window.confetti; if (!C) return;
  const phone = Math.min(innerWidth, innerHeight) < 700;
  const k = phone ? .45 : 1;
  const colors = ['#ffc400', '#ffd84a', '#ff2bb0', '#2f5bff', '#ffffff', '#38d633', '#2fd4ff', '#ff8a00'];
  const base = { colors, disableForReducedMotion: true, zIndex: 60, scalar: phone ? 1 : 1.5, ticks: phone ? 220 : 320 };
  const shot = o => C(Object.assign({}, base, o, { particleCount: Math.round((o.particleCount || 100) * k) }));
  const FX = window.FX = {};
  FX.burst = (y = .5) => shot({ particleCount: 220, spread: 110, startVelocity: phone ? 42 : 62, origin: { y } });
  FX.cannons = () => { shot({ particleCount: 140, angle: 60, spread: 60, startVelocity: phone ? 55 : 85, origin: { x: 0, y: 1 } }); shot({ particleCount: 140, angle: 120, spread: 60, startVelocity: phone ? 55 : 85, origin: { x: 1, y: 1 } }); };
  FX.stars = () => shot({ particleCount: 60, spread: 360, startVelocity: phone ? 26 : 40, gravity: .6, decay: .93, shapes: ['star'], colors: ['#ffc400', '#ffe680', '#fff3b0'], scalar: phone ? 1.4 : 2.4, origin: { y: .45 } });
  FX.rain = (secs = 2.6) => {
    const end = Date.now() + secs * 1000;
    (function f() { shot({ particleCount: 6, startVelocity: 0, ticks: 400, gravity: .7, origin: { x: Math.random(), y: -.05 }, drift: Math.random() - .5 }); if (Date.now() < end) requestAnimationFrame(f); })();
  };
  FX.big = () => { FX.cannons(); setTimeout(FX.stars, 250); setTimeout(() => FX.burst(.45), 500); setTimeout(() => FX.rain(2.2), 700); };
  FX.small = () => { FX.burst(.6); setTimeout(FX.stars, 200); };
  FX.shake = (el = document.body) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 650); };
  FX.run = kind => (FX[kind] || FX.big)();
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    const list = n.classList && n.classList.contains('confetti') ? [n] : n.querySelectorAll ? [...n.querySelectorAll('.confetti')] : [];
    list.forEach(e => { if (e.dataset.done) return; e.dataset.done = 1; setTimeout(() => FX.run(e.dataset.k || (phone ? 'small' : 'big')), +(e.dataset.d || 0)); });
  }))).observe(document.documentElement, { childList: true, subtree: true });
})();
