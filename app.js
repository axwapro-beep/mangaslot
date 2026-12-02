// MangaSlot Web – Oberfläche. Die Spiellogik kommt unverändert aus dem C++-Spielkern (core/core.wasm, ms_* Befehle).
'use strict';
// Versions-Kennung aus index.html (core.js?v=…), damit nach Updates nie alte Dateien aus dem Cache kommen
const ASSET_V = ((document.querySelector('script[src*="core/core.js"]') || {}).src || '').split('v=')[1] || String(Date.now());
const $ = id => document.getElementById(id);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RAR = ['var(--r0)', 'var(--r1)', 'var(--r2)', 'var(--r3)'];
function num(v) {
  v = Math.round(v || 0); const a = Math.abs(v);
  if (a >= 1e15) return (v / 1e15).toFixed(2).replace('.', ',') + ' Brd.';
  if (a >= 1e12) return (v / 1e12).toFixed(2).replace('.', ',') + ' Bio.';
  if (a >= 1e9) return (v / 1e9).toFixed(2).replace('.', ',') + ' Mrd.';
  return v.toLocaleString('de-DE');
}
function dec(v) { return (Math.round((v || 0) * 100) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 }); }
const upper = s => String(s).toLocaleUpperCase('de-DE');

// ---------------- Handy-Layout: Info-Knöpfe und Seiten statt Scrollen ----------------
const PHONE_MQ = '(orientation: portrait) and (max-width: 900px), (max-height: 500px)';
const isPhone = () => matchMedia(PHONE_MQ).matches;
// ⓘ-Knopf: Erklärung erscheint als Sprechblase beim Antippen
const tip = (text, title = '', cls = '') => `<button type="button" class="ib ${cls}" data-tip="${esc(text)}"${title ? ` data-tipt="${esc(title)}"` : ''} aria-label="Info">i</button>`;
function tipShow(src) {
  tipHide(); const r = src.getBoundingClientRect(), b = h('div', 'tipbub');
  b.id = 'tipbub'; b._src = src;
  b.innerHTML = (src.dataset.tipt ? `<b>${esc(src.dataset.tipt)}</b>` : '') + esc(src.dataset.tip).replace(/\n/g, '<br>');
  document.body.appendChild(b);
  const W = innerWidth, H = innerHeight, bw = b.offsetWidth, bh = b.offsetHeight;
  const below = r.bottom + 10 + bh < H - 8 || r.top < bh + 18;
  const x = Math.max(8, Math.min(W - bw - 8, r.left + r.width / 2 - bw / 2));
  b.style.left = x + 'px'; b.style.top = (below ? Math.min(H - bh - 8, r.bottom + 10) : Math.max(8, r.top - bh - 10)) + 'px';
  b.style.setProperty('--tx', Math.max(14, Math.min(bw - 14, r.left + r.width / 2 - x)) + 'px'); b.classList.add(below ? 'down' : 'up');
}
function tipHide() { const o = $('tipbub'); if (o) o.remove(); }
document.addEventListener('click', e => {
  if (!e.target.closest) return;
  const open = $('tipbub'), btn = e.target.closest('button, .btn, a, input');
  const b = btn && !btn.classList.contains('ib') ? null : e.target.closest('.ib, .tiptap');   // .tiptap = ganze Kachel zeigt ihre Erklärung
  if (!b || !b.dataset.tip) { if (open) tipHide(); return; }
  e.preventDefault(); e.stopPropagation();
  if (open && open._src === b) return tipHide();
  tipShow(b); if (typeof Snd !== 'undefined') Snd.sfx(0);
}, true);
window.addEventListener('resize', tipHide);
// Liste passt nicht auf den Bildschirm → in Seiten aufteilen (‹ 1/3 ›, auch per Wischen). Nur auf dem Handy.
const pageMemo = {};
function fitPage(box) {
  const key = box.dataset.fit; if (!key) return;
  box.nextElementSibling && box.nextElementSibling.classList.contains('pager') && box.nextElementSibling.remove();
  const kids = [...box.children]; kids.forEach(k => k.style.display = '');
  if (!isPhone() || !kids.length) { box.classList.remove('fit'); return; }
  box.classList.add('fit');
  const bar = h('div', 'pager', '<button type="button" class="btn pg-l" aria-label="Vorige Seite">‹</button><span></span><button type="button" class="btn pg-r" aria-label="Nächste Seite">›</button>');
  box.after(bar);
  const bottom = box.getBoundingClientRect().top + box.clientHeight;
  let per = 0; for (const k of kids) { if (k.getBoundingClientRect().bottom <= bottom + 1) per++; else break; }
  per = Math.max(1, per);
  if (per >= kids.length) { bar.remove(); return; }
  // ganze Zeilen im Raster: auf ein Vielfaches der Spaltenzahl kürzen
  const cols = kids.filter(k => Math.abs(k.offsetTop - kids[0].offsetTop) < 2).length || 1;
  if (per > cols) per -= per % cols;
  const pages = Math.ceil(kids.length / per); let p = Math.min(pageMemo[key] || 0, pages - 1);
  const L = bar.querySelector('.pg-l'), Rb = bar.querySelector('.pg-r');
  const draw = () => { kids.forEach((k, i) => k.style.display = i >= p * per && i < (p + 1) * per ? '' : 'none'); bar.querySelector('span').textContent = `SEITE ${p + 1} / ${pages}`; L.classList.toggle('off', p === 0); Rb.classList.toggle('off', p === pages - 1); pageMemo[key] = p; };
  const go = d => { const n = Math.max(0, Math.min(pages - 1, p + d)); if (n !== p) { p = n; draw(); if (typeof Snd !== 'undefined') Snd.sfx(8); } };
  L.onclick = () => go(-1); Rb.onclick = () => go(1);
  let sx = null; box.onpointerdown = e => { sx = e.clientX; }; box.onpointerup = e => { if (sx != null && Math.abs(e.clientX - sx) > 50) go(e.clientX < sx ? 1 : -1); sx = null; };
  draw();
}
function runFits(root) { (root || document).querySelectorAll('[data-fit]').forEach(fitPage); }
// nach dem Laden von Bildern/Schriften noch einmal messen (Höhen ändern sich)
let refitT = 0; function refit(root) { clearTimeout(refitT); refitT = setTimeout(() => runFits(root), 350); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(() => runFits(root), 50)); }
let fitT = 0; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => runFits(), 200); });

// ---------------- Daten ----------------
let D = null, STORY = null; const IDX = {};
function idx(list) { const m = {}; for (const x of list || []) m[x.id] = x; return m; }
const J = id => IDX.jokers[id], SYM = id => IDX.symbols[id], CARD = id => IDX.cards[id], LINE = id => IDX.lines[id], UPG = id => IDX.upgrades[id], BOSS = id => IDX.bosses[id], MODE = id => IDX.modes[id];
const rarName = r => (D.rarities[Math.max(0, Math.min(3, r))] || {}).n || '';
const isOpen = (lock, unl) => !lock || unl.includes(lock);
const isOwned = (it, unl) => isOpen(it.lock, unl) || unl.includes('#' + it.id);   // auch per Kiste freigeschaltet

// ---------------- Spielkern ----------------
let Core = null, st = {};
function progEvents() { try { if (st.prog && st.prog.events && st.prog.events.length) ProgFx.handle(st.prog.events); } catch (e) {} }
function cmd(o) { st = JSON.parse(Core.cmd(JSON.stringify(o), Date.now())); for (const t of st.toasts || []) toast(t); progEvents(); if (typeof Tut !== 'undefined') Tut.onCmd(o); return st; }
function state() { st = JSON.parse(Core.state()); progEvents(); return st; }
const R = () => st.run, M = () => st.meta;
let saveTimer = 0;
function autosave(now) { clearTimeout(saveTimer); const go = () => Api.save(JSON.parse(Core.bundle())); if (now) go(); else saveTimer = setTimeout(go, 1200); }
setInterval(() => { if (Core && st.hasRun && document.visibilityState === 'visible') { Core.cmd(JSON.stringify({ op: 'tick', dt: 30 }), Date.now()); autosave(); } }, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Core) autosave(true); });

