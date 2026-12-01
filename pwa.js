// MangaSlot als App auf dem Handy (PWA): Vollbild vom Home-Bildschirm, offline spielbar, keine Browser-Gesten.
(() => {
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  document.documentElement.classList.toggle('app', standalone);

  // Kein Zoomen (Zwei-Finger/Doppeltippen), kein Kontextmenü, kein Ziehen von Bildern
  const stop = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, stop, { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
  document.addEventListener('dragstart', stop);
  // Doppeltippen-Zoom verhindert touch-action: manipulation (style.css) – schnelles Tippen auf DREHEN bleibt möglich
  // Kein Gummiband/Pull-to-refresh: Wischen nur dort, wo wirklich etwas scrollt
  document.addEventListener('touchmove', e => {
    if (e.touches.length !== 1) return;
    for (let n = e.target; n && n !== document.body; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY + s.overflowX)) return; }
      if (n.matches && n.matches('input[type=range], canvas, .lever, [data-swipe]')) return;
    }
    e.preventDefault();
  }, { passive: false });

  // Echte Bildschirmhöhe (iPhone: 100vh ist im Browser oft zu hoch)
  const setVh = () => document.documentElement.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
  setVh(); addEventListener('resize', setVh); addEventListener('orientationchange', () => setTimeout(setVh, 250));

  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(e => console.warn('Offline-Modus nicht verfügbar', e));
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  });
  // Neue Version wurde im Hintergrund geladen: still neu starten, sobald man nicht mitten im Spiel ist
  let had = !!navigator.serviceWorker.controller, fresh = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } fresh = true; tryReload(); });
  function tryReload() {
    if (!fresh) return;
    const scr = document.body.dataset.screen || 'load', ov = document.getElementById('overlay');
    const typing = document.activeElement && document.activeElement.matches('input, textarea');
    const calm = !typing && (scr === 'load' || scr === 'login') || (scr === 'menu' && (!ov || ov.classList.contains('hidden')) && !document.querySelector('.tutbox'));
    if (calm) { fresh = false; try { if (typeof autosave === 'function' && Core) autosave(true); } catch (e) {} setTimeout(() => location.reload(), 400); }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tryReload(); });
  setInterval(tryReload, 5000);
  // In der App regelmäßig nach Updates schauen (Safari prüft sonst nur beim Neustart)
  setInterval(() => navigator.serviceWorker.getRegistration().then(r => r && navigator.onLine && r.update()).catch(() => {}), 30 * 60 * 1000);
})();
