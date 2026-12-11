// Efecto de botón de juego: se apachurra al tocar y rebota al soltar (+ vibración cortita)
(function () {
  const SEL = 'button,.btn,.opt,.choice,.sbtn,.co,.person,.chip,.link,a.btn,[data-a],label.check';
  let cur = null;
  const off = () => { if (cur) { cur.classList.remove('press'); cur.classList.add('bounce'); const c = cur; setTimeout(() => c.classList.remove('bounce'), 420); cur = null; } };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest(SEL); if (!b || b.disabled) return;
    off(); cur = b; b.classList.remove('bounce'); b.classList.add('press');
    try { navigator.vibrate && navigator.vibrate(8); } catch (_) { }
  }, { passive: true });
  ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(t => document.addEventListener(t, off, { passive: true, capture: true }));
  document.addEventListener('touchstart', () => { }, { passive: true });
})();