// ---------------- Ton ----------------
const Snd = (() => {
  let ctx = null; const buf = {}; let music = null, musicId = '';
  const FILE = { 0: ['click_1', 'click_2'], 1: ['coin_1', 'coin_2', 'coin_3'], 2: ['win_1', 'win_2'], 4: ['big'], 5: ['unlock'], 8: ['page_1', 'page_2', 'page_3'], 11: ['bosswin'], 12: ['joker_1', 'joker_2', 'joker_3'], 15: ['rare'] };
  const PROC = { '-2': 'p_tick', '-1': 'p_stop', 0: 'p_click', 1: 'p_coin', 2: 'p_win', 3: 'p_lose', 4: 'p_big', 5: 'p_unlock', 6: 'p_lever', 7: 'p_miss', 8: 'p_page', 9: 'p_whoosh', 10: 'p_bosshit', 11: 'p_bosswin', 12: 'p_joker', 13: 'p_fire', 14: 'p_magic', 15: 'p_rare' };
  async function load(name) { if (buf[name] !== undefined) return buf[name]; buf[name] = null; try { const r = await fetch('audio/sfx/' + name + '.wav'); buf[name] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { buf[name] = null; } return buf[name]; }
  function unlock() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ctx && ctx.state === 'suspended') ctx.resume(); if (music && music.paused && musicId) music.play().catch(() => {}); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
  return {
    async sfx(kind, level = 0) {
      if (!ctx || !st.meta) return; const vol = st.meta.settings.sfx; if (vol <= 0) return;
      const list = FILE[kind]; const name = list ? list[Math.floor(Math.random() * list.length)] : PROC[kind]; if (!name) return;
      const b = await load(name) || (list ? await load(PROC[kind]) : null); if (!b) return;
      const s = ctx.createBufferSource(); s.buffer = b; if (kind === 2) s.playbackRate.value = 1 + 0.04 * Math.min(8, level);
      const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(ctx.destination); s.start();
    },
    track(id) {
      if (id === musicId) { if (music) music.volume = (st.meta ? st.meta.settings.music : .35); return; }
      musicId = id; if (music) { const m = music; let v = m.volume; const t = setInterval(() => { v -= .05; if (v <= 0) { m.pause(); clearInterval(t); } else m.volume = v; }, 60); }
      if (!id) { music = null; return; }
      music = new Audio('audio/music/' + id + '.mp3'); music.loop = true; music.volume = st.meta ? st.meta.settings.music : .35; music.play().catch(() => {});
    },
    volume() { if (music) { music.volume = st.meta.settings.music; if (st.meta.settings.music > 0 && music.paused) music.play().catch(() => {}); } },
  };
})();

// ---------------- Bildschirme ----------------
let screen = 'load';
function show(name) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + name)); screen = name; document.body.dataset.screen = name; if (typeof tipHide === 'function') tipHide(); music(); }
function music() {
  if (st.meta) ['mute-game', 'mute-menu'].forEach(id => { const b = $(id); if (b) b.classList.toggle('mute-off', st.meta.settings.music <= .001); });
  if (screen === 'story') return; // Szene setzt die Stimmung
  Snd.track(screen === 'game' && st.hasRun ? (st.bossOn ? 'boss' : 'run') : (screen === 'login' || screen === 'load') ? '' : 'menu');
}
let toastT = 0;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.add('hidden'), 2600); }

// ---------------- Start ----------------
(async function boot() {
  try {
    $('load-msg').textContent = 'Lade Spielkern …';
    const [mod, dataText, storyText] = await Promise.all([MangaCore({ locateFile: p => 'core/' + p + '?v=' + ASSET_V }), fetch('data/SlotData.json?v=' + ASSET_V).then(r => r.text()), fetch('data/Story.json?v=' + ASSET_V).then(r => r.text())]);
    Core = { init: mod.cwrap('ms_init', 'string', ['string']), load: mod.cwrap('ms_load', 'string', ['string']), bundle: mod.cwrap('ms_bundle', 'string', []), state: mod.cwrap('ms_state', 'string', []), cmd: mod.cwrap('ms_cmd', 'string', ['string', 'number']), inst: mod.cwrap('ms_inst', 'string', ['string']), target: mod.cwrap('ms_target', 'string', ['number', 'number', 'string']) };
    const ok = JSON.parse(Core.init(dataText)); if (!ok.ok) throw new Error(ok.error);
    D = JSON.parse(dataText); STORY = JSON.parse(storyText);
    for (const k of ['jokers', 'symbols', 'cards', 'lines', 'upgrades', 'bosses', 'modes', 'achievements']) IDX[k] = idx(D[k]);
    if (Api.loggedIn && await Api.check()) return enterAccount();
    loginScreen();
  } catch (e) { $('load-msg').textContent = 'Fehler beim Laden: ' + e.message; console.error(e); }
})();

// ---------------- Anmeldung ----------------
let regMode = false;
function loginScreen() {
  show('login');
  const setMode = r => { regMode = r; $('login-title').textContent = r ? 'ACCOUNT ERSTELLEN' : 'ANMELDEN'; $('login-switch').textContent = r ? 'Schon einen Account? Anmelden' : 'Noch kein Account? Jetzt registrieren'; $('login-pass').autocomplete = r ? 'new-password' : 'current-password'; $('login-err').textContent = ''; };
  setMode(false);
  $('login-switch').onclick = e => { e.preventDefault(); setMode(!regMode); };
  $('login-form').onsubmit = async e => {
    e.preventDefault(); const u = $('login-user').value.trim(), p = $('login-pass').value;
    $('login-err').textContent = ''; $('login-go').disabled = true;
    try { if (regMode) await Api.register(u, p); else await Api.login(u, p); await enterAccount(); }
    catch (err) { $('login-err').textContent = err.message; }
    finally { $('login-go').disabled = false; }
  };
}
async function enterAccount() {
  show('load'); $('load-msg').textContent = 'Lade Spielstand …';
  try { const b = await Api.load(); Core.load(b ? JSON.stringify(b) : '{}'); } catch (e) {
    toast(Api.blocked && !navigator.onLine ? 'Offline: Dein Spielstand wird geladen, sobald wieder Internet da ist.' : 'Spielstand konnte nicht geladen werden: ' + e.message); Core.load('{}');
    if (Api.blocked) addEventListener('online', () => { if (Api.blocked && Api.loggedIn) enterAccount(); }, { once: true });   // nichts überschreiben, sobald möglich richtig laden
  }
  state(); menu();
}
async function logout() { autosave(true); await Api.logout(); Core.load('{}'); state(); loginScreen(); }

// ---------------- Hauptmenü ----------------
function menu() {
  closePanel(); show('menu'); state();
  const m = M(), saves = st.saves || {};
  $('menu-user').textContent = Api.guest ? 'Gast (nur dieses Gerät)' : (Api.user ? 'Angemeldet: ' + Api.user : '');
  const chDone = (m.stats && (m.stats.storyChapters || m.stats.story_chapters)) || 0; $('menu-ch').textContent = Math.min(8, chDone + 1);
  const box = $('menu-buttons'); box.innerHTML = '';
  const btn = (n, label, hot, fn) => { const b = h('div', 'mbtn' + (hot ? ' hot' : ''), `<span class="num">${n}</span><span class="lbl">${label}</span>`); b.onclick = () => { Snd.sfx(0); fn(); }; box.appendChild(b); return b; };
  const sub = (html) => { const s = h('div', 'msub', html); box.appendChild(s); return s; };
  btn('01', (st.prog && !st.prog.tutDone) ? 'STORY-MODUS · TUTORIAL' : 'STORY-MODUS', true, () => startMode('story', !saves.story));
  if (saves.story) { const s = sub(`<span class="caption">WEITERLESEN · KAPITEL ${saves.story.ante}</span><a>Neu beginnen</a>`); s.querySelector('a').onclick = () => confirmBox('Neue Geschichte?', 'Der laufende Story-Run geht verloren.', () => startMode('story', true)); const c = s.querySelector('.caption'); c.style.cursor = 'pointer'; c.onclick = () => { Snd.sfx(0); startMode('story', false); }; }
  const P = st.prog || { features: {}, unlockAt: {} }, F = P.features || {}, tutOn = !P.tutDone, ts = P.tutStep || 0;
  const lockLbl = f => `ab ${levelName(P.unlockAt[f] || 0)}`;
  const locked = (n, label, f) => { const b = btn(n, `${label} · 🔒`, false, () => toast(`${label.split(' ·')[0]} wird ${lockLbl(f)} freigeschaltet.`)); b.classList.add('locked'); return b; };
  if (F.endless) {
    btn('02', 'ENDLOSMODUS', false, () => startMode('endless', !saves.endless));
    if (saves.endless) { const s = sub(`<span class="caption cyan">WEITERSPIELEN · ABSCHNITT ${saves.endless.ante}</span><a>Neu beginnen</a>`); s.querySelector('a').onclick = () => confirmBox('Neuer Endlos-Run?', 'Der laufende Endlos-Run geht verloren.', () => startMode('endless', true)); const c = s.querySelector('.caption'); c.style.cursor = 'pointer'; c.onclick = () => { Snd.sfx(0); startMode('endless', false); }; }
    else if (m.stats && m.stats.endless_bestAnte) sub(`<span class="caption cyan">REKORD: ABSCHNITT ${m.stats.endless_bestAnte} · ${num(m.stats.endless_bestScore)} PUNKTE</span>`);
  } else locked('02', 'ENDLOSMODUS', 'endless');
  const nAch = (m.unlocked || []).filter(u => IDX.achievements[u]).length;
  if (F.collection || (tutOn && ts >= 13)) btn('03', `FORTSCHRITT · ${nAch}/${D.achievements.length}`, tutOn && ts === 13, () => progress(tutOn && ts === 13 ? 'col' : 'story'));
  else locked('03', 'FORTSCHRITT & SAMMLUNG', 'collection');
  const nCr = crateCount('sym') + crateCount('joker');
  if (F.symCrates || (tutOn && ts >= 11)) btn('04', nCr ? `KISTEN · ${nCr} ZU ÖFFNEN` : 'KISTEN', nCr > 0, () => openCrates());
  else locked('04', 'KISTEN', 'symCrates');
  btn('05', 'EINSTELLUNGEN', false, () => { openSettings(); });
  btn('06', 'ABMELDEN', false, () => logout());
  renderMenuProgress(); document.body.classList.toggle('tut-done', !!(st.prog && st.prog.tutDone));
  menuReels();
}
let menuAnim = 0, menuGrid = [];
function menuReels() {
  const cv = $('menu-reels'); const syms = ['cherry', 'lemon', 'grape', 'star', 'seven', 'clover'];
  const grid = menuGrid = [0, 1, 2].map(() => [0, 1, 2].map(() => syms[Math.floor(Math.random() * syms.length)]));
  drawMachine(cv, grid, 3, null);
  clearInterval(menuAnim); menuAnim = setInterval(() => { if (screen !== 'menu') return clearInterval(menuAnim); for (const c of grid) c.unshift(c.pop()); grid[Math.floor(Math.random() * 3)][1] = syms[Math.floor(Math.random() * syms.length)]; drawMachine(cv, grid, 3, null); }, 1600);
}

function startMode(mode, isNew) {
  if (isNew) cmd({ op: 'newRun', mode, seed: (Date.now() ^ (Math.random() * 1e9)) | 0 });
  else { cmd({ op: 'continue', mode }); if (!st.res.ok) return toast('Kein Spielstand gefunden.'); }
  autosave(true);
  if (mode === 'story' && isNew) return playScenes(['prolog', 'ch1_intro'], enterGame);
  if (mode === 'story' && !isNew && R().phase === 'blind' && R().bi === 2 && !st.last) return playScenes([`ch${R().ante}_boss`], enterGame);
  enterGame();
}
function enterGame() {
  show('game'); if (!st.hasRun) return menu();
  tallyClear(); renderGame();
  if (R().phase === 'shop') openShop(); else if (st.bossOn && !st.last) bossIntro(true);
}

// ---------------- Spielbildschirm ----------------
let spinning = false, awaitResolve = false, firedJokers = new Set(), firedT = 0, holdSel = [false, false, false];
const blindName = r => r.bi === 2 && r.boss && r.boss.id ? (BOSS(r.boss.id) || {}).name : D.blinds[r.bi];
function bossText(id) { const b = BOSS(id); if (!b) return ''; const r = R(); return (b.desc || '').replace('{line}', r.boss.line ? (LINE(r.boss.line) || {}).name : 'eine Linie').replace('{reel}', (r.boss.reel + 1) || 'X').replace('{sym}', r.boss.sym ? (SYM(r.boss.sym) || {}).name : 'dein häufigstes Symbol'); }
function shownScore() { if (tally.active && tally.running) return tally.scoreFrom + tallyShownTotal(); if (spinning) return R().score - (st.last ? st.last.total : 0); return R().score; }
function renderGame() {
  if (!st.hasRun) return;
  const r = R(), tgt = st.target;
  const bossRule = st.bossOn ? bossText(r.boss.id) + (r.boss.extra ? ' + ' + bossText(r.boss.extra) : '') : (r.bi < 2 && r.nextBoss ? 'Boss dieses Abschnitts: ' + (BOSS(r.nextBoss) || {}).name : '');
  $('hud-stats').innerHTML = `<span class="stat-label">${st.kind === 'story' ? `KAPITEL ${r.ante} · LEVEL ${r.bi + 1}/3` : r.ante > D.constants.finalAnte ? 'ENDLOS · ABSCHNITT ' + r.ante : 'ABSCHNITT ' + r.ante + ' VON ' + D.constants.finalAnte}</span>
    <div class="blind-name" style="color:${r.bi === 2 ? 'var(--coral)' : 'var(--ink)'}">${esc(blindName(r))}</div><div class="boss-rule">${esc(bossRule)}</div>
    <div style="margin-top:10px"><span class="stat-label">PUNKTE</span></div><div><span class="score-big" id="score-big">${num(shownScore())}</span><span class="score-target">/ ${num(tgt)}</span></div>
    <div class="bar"><i id="score-bar" style="width:${Math.min(100, shownScore() / Math.max(1, tgt) * 100)}%"></i></div>
    <div class="statrow"><div><span class="stat-label">DREHS</span><div class="v mint">${r.spins}</div></div><div><span class="stat-label">GELD</span><div class="v red">$${r.money}</div></div>${r.freeSpins > 0 ? `<div><span class="stat-label" style="background:var(--coral)">FREISPIELE</span><div class="v" style="color:var(--coral)">${r.freeSpins}</div></div>` : ''}</div>`;
  // Linien + letzter Dreh
  let info = '<span class="stat-label">GEWINNLINIEN</span>';
  for (const l of D.lines) if (r.lines.includes(l.id)) info += `<div class="line-row"><i style="background:${l.col}"></i>${esc(l.name)}${st.bossOn && r.boss.id === 'sperre' && r.boss.line === l.id ? ' <span class="pill red">gesperrt</span>' : ''}</div>`;
  info += `<div class="faint" style="font-size:12px">${r.lines.length} von ${D.lines.length} Linien · weitere im Shop</div>`;
  if (r.field > 3) info += `<div style="margin-top:6px"><span class="caption red">Feld ${r.field}×${r.field} · ${(r.field - 2) ** 2} Fenster</span></div>`;
  if (!st.last || spinning) info += `<div class="eyebrow" style="margin-top:12px">So geht's</div><div class="muted">Drei gleiche Symbole auf einer aktiven Linie zählen dreifach, zwei nebeneinander einfach. Erreiche das Punktziel, bevor die Drehs ausgehen.</div>`;
  else {
    const L = st.last; info += `<div class="eyebrow" style="margin-top:12px">Letzter Dreh</div>`;
    if (!L.wins.length) info += `<div class="red"><b>Kein Treffer.</b></div>`;
    for (const w of L.wins.slice(0, r.field > 3 ? 2 : 4)) info += `<div style="margin-top:6px"><b>${esc((LINE(w.lid) || {}).name)} · ${w.kind === 'triple' ? '3×' : '2×'} ${esc((SYM(w.target) || {}).name || '')}</b><br>${num(w.chips)} Chips × ${dec(w.mult)} Mult = ${num(w.score)}${w.log.length ? `<br><span class="mint" style="font-size:12px">${esc(w.log[0])}${w.log.length > 1 ? ' (+' + (w.log.length - 1) + ' weitere)' : ''}</span>` : ''}</div>`;
    if (L.sm > 1.0001) info += `<div class="red"><b>Dreh-Faktor ×${dec(L.sm)}</b></div>`;
    if (L.wins.length) info += `<div class="red"><b>Gesamt +${num(L.total)}</b></div>`;
  }
  if (r.bi < 2 && r.nextBoss) info += `<div class="eyebrow red" style="margin-top:10px">Nächster Boss</div><div class="red"><b>${esc((BOSS(r.nextBoss) || {}).name)}</b></div>`;
  $('hud-info').innerHTML = info;
  renderJokers(); renderCards(); renderSpinBtn(); renderStatus(); drawReels();
  $('tally-wrap').classList.toggle('show', tally.active);
  $('hud-info').classList.toggle('hidden', tally.active);
  if (!st.bossOn) $('boss-band').classList.add('hidden');
  moodAndBoss(r, tgt);
  bulbs(); music();
}
// Hintergrund-Stimmung je Abschnitt (rot im Bosskampf) und Boss-Kopf mit Porträt und HP-Leiste am Automaten
const MOOD = ['rgba(255,214,120,.16)', 'rgba(120,190,255,.16)', 'rgba(110,220,170,.16)', 'rgba(185,150,255,.16)', 'rgba(255,160,120,.18)', 'rgba(80,200,210,.18)', 'rgba(120,100,180,.2)', 'rgba(60,40,90,.22)'];
function moodAndBoss(r, tgt) {
  const scr = $('scr-game'); scr.style.setProperty('--mood', MOOD[(Math.max(1, r.ante) - 1) % MOOD.length]); scr.classList.toggle('boss', !!st.bossOn);
  let head = $('boss-head'); if (!head) { head = h('div', 'boss-head hidden'); head.id = 'boss-head'; const m = $('reels').parentElement; m.insertBefore(head, $('reels')); }
  if (!st.bossOn) { head.classList.add('hidden'); return; }
  const b = BOSS(r.boss.id) || {}, v = villainOf(r.boss.id), ch = v && STORY.characters[v], hp = Math.max(0, 1 - shownScore() / Math.max(1, tgt));
  head.innerHTML = `${ch ? `<img src="art/Story/${ch.art}.png">` : '<img src="art/Icons/jester.png" style="background:#fff">'}<div class="bh-main"><div class="bh-vs">VS. ${esc(ch ? upper(ch.name) : upper(b.name || ''))}</div><div class="bh-bar"><i style="width:${(hp * 100).toFixed(1)}%"></i></div></div><div class="bh-hp">${Math.ceil(hp * 100)}%</div>`;
  head.classList.remove('hidden');
}
function renderSpinBtn() {
  const r = R(), b = $('spin-btn');
  b.textContent = r.phase === 'shop' ? 'ZUM SHOP' : spinning ? 'STOPP' : r.freeSpins > 0 ? `FREISPIEL (${r.freeSpins})` : 'DREHEN';
  b.disabled = !(spinning || awaitResolve || r.phase === 'shop' || r.spins > 0 || r.freeSpins > 0);
  const lv = $('lever'); if (lv) { $('lever-lbl').textContent = b.textContent; lv.classList.toggle('off', b.disabled); lv.classList.toggle('shop', r.phase === 'shop'); }
  document.querySelectorAll('.actionbar .btn.ghost').forEach(x => { if (x.dataset.act === 'swap' || x.dataset.act === 'settings') x.disabled = spinning || awaitResolve; });
  { const sb = $('swap-btn'), n = st.hasRun ? invEntries().reduce((a, e) => a + (e[1] || 0), 0) : 0; const lb = isPhone() ? 'Einsetzen' : 'Symbol einsetzen'; if (sb) sb.textContent = n > 0 ? `${lb} (${n})` : lb; }
}
function jokerFireClass(id) { return (tally.active && tally.pulseId === id && performance.now() - tally.pulseT < 420) || (firedJokers.has(id) && !tally.active && performance.now() - firedT < 600); }
function renderJokers() {
  const r = R(), ns = st.jokerSlots, grid = $('joker-grid'); grid.innerHTML = '';
  grid.style.setProperty('--cols', ns <= 4 ? 2 : ns <= 9 ? 3 : 4);
  $('joker-count').textContent = `${r.jokers.length}/${ns}`;
  for (let i = 0; i < ns; i++) {
    const j = r.jokers[i];
    if (!j) { grid.appendChild(h('div', 'jcard empty', '<div class="art">+</div>')); continue; }
    const d = J(j.id) || { name: j.id, rar: 0, fx: '' }, val = (st.jokerShow || [])[i] || '';
    const chained = st.bossOn && r.boss.id === 'fessel' && i < (r.jokers.length >= 4 ? 2 : 1);
    const c = h('div', 'jcard', `<div class="art" style="background:${RAR[d.rar]}"><img src="art/Jokers/${j.id}.png" alt="" ${chained ? 'style="filter:grayscale(1) brightness(.6)"' : ''}>${chained ? '<span class="val" style="background:var(--coral)">GEFESSELT</span>' : val ? `<span class="val">${esc(val)}</span>` : ''}</div><div class="nm">${esc(d.name.replace('-', '-\n'))}</div>`);
    c.dataset.id = j.id; c.title = `${d.name} · ${rarName(d.rar)}\n${d.fx}${val ? '\nAktuell: ' + val : ''}`;
    c.onclick = () => openJoker(false, i);
    grid.appendChild(c);
  }
}
function pulseJokers() { document.querySelectorAll('#joker-grid .jcard[data-id]').forEach(c => c.classList.toggle('fire', jokerFireClass(c.dataset.id))); }
function renderCards() {
  const r = R(), row = $('card-row'); row.innerHTML = ''; $('card-count').textContent = `${r.cons.length}/${D.constants.cardSlots}`;
  for (let i = 0; i < D.constants.cardSlots; i++) {
    const id = r.cons[i];
    if (!id) { row.appendChild(h('div', 'ccard empty', '+')); continue; }
    const c = CARD(id) || { name: id, fx: '', rar: 0 }; const e = h('div', 'ccard', `<img src="art/Icons/${id}.png" onerror="this.src='art/Icons/upg.png'">${esc(c.name)}`); e.style.borderColor = RAR[c.rar]; e.title = c.name + '\n' + c.fx; e.onclick = () => openCards(i); row.appendChild(e);
  }
}
function bulbs() { const b = $('bulbs'); if (!b.children.length) for (let i = 0; i < 17; i++) b.appendChild(h('i')); [...b.children].forEach((x, i) => { x.className = (i + Math.floor(Date.now() / 400)) % 5 === 0 ? 'red' : (i + Math.floor(Date.now() / 400)) % 3 === 0 ? 'on' : ''; }); }
setInterval(() => { if (screen === 'game') { bulbs(); pulseJokers(); if (!spinning && !awaitResolve && Object.values(IMG).some(i => !i.complete)) needRedraw = true; else if (needRedraw) { needRedraw = false; drawReels(); } if (tally.active && !tally.running && tally.hideAt && performance.now() > tally.hideAt) { tallyClear(); renderGame(); } } }, 120);
function renderStatus() {
  const s = $('status'), r = R();
  if (spinning) { s.innerHTML = '<div class="idle">VIEL GLÜCK …</div>'; return; }
  const L = st.last;
  if (awaitResolve && L && L.wins.length) {
    const cur = L.wins[Math.max(0, tally.focus >= 0 ? tally.focus : 0)] || L.wins[0];
    const shown = tally.active && tally.running ? tallyShownTotal() : L.total;
    s.innerHTML = `<div class="calc">${esc((LINE(cur.lid) || {}).name)} · ${cur.kind === 'triple' ? '3×' : '2×'} ${esc((SYM(cur.target) || {}).name || '')} · ${num(cur.chips)} Chips × ${dec(cur.mult)} Mult = ${num(cur.score)}</div><div><span class="big">${tally.active && tally.running && shown < .5 ? '...' : '+' + num(shown)}</span> ${L.sm > 1.0001 ? `<b class="red">Dreh ×${dec(L.sm)}</b>` : ''} ${L.money > 0 ? `<b class="red">+$${L.money}</b>` : ''}</div>`;
  } else if (awaitResolve && L) s.innerHTML = `<div class="big" style="color:var(--coral)">KEIN TREFFER${L.money > 0 ? ' · +$' + L.money : ''}</div>`;
  else s.innerHTML = `<div class="idle">${r.phase === 'shop' ? 'BLIND GESCHAFFT – AB IN DEN SHOP' : 'BEREIT – ANTIPPEN ZUM DREHEN'}</div>`;
}

// ---------------- Walzen (Canvas) ----------------
const IMG = {}; let needRedraw = false;
function img(src) { if (!IMG[src]) { const i = new Image(); i.onload = () => { if (screen === 'game') drawReels(); else if (screen === 'menu') drawMachine($('menu-reels'), menuGrid, 3, null); }; i.src = src; IMG[src] = i; } return IMG[src]; }
function symId(x) { return x ? String(x).split(/[~|:]/)[0] : ''; }   // Spielkern schreibt verbesserte Symbole als id~Qualität~Chips~Mult
let reelAnim = null; // {start, cols:[{stopAt, strip}], grid}
function drawMachine(cv, grid, n, opts) {
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const pad = 8, cell = Math.min((W - pad * 2) / n, (H - pad * 2) / n), x0 = (W - cell * n) / 2, y0 = (H - cell * n) / 2;
  const o = opts || {}, win = o.winCells || null, now = performance.now();
  // Speedlines hinter dem Automaten (beim Drehen und bei großen Treffern)
  if (o.speed > 0) { g.save(); g.strokeStyle = '#1A1A1A'; const cxm = W / 2, cym = H / 2, R0 = cell * n * .5, R1 = Math.hypot(W, H) * .6; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2 + Math.floor(now / 70) * .37, jit = ((i * 73) % 17) / 17; g.globalAlpha = o.speed * (.25 + .5 * jit); g.lineWidth = 1 + 3 * jit; g.beginPath(); g.moveTo(cxm + Math.cos(a) * R0, cym + Math.sin(a) * R0); g.lineTo(cxm + Math.cos(a) * R1, cym + Math.sin(a) * R1); g.stroke(); } g.restore(); }
  // Wackeln
  if (o.shake > 0) g.translate((Math.random() * 2 - 1) * o.shake, (Math.random() * 2 - 1) * o.shake);
  g.fillStyle = '#1A1A1A'; g.fillRect(x0 - 6, y0 - 6, cell * n + 12, cell * n + 12);
  const rt = o.resolveAt ? now - o.resolveAt : 1e9;
  for (let c = 0; c < n; c++) {
    g.fillStyle = '#F2ECDF'; g.fillRect(x0 + c * cell + 3, y0, cell - 6, cell * n);
    // Rasterton-Kopf/Fuß
    g.fillStyle = 'rgba(20,20,20,.18)'; for (let yy = 0; yy < cell * .35; yy += 9) for (let xx = 6; xx < cell - 6; xx += 9) { const s = 1.5 + 2.5 * (1 - yy / (cell * .35)); g.beginPath(); g.arc(x0 + c * cell + xx, y0 + yy, s / 2, 0, 7); g.arc(x0 + c * cell + xx, y0 + cell * n - yy, s / 2, 0, 7); g.fill(); }
    const anim = o.anim && o.anim.cols[c];
    for (let r = 0; r < n; r++) {
      let id = symId(grid[c] && grid[c][r]), off = 0;
      if (anim && now < anim.stopAt) { const t = (now - o.anim.start) / 60; const k = Math.floor(t + r * 1.7 + c * 3) % anim.strip.length; id = symId(anim.strip[k]); off = ((t % 1) - .5) * cell * .6; }
      const cx = x0 + c * cell + cell / 2, cy = y0 + r * cell + cell / 2 + off;
      const isWin = win && win.has(c + ',' + r), dim = win && !isWin;
      if (isWin) { g.fillStyle = '#FFC21A'; g.fillRect(x0 + c * cell + 6, y0 + r * cell + 6, cell - 12, cell - 12); g.strokeStyle = '#1A1A1A'; g.lineWidth = 3; g.strokeRect(x0 + c * cell + 6, y0 + r * cell + 6, cell - 12, cell - 12); }
      if (o.held && o.held[c % 3]) { g.fillStyle = 'rgba(255,194,26,.25)'; g.fillRect(x0 + c * cell + 3, y0 + r * cell, cell - 6, cell); }
      if (id) { const im = img('art/Symbols/' + id + '.png'); if (im.complete && im.naturalWidth) { g.globalAlpha = dim ? .35 : 1; const s = cell * (isWin ? .82 + .04 * Math.sin(now / 160) + .28 * Math.max(0, 1 - rt / 260) : .78); g.drawImage(im, cx - s / 2, cy - s / 2, s, s); g.globalAlpha = 1; } }
    }
    if (o.rusted && o.rusted[c % 3]) { g.fillStyle = 'rgba(150,80,30,.35)'; g.fillRect(x0 + c * cell + 3, y0, cell - 6, cell * n); g.fillStyle = '#7a3b10'; g.font = `bold ${cell * .2}px Bangers`; g.textAlign = 'center'; g.fillText('ROST', x0 + c * cell + cell / 2, y0 + cell * n / 2); }
  }
  // Gewinnlinien
  if (o.wins) for (let i = 0; i < o.wins.length; i++) {
    const w = o.wins[i]; if (w.cells.length < 2) continue; const cur = i === o.focus;
    const pts = w.cells.map(([c, r]) => [x0 + c * cell + cell / 2, y0 + r * cell + cell / 2]);
    for (const [col, lw] of [['#1A1A1A', cur ? 11 : 7], [(LINE(w.lid) || {}).col || '#FFC21A', cur ? 5 : 3]]) { g.strokeStyle = col; g.globalAlpha = cur ? 1 : .5; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    g.globalAlpha = 1;
    // Treffer-Schlag: weißer Slash fegt über die aktuelle Linie, Aufprall-Ringe an den Symbolen
    const ft = o.focusAt ? now - o.focusAt : 1e9;
    if (cur && ft < 420) {
      const k = Math.min(1, ft / 260), a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1];
      const hx = a[0] + dx * k, hy = a[1] + dy * k, tk = Math.max(0, k - .35), tx = a[0] + dx * tk, ty = a[1] + dy * tk, nl = Math.hypot(dx, dy) || 1, nx = -dy / nl * cell * .09, ny = dx / nl * cell * .09;
      g.save(); g.globalAlpha = 1 - Math.max(0, (ft - 260) / 160); g.fillStyle = '#fff'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx + nx, hy + ny); g.lineTo(hx + dx / nl * cell * .25, hy + dy / nl * cell * .25); g.lineTo(hx - nx, hy - ny); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    if (cur && ft < 700) { const q = ft / 700; g.save(); g.strokeStyle = (LINE(w.lid) || {}).col || '#FFC21A'; for (const p of pts) { g.globalAlpha = 1 - q; g.lineWidth = 6 * (1 - q) + 1; g.beginPath(); g.arc(p[0], p[1], cell * (.3 + .5 * q), 0, 7); g.stroke(); } g.restore(); }
  }
  // FREE-SPINS-Stempel
  if (o.scatter) { const fs = img('art/Symbols/freespins.png'); for (const k of o.scatter) { const c = Math.floor(k / 3), r = k % 3; if (fs.complete) g.drawImage(fs, x0 + c * cell + cell * .55, y0 + r * cell + cell * .05, cell * .42, cell * .42); } }
  if (o.word) { const pop = 1 + .6 * Math.max(0, 1 - rt / 220); g.save(); g.translate(x0 + cell * n * .75, y0 + cell * .35); g.rotate(-.12); g.scale(pop, pop); g.font = `800 ${cell * (o.huge ? .46 : .38)}px Rounded`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#1A1A1A'; g.strokeText(o.word, 0, 0); g.fillStyle = o.wordCol || '#FFC21A'; g.fillText(o.word, 0, 0); g.restore(); }
  if (o.freeWon) { g.save(); g.font = `${cell * .5}px Bangers`; g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#1A1A1A'; g.strokeText('FREE SPINS! +' + o.freeWon, W / 2, H / 2); g.fillStyle = '#FFC21A'; g.fillText('FREE SPINS! +' + o.freeWon, W / 2, H / 2); g.restore(); }
  return { x0, y0, cell };
}
const fx = { focus: -1, focusAt: 0 };
function drawReels() {
  if (!st.hasRun || screen !== 'game') return;
  const r = R(), L = st.last, showWins = awaitResolve && L && L.wins.length && !spinning;
  const winCells = showWins ? new Set(L.wins.flatMap(w => w.cells.map(([c, rr]) => c + ',' + rr))) : null;
  const now = performance.now(), res = awaitResolve && !spinning && L;
  const huge = res && L.wins.length && L.total >= st.target, big = res && L.wins.length && (L.total >= st.target * .4 || L.wins.length >= 3);
  const word = res ? (L.wins.length ? (huge ? 'ゴゴゴゴゴ!!!' : big ? 'ドドドドッ!!' : 'ドン!') : 'シーン…') : '';
  const focus = tally.focus >= 0 ? tally.focus : Math.floor(now / 1250) % Math.max(1, L ? L.wins.length : 1);
  if (!showWins) fx.focus = -1; else if (focus !== fx.focus) { fx.focus = focus; fx.focusAt = now; }
  const rt = res ? now - resolveAt : 1e9, kick = huge ? 9 : big ? 5 : L && L.wins && L.wins.length ? 2.5 : 0;
  const shake = spinning ? 1.2 : rt < 450 ? kick * (1 - rt / 450) : 0, speed = spinning ? .55 : big && rt < 1600 ? (huge ? .8 : .55) * (1 - rt / 1600) : 0;
  return drawMachine($('reels'), st.grid, r.field, { anim: reelAnim, winCells, wins: showWins ? L.wins : null, focus, focusAt: fx.focusAt, resolveAt: res ? resolveAt : 0, huge, shake: M().settings.reduce ? 0 : shake, speed, scatter: awaitResolve && !spinning ? r.scatter : null, freeWon: awaitResolve && !spinning && performance.now() - resolveAt < 3000 ? r.freeWon : 0, word, wordCol: L && !L.wins.length ? '#fff' : huge ? '#FF4A3D' : '#FFC21A', held: r.held, rusted: st.rusted });
}
function loop() { if (screen === 'game' && (spinning || awaitResolve)) drawReels(); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.addEventListener('resize', () => { if (screen === 'game') drawReels(); if (screen === 'menu') menuReels(); });
$('reels').addEventListener('click', e => {
  if (spinning || awaitResolve || !st.hasRun || R().phase !== 'blind' || !R().holds) return;   // Halten nur mit Halte-Upgrade
  const rect = e.target.getBoundingClientRect(), n = R().field, cell = Math.min(rect.width / n, rect.height / n), x0 = (rect.width - cell * n) / 2;
  const c = Math.floor((e.clientX - rect.left - x0) / cell); if (c < 0 || c >= n) return;
  cmd({ op: 'hold', c: c % 3 }); Snd.sfx(0); renderGame();
});

// ---------------- Drehen ----------------
let resolveAt = 0, resolveTimer = 0;
function speed() { const s = M().settings.speed; return s === 'langsam' ? 1.5 : s === 'schnell' ? .6 : s === 'turbo' ? .3 : 1; }
function doSpin() {
  if (!st.hasRun) return;
  if (R().phase === 'shop') return openShop();
  if (spinning) { if (reelAnim) for (const c of reelAnim.cols) c.stopAt = Math.min(c.stopAt, performance.now()); return; }
  if (awaitResolve) { tallySkip(); clearTimeout(resolveTimer); resolveTimer = setTimeout(resolve, 150); return; }
  if (!st.canSpin) return;
  const prevScore = R().score; const held = [...R().held];
  cmd({ op: 'spin' }); if (!st.res.ok) return;
  spinning = true; firedJokers.clear(); tallyClear(); tally.scoreFrom = prevScore;
  const n = R().field, sp = speed() * (M().settings.reduce ? .2 : 1), now = performance.now();
  reelAnim = { start: now, cols: [] };
  for (let c = 0; c < n; c++) reelAnim.cols.push({ stopAt: held[c % 3] ? now : now + (700 + c * 330) * sp, strip: (() => { const rl = R().reels[c] && R().reels[c].length ? R().reels[c] : R().reels[c % 3]; const f = rl.filter(Boolean); return f.length ? f : ['cherry']; })(), stopped: held[c % 3] });
  Snd.sfx(6); renderGame();
  const tick = () => {
    if (!spinning) return; const t = performance.now(); let all = true;
    for (const c of reelAnim.cols) { if (!c.stopped && t >= c.stopAt) { c.stopped = true; Snd.sfx(-1); } all = all && c.stopped; }
    if (!all) { Snd.sfx(-2); return setTimeout(tick, 75); }
    spinning = false; reelAnim = null; spinDone();
  };
  setTimeout(tick, 75);
}
function spinDone() {
  awaitResolve = true; resolveAt = performance.now();
  const L = st.last, r = R();
  // gewirkte Joker (Log-Einträge beginnen mit dem Namen)
  for (const j of r.jokers) { const d = J(j.id); if (!d) continue; const hit = L.wins.some(w => w.log.some(l => l.startsWith(d.name))) || L.slog.some(l => l.startsWith(d.name)); if (hit) firedJokers.add(j.id); }
  firedT = performance.now(); if (firedJokers.size) Snd.sfx(12);
  if (r.freeWon > 0) { Snd.sfx(15); toast(`FREE SPINS! +${r.freeWon} Freispiele`); }
  if (L.changes.some(c => c.by === 'hiro')) Snd.sfx(13); if (L.changes.some(c => c.by === 'mira')) Snd.sfx(14);
  const big = L.wins.length && (L.total >= st.target * .4 || L.wins.length >= 3);
  const started = tallyStart(L);
  if (!started) { if (L.wins.length) Snd.sfx(big ? 4 : 2, Math.floor(Math.log10(L.total + 1))); else Snd.sfx(7); if (L.money > 0) Snd.sfx(1); }
  autosave();
  renderGame();
  const reached = r.score >= st.target;
  const delay = reached ? 650 : !L.wins.length ? 450 : big ? 1200 : 800;
  const wait = () => { if (tally.running) return resolveTimer = setTimeout(wait, 100); resolveTimer = setTimeout(resolve, delay); };
  wait();
  if (reached && !tally.running) toast('Ziel erreicht! Runde geschafft');
}
function resolve() {
  if (!awaitResolve) return; awaitResolve = false;
  const wasStory = st.kind === 'story', ante = R().ante, bi = R().bi, mode = R().mode;
  cmd({ op: 'resolve' }); const end = st.res.end; autosave(true);
  if (end === 1 || end === 3) Snd.sfx(5); if (end === 2) Snd.sfx(3);
  onBlindResolved(end, { wasStory, ante, bi, mode });
}
function onBlindResolved(end, prev) {
  if (end === 2) { // verloren
    if (prev.wasStory) return playScenes([`ch${prev.ante}_defeat`], summaryScreen);
    return summaryScreen();
  }
  if ((end === 1 || end === 3) && prev.bi === 2) { Snd.sfx(11); setTimeout(() => toast('+1 Symbol-Kiste! Öffnen im Hauptmenü unter „Kisten“'), 1800); if (prev.ante === D.constants.finalAnte) setTimeout(() => toast('Run gewonnen: +1 Joker-Kiste!'), 4200); }
  if ((end === 1 || end === 3) && prev.wasStory && prev.bi === 2) {
    if (prev.ante >= D.constants.finalAnte) return playScenes([`ch${prev.ante}_outro`, 'epilog'], () => { cmd({ op: 'endRun' }); autosave(true); summaryScreen(); }, false);
    toast(`Kapitel ${prev.ante} abgeschlossen!`); return playScenes([`ch${prev.ante}_outro`], enterGame);
  }
  if ((end === 1 || end === 3) && st.kind === 'endless' && prev.bi === 2 && prev.ante === D.constants.finalAnte) { toast('Abschnitt 8 überstanden – es geht endlos weiter!'); renderGame(); return openShop(); }
  if (end === 1 || end === 3) {
    if (R().won && R().ante === D.constants.finalAnte && R().bi === 2) return confirmBox('Automat gemeistert!', 'Du hast alle 8 Abschnitte geschafft. Möchtest du endlos weiterspielen? Mit „Run beenden“ siehst du die Zusammenfassung.', () => openShop(), 'Endlos weiterspielen', 'Run beenden', () => { cmd({ op: 'endRun' }); autosave(true); summaryScreen(); });
    toast(end === 3 ? 'Vom Phönix gerettet!' : 'Blind geschafft!'); renderGame(); return openShop();
  }
  renderGame();
}
function afterNextBlind() {
  tallyClear();
  if (st.kind !== 'story') return bossIntro();
  if (R().bi === 0) { toast(`Kapitel ${R().ante}`); return playScenes([`ch${R().ante}_intro`], enterGame); }
  if (R().bi === 2) return playScenes([`ch${R().ante}_boss`], enterGame);
}
function villainOf(bossId) { const sb = (MODE('story') || {}).bosses || []; const i = sb.indexOf(bossId); const ch = i >= 0 ? STORY.chapters[i] : null; return ch ? ch.villain : ''; }
function bossIntro(force) {
  const band = $('boss-band'); if (!st.hasRun || !st.bossOn) { band.classList.add('hidden'); return; }
  const r = R(), b = BOSS(r.boss.id) || {}, v = villainOf(r.boss.id), ch = v && STORY.characters[v];
  band.innerHTML = `${ch ? `<img src="art/Story/${ch.art}.png">` : '<img src="art/Icons/jester.png" style="background:#fff">'}<div style="flex:1"><span class="caption red">BOSSKAMPF</span> <span class="bn">${esc(ch ? upper(ch.name) : upper(b.name))}</span><div class="hp"></div><div class="bt">${esc(bossText(r.boss.id))}</div></div><button class="btn primary">Los!</button>`;
  band.classList.remove('hidden'); Snd.sfx(10);
  band.querySelector('button').onclick = () => { band.classList.add('hidden'); Snd.sfx(0); };
}
// Hebel an der Seite des Automaten (3D-Render, 16 Bilder): antippen oder nach unten ziehen löst den Dreh aus
(() => {
  const lv = $('lever'), im = lv.querySelector('.lever-img'), NF = 16; let drag = null, anim = false, cur = 0;
  const set = p => { cur = Math.max(0, Math.min(1, p)); const f = Math.round(cur * (NF - 1)); im.style.backgroundPosition = `${(f / (NF - 1)) * 100}% 0`; };
  const tween = (from, to, ms, ease, done) => { const t0 = performance.now(); const st = () => { const k = Math.min(1, (performance.now() - t0) / ms); set(from + (to - from) * ease(k)); if (k < 1) requestAnimationFrame(st); else if (done) done(); }; requestAnimationFrame(st); };
  const back = k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  const fx = () => { lv.classList.remove('pulled'); void lv.offsetWidth; lv.classList.add('pulled'); };   // Speedlines + Lautwort beim Ziehen
  const pull = () => { if (anim) return; anim = true; fx(); tween(cur, 1, 150, k => k * k, () => { $('spin-btn').click(); tween(1, 0, 480, back, () => { anim = false; set(0); }); }); };
  lv.addEventListener('pointerdown', e => { if (anim) return; drag = { y: e.clientY, h: lv.offsetHeight || 200, p: 0 }; lv.setPointerCapture(e.pointerId); e.preventDefault(); });
  lv.addEventListener('pointermove', e => { if (!drag) return; drag.p = Math.max(0, Math.min(1, (e.clientY - drag.y) / (drag.h * 0.55))); set(drag.p); });
  const up = () => { if (!drag) return; const d = drag; drag = null; if (d.p > 0.45 || d.p < 0.05) pull(); else tween(cur, 0, 250, k => 1 - (1 - k) * (1 - k)); };
  lv.addEventListener('pointerup', up); lv.addEventListener('pointercancel', () => { drag = null; set(0); });
  set(0);
})();
// Handy: Antippen der oberen Anzeige öffnet ein Feld mit allen Details (Boss-Regel, Linien, letzter Dreh, Erklärung)
$('hud-stats').addEventListener('click', () => {
  if (!st.hasRun || !isPhone() || spinning) return;
  const r = R(), rule = st.bossOn ? bossText(r.boss.id) + (r.boss.extra ? ' + ' + bossText(r.boss.extra) : '') : '';
  openPanel('details', p => {
    p.appendChild(band(`Abschnitt ${r.ante}`, upper(blindName(r) || '')));
    if (rule) p.appendChild(h('p', 'red', `<b>Boss-Regel:</b> ${esc(rule)}`));
    p.appendChild(h('p', '', `<b>Punkte:</b> ${num(R().score)} von ${num(st.target)} · <b>Drehs:</b> ${r.spins} · <b>Geld:</b> $${r.money}${r.freeSpins > 0 ? ` · <b>Freispiele:</b> ${r.freeSpins}` : ''}`));
    p.appendChild(h('div', 'details-body', $('hud-info').innerHTML));
  });
});
$('spin-btn').onclick = () => { if (!$('boss-band').classList.contains('hidden')) { $('boss-band').classList.add('hidden'); return; } doSpin(); };
document.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
  const a = b.dataset.act; Snd.sfx(0);
  if (a === 'menu') { if (screen === 'game' && (spinning || awaitResolve)) return; autosave(true); menu(); }
  else if (a === 'swap') openSwap(); else if (a === 'cards') openCards(); else if (a === 'info') openInfo(); else if (a === 'settings') openSettings();
}));
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (typeof Guide !== 'undefined' && Guide.isOpen() && ['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); Guide.close(false); return; }
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!$('overlay').classList.contains('hidden')) return; if (screen === 'game') $('spin-btn').click(); if (screen === 'story') $('pg-next').click(); }
  if (e.code === 'KeyM' && st.meta) toggleMusic();
  if (e.code === 'Escape') { if (!$('overlay').classList.contains('hidden')) closePanel(); else if (screen === 'story') $('pg-skip').click(); }
});

// ---------------- Schrittweise Auswertung ----------------
const tally = { active: false, running: false, steps: [], shown: 0, stepT: 0, total: 0, sub: 0, totalT: 0, focus: -1, pulseId: '', pulseT: 0, scoreFrom: 0, last: 0 };
function tallyClear() { Object.assign(tally, { active: false, running: false, steps: [], shown: 0, focus: -1, pulseId: '' }); $('tally-wrap').classList.remove('show'); $('hud-info').classList.remove('hidden'); }
function jokerIdOfLog(log) { for (const j of R().jokers) { const d = J(j.id); if (d && log.startsWith(d.name + ' ')) return { id: j.id, name: d.name }; } return null; }
function tallyStart(L) {
  const mode = M().settings.tally || 'normal'; if (mode === 'aus' || !L.wins.length) return false;
  const S = []; tally.total = L.total; tally.sub = L.sum;
  L.wins.forEach((w, i) => {
    if (i >= 12) return;
    S.push({ k: 'head', win: i, l: `${(LINE(w.lid) || {}).name || 'Linie'} · ${w.kind === 'triple' ? '3×' : '2×'} ${(SYM(w.target) || {}).name || ''}`, r: `${num(w.chips0)} × ${dec(w.mult0)}`, chips: w.chips0, mult: w.mult0, dur: .4, col: (LINE(w.lid) || {}).col || '#1E5FB4' });
    w.log.forEach((lg, k) => { const jd = jokerIdOfLog(lg); const r = jd ? lg.slice(jd.name.length + 1) : ''; const tr = w.trail[k] || [w.chips, w.mult]; S.push({ k: 'joker', win: i, id: jd ? jd.id : '', l: jd ? jd.name : lg, r, chips: tr[0], mult: tr[1], dur: .3, col: r.includes('Chips') ? '#1A6BD9' : r.startsWith('x') ? '#8E2EBF' : '#E53935' }); });
    const lastM = w.trail.length ? w.trail[w.trail.length - 1][1] : w.mult0;
    if (lastM > 0 && Math.abs(w.mult / lastM - 1) > .02) S.push({ k: 'rule', win: i, l: 'Boss-Regel (Mult)', r: '×' + dec(w.mult / lastM), dur: .25, col: w.mult < lastM ? '#D32F2F' : '#18904F', chips: w.chips, mult: w.mult });
    if (w.retrig > 1) S.push({ k: 'rule', win: i, l: 'Doppelt gezählt', r: '×' + w.retrig, dur: .25, col: '#E53935', chips: w.chips, mult: w.mult * w.retrig });
    const raw = w.chips * w.mult, fac = raw > 0 ? w.score / (raw * Math.max(1, w.retrig)) : 1;
    if (Math.abs(fac - 1) > .02) S.push({ k: 'rule', win: i, l: w.wf < 1 ? 'Zusatzfenster' : fac < 1 ? 'Boss-Regel' : 'Boss-Bonus', r: '×' + dec(fac), dur: .25, col: fac < 1 ? '#D32F2F' : '#18904F', chips: w.chips, mult: w.mult * w.retrig * fac });
    S.push({ k: 'score', win: i, l: 'Treffer', r: '= ' + num(w.score), dur: .32, chips: w.chips, mult: w.mult * w.retrig * fac });
  });
  if (L.wins.length > 12) { const rest = L.wins.slice(12).reduce((a, w) => a + w.score, 0); S.push({ k: 'score', l: `+ ${L.wins.length - 12} weitere Treffer`, r: '= ' + num(rest), dur: .4 }); }
  S.push({ k: 'sub', l: 'ZWISCHENSUMME', r: num(L.sum), dur: .4, mult: 1 });
  let prod = 1;
  for (const s of L.slog) { const p = s.lastIndexOf(' x'); if (p <= 0) continue; const v = parseFloat(s.slice(p + 2)); if (!(v > 0)) continue; prod *= v; const jd = jokerIdOfLog(s); S.push({ k: 'spinx', id: jd ? jd.id : '', l: s.slice(0, p), r: '×' + dec(v), mult: prod, dur: .36, col: '#8E2EBF' }); }
  const want = L.sum > 0 ? L.total / L.sum : 1;
  if (L.sum > 0 && Math.abs(want / prod - 1) > .01) S.push({ k: 'spinx', l: want / prod > 1 ? 'Kombo & Turbo' : 'Hausvorteil', r: '×' + dec(want / prod), mult: want, dur: .36, col: '#8E2EBF' });
  S.push({ k: 'total', l: 'GESAMT', r: num(L.total), mult: want, dur: .95 });
  if (L.money > 0) S.push({ k: 'money', l: 'Geld', r: '+$' + L.money, dur: .3, col: '#E53935' });
  const sum = S.reduce((a, s) => a + s.dur, 0), sp = mode === 'schnell' ? .45 : 1, cap = sp >= .99 ? 6 : 2.5, k = Math.min(sp, cap / Math.max(.01, sum));
  S.forEach(s => s.dur = Math.max(.07, s.dur * k));
  Object.assign(tally, { active: true, running: true, steps: S, shown: 0, stepT: 0, totalT: 0, last: performance.now(), focus: -1 });
  $('tally-wrap').classList.add('show'); $('hud-info').classList.add('hidden');
  requestAnimationFrame(tallyTick); return true;
}
function tallyShownTotal() { const ti = tally.steps.findIndex(s => s.k === 'total'); if (ti < 0 || tally.shown <= ti) return 0; const t = Math.min(1, tally.totalT); return tally.total * (1 - Math.pow(1 - t, 3)); }
function tallySkip() { if (!tally.running) return; tally.shown = tally.steps.length; tally.totalT = 1; tally.running = false; tally.hideAt = performance.now() + 2500; Snd.sfx(4, 1); tallyRender(); renderGame(); }
function tallyTick(t) {
  if (!tally.running) return;
  const dt = Math.min(.1, (t - tally.last) / 1000); tally.last = t; tally.stepT += dt;
  if (tally.shown > 0 && tally.steps[tally.shown - 1].k === 'total') tally.totalT = Math.min(1, tally.totalT + dt / Math.max(.05, tally.steps[tally.shown - 1].dur));
  const d = tally.shown === 0 ? .05 : tally.steps[tally.shown - 1].dur;
  if (tally.stepT >= d) {
    tally.stepT = 0; const s = tally.steps[tally.shown++];
    if (s.id) { tally.pulseId = s.id; tally.pulseT = performance.now(); }
    tally.focus = s.win >= 0 && s.k !== 'sub' ? s.win : (s.k === 'joker' ? tally.focus : -1);
    const snd = { head: -1, joker: 12, rule: -1, score: 2, sub: 8, spinx: 14, total: s.k === 'total' && Math.log10(s.mult * tally.sub + 1) >= 4 ? 4 : 2, money: 1 }[s.k];
    Snd.sfx(snd, s.k === 'score' ? Math.min(tally.shown, 8) : 0);
    if (tally.shown >= tally.steps.length) { tally.running = false; tally.totalT = 1; tally.hideAt = performance.now() + 3500; if (R() && R().score >= st.target) toast('Ziel erreicht! Runde geschafft'); }
  }
  tallyRender(); const sb = $('score-big'); if (sb) { sb.textContent = num(shownScore()); $('score-bar').style.width = Math.min(100, shownScore() / Math.max(1, st.target) * 100) + '%'; } renderStatus();
  if (tally.running) requestAnimationFrame(tallyTick);
}
function tallyRender() {
  const box = $('tally-wrap'); const S = tally.steps; let rows = '';
  const first = Math.max(0, tally.shown - 9);
  for (let i = first; i < tally.shown; i++) {
    const s = S[i], nw = i === tally.shown - 1 && tally.running;
    const art = s.id ? `<img src="art/Jokers/${s.id}.png" style="width:20px;height:20px;vertical-align:middle;margin-right:4px">` : '';
    const val = s.k === 'total' ? num(tallyShownTotal()) : s.r;
    const cls = s.k === 'sub' || s.k === 'total' ? 'trow big' : 'trow ' + s.k;
    rows += `<div class="${cls}${nw ? ' new' : ''}"><span class="tl">${s.k === 'head' ? `<i style="background:${s.col}"></i>` : ''}${art}${esc(s.l)}</span><span class="tr" style="color:${s.k === 'total' ? 'var(--red)' : s.col || 'inherit'}">${esc(val)}</span></div>`;
  }
  const cur = S[Math.max(0, tally.shown - 1)] || {}; const spinPhase = ['sub', 'spinx', 'total', 'money'].includes(cur.k) || tally.shown === 0;
  let A = cur.chips, B = cur.mult, LA = 'CHIPS', LB = 'MULT';
  if (spinPhase) { A = tally.sub; B = 1; for (let i = 0; i < tally.shown; i++) if (S[i].k === 'spinx' || S[i].k === 'total') B = S[i].mult; LA = 'SUMME'; LB = 'DREH ×'; }
  if (tally.shown === 0 && S.length) { A = S[0].chips; B = S[0].mult; LA = 'CHIPS'; LB = 'MULT'; }
  const tot = tallyShownTotal(), showTot = tot > 0 || !tally.running;
  box.innerHTML = `<div class="ink-panel tallyp"><div class="tb"><span>AUSWERTUNG</span>${tally.running ? '<small>Tippen = überspringen</small>' : ''}</div><div class="trows">${rows}</div>
    <div class="cm"><div class="vb chips"><small>${LA}</small><b>${num(A)}</b></div><span>×</span><div class="vb mult"><small>${LB}</small><b>${dec(B)}</b></div></div>
    <div class="ttot" style="color:${showTot ? (tally.total >= st.target ? 'var(--mint)' : 'var(--red)') : 'var(--faint)'}">${showTot ? '= ' + num(tot) : 'GESAMT ?'}</div></div>`;
}
$('tally-wrap').addEventListener('click', () => { if (tally.running) { tallySkip(); } });
