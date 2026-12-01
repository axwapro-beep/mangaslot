// MangaSlot Web – Fenster (Shop, Editor, Karten, Übersicht, Einstellungen), Fortschritt, Zusammenfassung, Manga-Seiten.
'use strict';
let panelKind = '', backToShop = false;
function openPanel(kind, build, wide) {
  const p = $('panel'), same = panelKind === kind && !$('overlay').classList.contains('hidden'), keep = same ? p.scrollTop : 0;
  if (panelKind === 'shop' && (kind === 'editor' || kind === 'cards')) backToShop = true;   // aus dem Shop geöffnet → danach zurück in den Shop
  else if (kind === 'shop') backToShop = false;
  tipHide(); panelKind = kind; p.className = 'ink-panel panel pk-' + kind + (wide ? ' wide' : ''); p.innerHTML = ''; build(p);
  $('overlay').classList.remove('hidden'); runFits(p); refit(p); p.scrollTop = keep;   // nach Kauf/Umbau bleibt die Scroll-Position erhalten
}
function closePanel() {
  tipHide(); $('overlay').classList.add('hidden'); const wasKind = panelKind; panelKind = '';
  if (backToShop && wasKind !== 'shop' && typeof R === 'function' && st.hasRun && R().phase === 'shop' && screen === 'game') { backToShop = false; return openShop(); }
  backToShop = false;
  if (typeof renderGame === 'function' && screen === 'game') renderGame();
}
$('overlay').addEventListener('click', e => { if (e.target.id === 'overlay' && panelKind !== 'shop' && panelKind !== 'confirm') closePanel(); });
function band(eye, title, closeLabel = 'Schließen', onClose = closePanel) {
  const b = h('div', 'title-band', `<span class="eye">${esc(eye)}</span><h2>${esc(title)}</h2>`);
  if (closeLabel) { const c = h('button', 'btn', esc(closeLabel)); c.onclick = () => { Snd.sfx(0); onClose(); }; b.appendChild(c); }
  return b;
}
// Gesperrte Knöpfe bleiben antippbar und sagen, warum es gerade nicht geht (statt still nichts zu tun)
function button(label, cls, fn, disabled, why) {
  const b = h('button', 'btn ' + (cls || '') + (disabled ? ' off' : ''), esc(label)); b.setAttribute('aria-disabled', disabled ? 'true' : 'false');
  b.onclick = () => { if (disabled) { Snd.sfx(7); toast(why || offReason(label)); return; } Snd.sfx(0); fn(); }; return b;
}
function offReason(label) {
  if (/zu teuer|würfeln/i.test(label)) return 'Dafür reicht dein Geld nicht.';
  if (/Gekauft/.test(label)) return 'Schon gekauft.';
  if (/Sammlung voll/.test(label)) return 'Alle Joker-Plätze und die Reserve sind voll. Verkaufe zuerst einen Joker (Karten).';
  if (/Karten voll/.test(label)) return 'Alle Kartenplätze sind voll. Setze zuerst eine Karte ein.';
  if (st.hasRun && !st.canEquip) return 'Das geht nur im Shop oder vor dem ersten Dreh eines Blinds.';
  return 'Das geht gerade nicht.';
}
function confirmBox(title, text, yes, yesLabel = 'Ja', noLabel = 'Abbrechen', no) {
  openPanel('confirm', p => {
    p.appendChild(band('Bestätigen', title, null));
    p.appendChild(h('p', 'muted', esc(text)));
    const r = h('div', 'rowbtns'); r.appendChild(button(noLabel, '', () => { closePanel(); if (no) no(); })); const y = button(yesLabel, 'primary grow', () => { closePanel(); yes(); }); r.appendChild(y); p.appendChild(r);
  });
}

// ---------------- Shop ----------------
function itemKind(it) { if (it.t === 'joker') return 'Joker · ' + rarName(J(it.id).rar); if (it.t === 'sym') return 'Symbol · ' + rarName(SYM(it.id).rar); if (it.t === 'lvl') return 'Symbol-Level'; if (it.t === 'line') return 'Gewinnlinie'; if (it.t === 'slot') return 'Walzenplatz'; if (it.t === 'upg') return 'Automaten-Upgrade'; if (it.id === 'feld6') return 'Verbrauchskarte · Einmalig'; return 'Verbrauchskarte · ' + rarName(CARD(it.id).rar); }
function itemColor(it) { if (it.t === 'joker') return RAR[J(it.id).rar]; if (it.t === 'sym') return RAR[SYM(it.id).rar]; if (it.t === 'cons') return RAR[CARD(it.id).rar]; return 'var(--cyan)'; }
function itemName(r, it) { if (it.t === 'joker') return J(it.id).name; if (it.t === 'sym') return SYM(it.id).name; if (it.t === 'lvl') return `${SYM(it.id).name} Level ${(r.lvl[it.id] || 0) + 1}`; if (it.t === 'line') return LINE(it.id).name; if (it.t === 'slot') return `Walze ${it.reel + 1}: Platz ${r.reels[it.reel].length + 1}`; if (it.t === 'upg') return `${UPG(it.id).name} (${(r.upg[it.id] || 0) + 1}/${UPG(it.id).max})`; return CARD(it.id).name; }
function itemFx(it) { if (it.t === 'joker') return J(it.id).fx; if (it.t === 'sym') { const s = SYM(it.id); return `${s.chips} Chips. ${s.fx}`; } if (it.t === 'lvl') return `+${SYM(it.id).lc || 0} Chips pro Symbol im Treffer, auf allen Walzen.`; if (it.t === 'line') return 'Wird ab sofort auf dem 3×3-Ergebnis ausgewertet.'; if (it.t === 'slot') return 'Zusätzlicher freier Platz auf dem Walzenstreifen. Im Editor belegen.'; if (it.t === 'upg') return UPG(it.id).fx; return CARD(it.id).fx; }
function itemArt(it) { if (it.t === 'joker') return `art/Jokers/${it.id}.png`; if (it.t === 'sym' || it.t === 'lvl') return `art/Symbols/${it.id}.png`; if (it.t === 'line') return 'art/Icons/line.png'; if (it.t === 'slot') return 'art/Icons/slot.png'; if (it.t === 'upg') return 'art/Icons/upg.png'; return `art/Icons/${it.id}.png`; }
function comboPartner(d) { if (!d || !d.combo) return ''; const p = J(d.combo); return M().disc && M().disc.joker && M().disc.joker.includes(d.combo) ? p.name : '?'; }
function openShop() {
  openPanel('shop', p => {
    const r = R();
    p.appendChild(band('Zwischen den Blinds', `SHOP · $${r.money}`, 'Schließen'));
    if (r.cash && r.cash.name && r.phase === 'shop') { const c = r.cash; p.appendChild(h('div', 'cash', `<span>${esc(c.name)} +$${c.reward}</span><span>Drehs +$${c.left}</span><span>Zinsen +$${c.interest}</span>${tip(`Belohnung für ${c.name}: +$${c.reward}\nÜbrige Drehs: +$${c.left}\nZinsen auf dein Geld: +$${c.interest}\n\nTippe auf ein Angebot, um seine ganze Beschreibung zu lesen.`, 'Dein Verdienst')}`)); }
    // gleiche Auswahl wie am PC: alle Joker, 2 Symbole, 1 Ausbau, 1 Verbrauchskarte
    const show = []; r.shop.forEach((it, i) => { if (it.t === 'joker') show.push(i); });
    let n = 0; r.shop.forEach((it, i) => { if (it.t === 'sym' && n < 2) { show.push(i); n++; } });
    let best = -1; for (const pr of ['line', 'upg', 'slot', 'lvl']) { if (best >= 0) break; r.shop.forEach((it, i) => { if (best < 0 && it.t === pr && !st.shopBlocked[i]) best = i; }); }
    for (const pr of ['line', 'upg', 'slot', 'lvl']) { if (best >= 0) break; r.shop.forEach((it, i) => { if (best < 0 && it.t === pr) best = i; }); }
    if (best >= 0) show.push(best);
    const ci = r.shop.findIndex(it => it.t === 'cons'); if (ci >= 0) show.push(ci);
    const owned = new Set([...r.jokers, ...r.bench].map(j => j.id)), inShop = new Set(r.shop.filter(it => it.t === 'joker' && !it.sold).map(it => it.id));
    const grid = h('div', 'shop-grid'); grid.dataset.fit = 'shop';
    for (const i of show) {
      const it = r.shop[i], blk = st.shopBlocked[i] || '', can = !it.sold && !blk && r.money >= it.price;
      const d = it.t === 'joker' ? J(it.id) : null, combo = d && !it.sold && d.combo ? (owned.has(d.combo) ? 2 : inShop.has(d.combo) ? 1 : 0) : 0, cj = combo ? J(d.combo) : null;
      const cp = d && !combo ? comboPartner(d) : '';
      const e = h('div', 'item tiptap' + (combo ? ' combo' : '') + (it.sold ? ' sold' : ''));
      const comboTxt = combo ? `${combo === 2 ? 'Mit deinem ' : 'Mit '}${cj.name}: ${d.comboFx}` : '';
      e.dataset.tipt = itemName(r, it); e.dataset.tip = `${itemKind(it)}\n${itemFx(it)}${comboTxt ? '\n\n★ KOMBO: ' + comboTxt : cp ? '\n\nKombo-Partner: ' + cp : ''}`;
      e.innerHTML = `${cp ? `<span class="ctag caption gold">KOMBO: ${esc(upper(cp))}</span>` : ''}<img class="ia" src="${itemArt(it)}" onerror="this.src='art/Icons/upg.png'">
        ${combo ? `<span class="caption ${combo === 2 ? 'red' : ''} combo-banner">★ ${combo === 2 ? 'KOMBO MIT DEINEM JOKER!' : 'KOMBO-PAAR IM SHOP!'}</span><div class="red cfx" style="font-size:11px;font-weight:800">${esc(comboTxt)}</div>` : `<span class="kind" style="color:${itemColor(it)}">${esc(itemKind(it))}</span>`}
        <div class="nm">${esc(itemName(r, it))}</div><div class="fx">${esc(itemFx(it))}</div>`;
      e.appendChild(button(it.sold ? 'Gekauft' : blk ? blk : r.money < it.price ? `$${it.price} · zu teuer` : `Kaufen · $${it.price}`, can ? 'primary' : '', () => {
        const feld = it.t === 'cons' && it.id.startsWith('feld');
        cmd({ op: 'buy', i }); if (st.res.ok) { Snd.sfx(1); if (feld) toast(`Feld ausgebaut: ${R().field}×${R().field}`); autosave(); openShop(); renderGame(); }
      }, !can));
      grid.appendChild(e);
    }
    p.appendChild(grid);
    const nb = r.bi === 2 ? r.ante + 1 : r.ante, nbi = (r.bi + 1) % 3, next = nbi === 2 ? (BOSS(r.nextBoss) || {}).name : D.blinds[nbi];
    const tgt = JSON.parse(Core.target(nb, nbi, r.mode)).t;
    const row = h('div', 'rowbtns');
    row.appendChild(button(`Neu würfeln · $${r.reroll}`, '', () => { cmd({ op: 'reroll' }); if (st.res.ok) { autosave(); openShop(); } }, r.money < r.reroll));
    row.appendChild(button('Editor', '', openEditor)); row.appendChild(button('Karten', '', () => openCards()));
    row.appendChild(button(`WEITER: ${upper(next || '')} · ZIEL ${num(tgt)}`, 'success grow', () => { cmd({ op: 'nextBlind' }); autosave(true); closePanel(); renderGame(); afterNextBlind(); }));
    p.appendChild(row);
  });
}

// ---------------- Editor ----------------
let edSel = null, edInv = '', edHelp = null;
function openEditor() {
  if (!st.hasRun) return;
  if (!st.draft) { cmd({ op: 'editBegin' }); edSel = null; edInv = ''; }
  openPanel('editor', p => {
    const r = R(), dr = st.draft;
    p.appendChild(band('Walzen umbauen', 'AUTOMATEN-EDITOR', 'Schließen', () => { cmd({ op: 'editCancel' }); closePanel(); }));
    const hint = edSel ? `PLATZ ${edSel[1] + 1} AUF WALZE ${edSel[0] + 1} GEWÄHLT · ANDEREN PLATZ ANTIPPEN = TAUSCHEN · INVENTAR-SYMBOL = EINSETZEN` : edInv ? 'SYMBOL AUS DEM INVENTAR GEWÄHLT · JETZT EINEN PLATZ ANTIPPEN' : 'ANTIPPEN · PLATZ ↔ PLATZ TAUSCHEN · INVENTAR → PLATZ EINSETZEN · GRÜN = GERADE SICHTBAR';
    const helpTxt = 'Walzen: Jede Spalte ist eine Walze, jedes Feld ein Platz. Grün = gerade im Fenster sichtbar.\nTauschen: Einen Platz antippen, dann einen zweiten (auch auf einer anderen Walze).\nEinsetzen: Ein Symbol im Inventar antippen, dann einen Platz. Das alte Symbol kommt ins Inventar.\nLeeren / Verkaufen: Platz antippen → „Platz leeren“. Inventar-Symbol antippen → „verkaufen“ (halber Wert).\nWirkung: Zeigt sofort Treffer-Chance, Punkte und Geld pro Dreh. ▲ besser, ▼ schlechter.\nFertig: „ÜBERNEHMEN“ speichert, „Verwerfen“ lässt alles wie vorher.\n\nTipp: Je öfter ein starkes Symbol auf allen Walzen liegt, desto öfter triffst du es. ROST-Walzen sind gesperrt, „WIE 1/2/3“-Walzen sind Kopien.';
    const hb0 = h('div', 'ed-bar', `<span class="caption ed-hint${edSel || edInv ? ' red' : ' idle'}">${esc(hint)}</span><span class="ed-short">${edSel ? `Platz ${edSel[1] + 1} · Walze ${edSel[0] + 1} gewählt` : edInv ? 'Symbol gewählt → Platz antippen' : 'Platz antippen = auswählen'}</span>${tip(helpTxt, 'So funktioniert der Editor')}`);
    p.appendChild(hb0);
    // Erklärung im Spiel: beim ersten Öffnen aufgeklappt, danach über „? SO GEHT'S“
    if (edHelp === null) edHelp = !localStorage.getItem('mangaslot.edhelp');
    const hb = button(edHelp ? '✕ ERKLÄRUNG SCHLIESSEN' : "? SO GEHT'S", 'ed-helpbtn', () => { edHelp = !edHelp; localStorage.setItem('mangaslot.edhelp', '1'); openEditor(); }); p.appendChild(hb);
    if (edHelp) p.appendChild(h('div', 'ink-panel ed-help', `<span class="caption gold">SO FUNKTIONIERT DER EDITOR</span>
      <ol><li><b>Walzen:</b> Jede Spalte ist eine Walze, jedes Feld ein Platz. <b class="mint">Grün</b> = gerade im Fenster sichtbar.</li>
      <li><b>Tauschen:</b> Einen Platz antippen, dann einen zweiten (auch auf einer anderen Walze).</li>
      <li><b>Einsetzen:</b> Ein Symbol im <b>Inventar</b> antippen, dann einen Platz. Das alte Symbol kommt ins Inventar.</li>
      <li><b>Leeren / Verkaufen:</b> Platz antippen → „Platz leeren“. Inventar-Symbol antippen → „verkaufen“ (halber Wert).</li>
      <li><b>Wirkung des Umbaus:</b> Zeigt sofort Treffer-Chance, Punkte und Geld pro Dreh. <b class="mint">▲</b> besser, <b class="red">▼</b> schlechter.</li>
      <li><b>Fertig:</b> „UMBAU ÜBERNEHMEN“ speichert. „Verwerfen“ lässt alles wie vorher.</li></ol>
      <div class="muted" style="font-size:12px">Tipp: Je öfter ein starkes Symbol auf allen Walzen liegt, desto öfter triffst du es. Schwache Symbole loszuwerden lohnt sich oft. ROST-Walzen sind gesperrt, „WIE 1/2/3“-Walzen sind Kopien.</div>`));
    const NR = Math.max(3, r.field), wrap = h('div', 'ed'), reelsBox = h('div', 'ed-reels'); reelsBox.style.setProperty('--n', NR); reelsBox.style.marginTop = '12px';
    for (let c = 0; c < NR; c++) {
      const src = c % 3, shift = 3 * Math.floor(c / 3), ghost = c >= 3, N = dr.reels[src].length, len = r.reels[src].length, rust = st.rusted[src];
      const col = h('div', 'ink-panel ed-col ' + (c % 2 ? 'tilt-r' : 'tilt-l'), `<span class="caption ${ghost ? 'gold' : rust ? 'red' : ''}">${ghost ? `WALZE ${c + 1} (WIE ${src + 1})` : `WALZE ${c + 1}${rust ? ' · ROST' : ''}`}</span>`);
      col.style.marginTop = '6px';
      for (let k = 0; k < N; k++) {
        const i = ghost ? (k + shift) % N : k, x = dr.reels[src][i], id = symId(x), sd = id ? SYM(id) : null;
        const vis = len > 0 && (((k - r.tops[src]) % len) + len) % len < r.field;
        const sel = edSel && edSel[0] === src && edSel[1] === i;
        const cell = h('div', 'ecell' + (vis ? ' vis' : '') + (sel ? ' sel' : '') + (ghost ? ' ghost' : ''), `<span class="no">${i + 1}</span>${id ? `<img src="art/Symbols/${id}.png" style="border-color:${RAR[sd ? sd.rar : 0]}">` : '<span style="width:38px;text-align:center" class="faint">frei</span>'}<span><div class="en">${esc(sd ? sd.name : 'Freier Platz')}</div><div class="er" style="color:${sd ? RAR[sd.rar] : 'var(--faint)'}">${sd ? esc(rarName(sd.rar)) : ''}</div></span>`);
        if (rust) cell.style.opacity = .45;
        cell.title = id ? JSON.parse(Core.inst(x)).name + '\n' + (sd ? sd.fx : '') : 'Freier Platz';
        cell.onclick = () => {
          if (rust) return; Snd.sfx(0);
          if (edInv) { cmd({ op: 'editPlace', c: src, i, inv: edInv }); edInv = ''; edSel = null; }
          else if (!edSel) edSel = [src, i];
          else if (edSel[0] === src && edSel[1] === i) edSel = null;
          else { cmd({ op: 'editSwap', c1: edSel[0], i1: edSel[1], c2: src, i2: i }); edSel = null; }
          openEditor();
        };
        col.appendChild(cell);
      }
      reelsBox.appendChild(col);
    }
    wrap.appendChild(reelsBox);
    const side = h('div', 'ed-side'); side.style.marginTop = '12px';
    const invBox = h('div', 'ink-panel ed-invbox', '<span class="caption mint">INVENTAR<span class="ed-long"> · ANTIPPEN = AUSWÄHLEN</span></span>'); invBox.style.padding = '12px';
    const inv = h('div', 'inv'); inv.style.marginTop = '8px';
    if (!dr.inv.length) inv.innerHTML = '<span class="faint">Leer. Symbole kaufst du im Shop.</span>';
    for (const [key, cnt] of dr.inv) { const id = symId(key), c = h('div', 'icell' + (edInv === key ? ' sel' : ''), `<img src="art/Symbols/${id}.png">×${cnt}`); c.title = JSON.parse(Core.inst(key)).name; c.onclick = () => { Snd.sfx(0); if (edSel) { cmd({ op: 'editPlace', c: edSel[0], i: edSel[1], inv: key }); edSel = null; } else edInv = edInv === key ? '' : key; openEditor(); }; inv.appendChild(c); }
    invBox.appendChild(inv); side.appendChild(invBox);
    if (edSel && dr.reels[edSel[0]][edSel[1]]) side.appendChild(button('Platz leeren (ins Inventar)', '', () => { cmd({ op: 'editClear', c: edSel[0], i: edSel[1] }); edSel = null; openEditor(); }));
    if (edInv && !edSel) { const ii = JSON.parse(Core.inst(edInv)); side.appendChild(button(`${ii.name} verkaufen · +$${Math.max(1, Math.floor(ii.value / 2))}`, 'danger', () => { cmd({ op: 'editSell', inv: edInv }); edInv = ''; Snd.sfx(1); openEditor(); })); }
    const A = dr.base, B = dr.now; const kpi = (l, a, b, pct, money) => { const f = v => pct ? dec(v * 100) + ' %' : money ? '$' + dec(v) : num(v); const col = b > a + 1e-9 ? 'var(--mint)' : b < a - 1e-9 ? 'var(--coral)' : 'var(--ink)'; return `<div class="kpi"><div><div class="eyebrow">${l}</div><small class="muted">vorher ${f(a)}</small></div><div class="v" style="color:${col}">${f(b)}${b > a + 1e-9 ? ' ▲' : b < a - 1e-9 ? ' ▼' : ''}</div></div>`; };
    const perList = Object.entries(B.per).map(([l, v]) => `${(LINE(l) || {}).name} ${dec(v * 100)} %`), per = perList.map(esc).join('   ');
    const k = h('div', 'ink-panel ed-kpi', `<span class="caption red">WIRKUNG DES UMBAUS ${tip('Trefferchance je Linie:\n' + perList.join('\n') + '\n\n▲ besser als vorher, ▼ schlechter. „vorher“ = Stand vor dem Umbau.', 'Wirkung des Umbaus', 'light')}</span>${kpi('Treffer-Chance', A.hit, B.hit, true)}${kpi('Ø Punkte pro Dreh', A.ev, B.ev)}${kpi('Ø Geld pro Dreh', A.money, B.money, false, true)}<div class="muted ed-per" style="font-size:12px">Trefferchance je Linie: ${per}</div>`); k.style.padding = '12px'; k.style.marginTop = '14px';
    side.appendChild(k);
    const rb = h('div', 'rowbtns ed-btns'); rb.style.flexDirection = 'column';
    rb.appendChild(button('UMBAU ÜBERNEHMEN', 'success big', () => { cmd({ op: 'editCommit' }); if (st.res.ok) { toast('Automat umgebaut'); autosave(); } closePanel(); renderGame(); }));
    rb.appendChild(button('Verwerfen', '', () => { cmd({ op: 'editCancel' }); closePanel(); }));
    side.appendChild(rb); wrap.appendChild(side); p.appendChild(wrap);
  }, true);
}

// ---------------- Karten / Joker ----------------
function openJoker(bench, i) { openCards(null, { bench, i }); }
let cardTarget = null;
function openCards(consIdx, sel) {
  openPanel('cards', p => {
    const r = R();
    p.appendChild(band('Deine Sammlung im Run', 'KARTEN'));
    if (sel) {
      const list = sel.bench ? r.bench : r.jokers, j = list[sel.i]; if (!j) return openCards();
      const d = J(j.id), show = (sel.bench ? st.benchShow : st.jokerShow)[sel.i] || '';
      const box = h('div', 'entry'); box.innerHTML = `<img src="art/Jokers/${j.id}.png" style="width:110px;height:110px"><div><div class="t" style="font-size:22px;color:${RAR[d.rar]}">${esc(d.name)}</div><div class="eyebrow">${esc(rarName(d.rar))}${show ? ' · ' + esc(show) : ''}</div><p>${esc(d.fx)}</p>${d.combo ? `<p class="red"><b>Kombo mit ${esc(comboPartner(d))}:</b> ${esc(comboPartner(d) === '?' ? '???' : d.comboFx)}</p>` : ''}<p class="muted">${sel.bench ? 'Liegt in der Reserve und wirkt erst, wenn du ihn ausrüstest.' : `Platz ${sel.i + 1} von ${st.jokerSlots}. Joker wirken von oben nach unten.`}</p></div>`;
      p.appendChild(box);
      const rb = h('div', 'rowbtns'), can = st.canEquip;
      if (sel.bench) rb.appendChild(button('Ausrüsten', 'success', () => { cmd({ op: 'equip', i: sel.i }); autosave(); openCards(); renderGame(); }, !can || r.jokers.length >= st.jokerSlots));
      else {
        rb.appendChild(button('Nach oben', '', () => { cmd({ op: 'moveJoker', from: sel.i, to: sel.i - 1 }); autosave(); openCards(null, { bench: false, i: sel.i - 1 }); renderGame(); }, sel.i === 0 || !can));
        rb.appendChild(button('Nach unten', '', () => { cmd({ op: 'moveJoker', from: sel.i, to: sel.i + 1 }); autosave(); openCards(null, { bench: false, i: sel.i + 1 }); renderGame(); }, sel.i >= r.jokers.length - 1 || !can));
        rb.appendChild(button('In die Reserve', '', () => { cmd({ op: 'toBench', i: sel.i }); autosave(); openCards(); renderGame(); }, !can || r.bench.length >= D.constants.benchSlots));
      }
      rb.appendChild(button(`Verkaufen · +$${Math.max(1, Math.floor(d.price / 2))}`, 'danger', () => confirmBox('Joker verkaufen?', `${d.name} wird verkauft.`, () => { cmd({ op: 'sellJoker', bench: sel.bench, i: sel.i }); Snd.sfx(1); autosave(); renderGame(); openCards(); }), !can));
      rb.appendChild(button('Zurück', 'grow', () => openCards()));
      p.appendChild(rb);
      if (!can) p.appendChild(h('p', 'muted', 'Ausrüsten und Tauschen ist im Shop oder vor dem ersten Dreh eines Blinds möglich.'));
      return;
    }
    // Übersicht
    p.appendChild(h('div', 'eyebrow mint', `Ausgerüstete Joker · ${r.jokers.length}/${st.jokerSlots} ${tip('Ausgerüstete Joker wirken dauerhaft auf jeden Dreh, von oben nach unten. Antippen zum Verschieben, Ablegen in die Reserve oder Verkaufen.', 'Joker')}`));
    const g = h('div', 'grid3 cards-grid'); g.style.margin = '8px 0 14px';
    r.jokers.forEach((j, i) => { const d = J(j.id), e = h('div', 'entry', `<img src="art/Jokers/${j.id}.png"><div><div class="t" style="color:${RAR[d.rar]}">${i + 1}. ${esc(d.name)}</div><div class="s">${esc(d.fx)}</div></div>`); e.style.cursor = 'pointer'; e.onclick = () => openCards(null, { bench: false, i }); g.appendChild(e); });
    if (!r.jokers.length) g.appendChild(h('div', 'faint', 'Noch keine Joker. Im Shop gibt es welche.'));
    p.appendChild(g);
    p.appendChild(h('div', 'eyebrow', `Reserve · ${r.bench.length}/${D.constants.benchSlots} ${tip('Joker in der Reserve haben keine Wirkung, bis du sie ausrüstest. Ausrüsten geht im Shop oder vor dem ersten Dreh eines Blinds.', 'Reserve')}`));
    const gb = h('div', 'grid3 cards-grid'); gb.style.margin = '8px 0 14px';
    r.bench.forEach((j, i) => { const d = J(j.id), e = h('div', 'entry', `<img src="art/Jokers/${j.id}.png"><div><div class="t">${esc(d.name)}</div><div class="s">${esc(d.fx)}</div></div>`); e.style.cursor = 'pointer'; e.onclick = () => openCards(null, { bench: true, i }); gb.appendChild(e); });
    if (!r.bench.length) gb.appendChild(h('div', 'faint', 'Die Reserve ist leer.'));
    p.appendChild(gb);
    p.appendChild(h('div', 'eyebrow cyan', `Verbrauchskarten · ${r.cons.length}/${D.constants.cardSlots} ${tip('Verbrauchskarten wirken einmal und sind danach weg. Tippe eine Karte an, um ihre Wirkung zu lesen.', 'Verbrauchskarten')}`));
    const gc = h('div', 'grid3 cards-grid cons-grid'); gc.style.marginTop = '8px';
    r.cons.forEach((id, i) => {
      const c = CARD(id), e = h('div', 'entry tiptap', `<img src="art/Icons/${id}.png" onerror="this.src='art/Icons/upg.png'"><div><div class="t" style="color:${RAR[c.rar]}">${esc(c.name)}</div><div class="s">${esc(c.fx)}</div></div>`);
      e.dataset.tipt = c.name; e.dataset.tip = c.fx;
      const sym = c.kind === 'symbol';
      e.appendChild(button(sym ? 'Ziel wählen' : 'Einsetzen', 'primary', () => { if (sym) openTarget(i); else { cmd({ op: 'useCard', i }); toast(st.res.msg || (st.res.ok ? 'Karte eingesetzt' : r.phase === 'shop' ? 'Diese Karte wirkt im Blind. Setze sie nach „WEITER“ vor dem Drehen ein.' : 'Geht gerade nicht')); autosave(); renderGame(); openCards(); } }));
      gc.appendChild(e);
    });
    if (!r.cons.length) gc.appendChild(h('div', 'faint', 'Keine Verbrauchskarten. Im Shop gibt es welche.'));
    p.appendChild(gc);
    if (consIdx != null && r.cons[consIdx] && CARD(r.cons[consIdx]).kind === 'symbol') openTarget(consIdx);
  });
}
function openTarget(ci) {
  openPanel('target', p => {
    const r = R(), c = CARD(r.cons[ci]);
    p.appendChild(band('Ziel für die Karte wählen', c.name, 'Zurück', () => openCards()));
    p.appendChild(h('p', 'muted', esc(c.fx)));
    const apply = (fromReel, rc, slot, inv) => { cmd({ op: 'applyCard', i: ci, fromReel, c: rc, slot, inv }); if (st.res.ok) { toast(`${JSON.parse(Core.inst(st.res.before || '')).name || ''} → ${JSON.parse(Core.inst(st.res.after || '')).name || ''}`); Snd.sfx(14); autosave(); renderGame(); openCards(); } else toast('Hier nicht möglich'); };
    for (let rc = 0; rc < 3; rc++) {
      p.appendChild(h('div', 'eyebrow mint', `Walze ${rc + 1}${st.rusted[rc] ? ' · Rost' : ''}`));
      const row = h('div', 'inv'); row.style.margin = '6px 0 12px';
      r.reels[rc].forEach((x, i) => { if (!x) return; const id = symId(x); const e = h('div', 'icell', `<img src="art/Symbols/${id}.png">Platz ${i + 1}`); e.title = JSON.parse(Core.inst(x)).name; e.onclick = () => { if (!st.rusted[rc]) apply(true, rc, i, ''); }; row.appendChild(e); });
      p.appendChild(row);
    }
    const invList = Array.isArray(r.inv) ? r.inv : Object.entries(r.inv || {}).filter(([, c]) => c > 0);   // Inventar kommt als Objekt {Symbol: Anzahl}
    if (invList.length) {
      p.appendChild(h('div', 'eyebrow', 'Inventar'));
      const row = h('div', 'inv'); invList.forEach(([key, cnt]) => { const e = h('div', 'icell', `<img src="art/Symbols/${symId(key)}.png">×${cnt}`); e.onclick = () => apply(false, -1, -1, key); row.appendChild(e); }); p.appendChild(row);
    }
  });
}

// ---------------- Übersicht ----------------
function openInfo() {
  openPanel('info', p => {
    const r = R(); p.appendChild(band('Dein Automat', 'ÜBERSICHT'));
    const cnt = {}; for (const reel of r.reels) for (const x of reel) if (x) { const id = symId(x); cnt[id] = (cnt[id] || 0) + 1; }
    const ups = Object.entries(r.upg || {}).filter(([, v]) => v > 0).map(([k, v]) => `${esc((UPG(k) || {}).name)} ${v}/${(UPG(k) || {}).max}`).join(' · ');
    p.appendChild(h('p', 'info-sum', `<b>Linien:</b> ${r.lines.map(l => esc(LINE(l).name)).join(', ')}<br><b>Upgrades:</b> ${ups || 'keine'}<br><b>Feld:</b> ${r.field}×${r.field}`));
    const g = h('div', 'grid3 info-grid'); g.dataset.fit = 'info';
    for (const s of D.symbols) if (cnt[s.id]) { const e = h('div', 'entry tiptap', `<img src="art/Symbols/${s.id}.png"><div><div class="t" style="color:${RAR[s.rar]}">${esc(s.name)} ×${cnt[s.id]}</div><div class="s">${s.chips + (r.lvl[s.id] || 0) * (s.lc || 0)} Chips${r.lvl[s.id] ? ' · Level ' + r.lvl[s.id] : ''}<span class="sfx"> · ${esc(s.fx)}</span></div></div>`); e.dataset.tipt = s.name; e.dataset.tip = s.fx; g.appendChild(e); }
    p.appendChild(h('div', 'eyebrow', `Symbole auf den Walzen ${tip('Tippe ein Symbol an, um seine Wirkung zu lesen.')}`)); p.appendChild(g);
  });
}

// ---------------- Einstellungen ----------------
function openSettings() {
  openPanel('settings', p => {
    const s = M().settings; p.appendChild(band('Ton, Tempo, Account', 'EINSTELLUNGEN'));
    const row = (l, sub, ctrl) => { const r = h('div', 'setrow', `<div class="l"><b>${l}</b> ${tip(sub, l)}</div>`); r.appendChild(ctrl); p.appendChild(r); };
    const slider = (key) => { const i = h('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = s[key]; i.oninput = () => { cmd({ op: 'settings', set: { [key]: +i.value } }); Snd.volume(); }; i.onchange = () => { autosave(); Snd.sfx(0); }; return i; };
    const cycle = (key, vals, names) => { const k = Math.max(0, vals.indexOf(s[key])); return button(names[k], '', () => { cmd({ op: 'settings', set: { [key]: vals[(k + 1) % vals.length] } }); autosave(); openSettings(); }); };
    row('Musik an/aus', 'Schaltet die Hintergrundmusik ganz ab oder wieder ein.', button(s.music > .001 ? 'AN' : 'AUS', s.music > .001 ? 'success' : '', () => { toggleMusic(); openSettings(); }));
    row('Musik-Lautstärke', 'Die Musikschleife im Hintergrund leiser oder lauter.', slider('music'));
    row('Soundeffekte', 'Walzen, Gewinne, Knöpfe.', slider('sfx'));
    row('Walzentempo', 'Wie lange ein Dreh dauert.', cycle('speed', ['langsam', 'normal', 'schnell', 'turbo'], ['Langsam', 'Normal', 'Schnell', 'Turbo']));
    row('Punkte-Auswertung', 'Treffer, Joker und Multiplikatoren nacheinander zeigen. Tippen überspringt.', cycle('tally', ['normal', 'schnell', 'aus'], ['Normal', 'Schnell', 'Aus']));
    row('Reduzierte Bewegung', 'Walzen stoppen fast sofort.', button(s.reduce ? 'AN' : 'AUS', s.reduce ? 'success' : '', () => { cmd({ op: 'settings', set: { reduce: !s.reduce } }); autosave(); openSettings(); }));
    row('Account', Api.guest ? 'Gast: Spielstand nur auf diesem Gerät.' : `Angemeldet als ${Api.user}. Spielstand wird online gespeichert.`, button(Api.guest ? 'Anmelden' : 'Abmelden', Api.guest ? 'primary' : 'danger', () => { closePanel(); if (Api.guest) { Api.logout(); loginScreen(); } else logout(); }));
    if (st.hasRun && screen === 'game') row('Run beenden', 'Der aktuelle Run endet, die Zusammenfassung erscheint.', button('Run beenden', 'danger', () => confirmBox('Run beenden?', 'Der aktuelle Run endet.', () => { cmd({ op: 'endRun' }); autosave(true); summaryScreen(); })));
  });
}

// ---------------- Zusammenfassung ----------------
function summaryScreen() {
  closePanel(); show('summary'); const s = st.summary; const box = $('summary');
  if (!s) return menu();
  const mode = MODE(s.mode) || {}, title = s.won ? 'GEWONNEN!' : mode.kind === 'endless' ? `ENDLOS: ABSCHNITT ${s.ante}` : 'RUN VORBEI';
  box.innerHTML = '';
  box.appendChild(band(s.won ? 'Automat gemeistert' : 'Zusammenfassung', title, null));
  box.appendChild(h('p', 'muted', s.byChoice ? 'Run beendet.' : `${num(s.score)} von ${num(s.target)} Punkten – ${esc(s.blindName)}, Abschnitt ${s.ante}.`));
  box.appendChild(h('div', 'tiles', `<div class="tile"><div class="eyebrow">Abschnitt</div><div class="v red">${s.ante}</div></div><div class="tile"><div class="eyebrow">Punkte</div><div class="v">${num(s.total)}</div></div><div class="tile"><div class="eyebrow">Bester Dreh</div><div class="v mint">${num(s.bestSpin)}</div></div><div class="tile"><div class="eyebrow">Geld</div><div class="v red">$${num(s.money)}</div></div>`));
  if (s.jokers.length) box.appendChild(h('div', '', `<div class="eyebrow">Deine Joker</div>${s.jokers.map(id => `<img src="art/Jokers/${id}.png" title="${esc((J(id) || {}).name)}" style="width:52px;margin:4px">`).join('')}`));
  if (s.syms.length) box.appendChild(h('div', '', `<div class="eyebrow">Deine Symbole</div>${s.syms.map(id => `<img src="art/Symbols/${id}.png" style="width:40px;margin:3px">`).join('')}`));
  if (s.unl.length) box.appendChild(h('p', 'mint', '<b>Neu: ' + s.unl.map(u => esc((IDX.achievements[u] || {}).name || u)).join(', ') + '</b>'));
  const rb = h('div', 'rowbtns');
  rb.appendChild(button('Hauptmenü', '', () => { cmd({ op: 'clearSummary' }); menu(); }));
  rb.appendChild(button('NOCHMAL', 'primary grow', () => { cmd({ op: 'clearSummary' }); startMode(s.mode, true); }));
  box.appendChild(rb);
  Snd.track(s.won ? 'victory' : 'menu');
}

// ---------------- Fortschritt ----------------
let progTab = 'story', colCat = 'joker';
function progress(tab) {
  progTab = tab || progTab; show('progress'); const m = M(), unl = m.unlocked || [];
  const tabs = $('prog-tabs'); tabs.innerHTML = '';
  for (const [id, n] of [['story', 'Story & Endlos'], ['col', 'Sammlung'], ['stats', 'Statistiken'], ['unl', 'Freischaltungen']]) { const b = button(n, 'tab' + (progTab === id ? ' on' : ''), () => progress(id)); tabs.appendChild(b); }
  const c = $('prog-content'); c.innerHTML = '';
  const disc = (t, id) => !!(m.disc && m.disc[t] && m.disc[t].includes(id));
  if (progTab === 'story') {
    const done = (m.stats && (m.stats.storyChapters || m.stats.story_chapters)) || 0, g = h('div', 'grid3');
    STORY.chapters.forEach(ch => {
      const open = done >= ch.n - 1, ok = done >= ch.n, vil = STORY.characters[ch.villain];
      const e = h('div', 'entry' + (open ? '' : ' locked'), `<img src="${open ? 'art/Story/' + vil.art + '.png' : 'art/Icons/lock.png'}"><div><div class="t" style="color:${ok ? 'var(--mint)' : 'inherit'}">Kapitel ${ch.n} · ${open ? esc(ch.title) : '???'}</div><div class="s">${ok ? 'Boss besiegt: ' + esc(vil.name) : open ? 'Als Nächstes im Story-Modus' : 'Noch gesperrt'}</div></div>`);
      const btns = h('div', 'rowbtns'); btns.style.marginTop = '4px';
      for (const [lbl, id] of [['Anfang', 'intro'], ['Boss', 'boss'], ['Ende', 'outro']]) { const sid = `ch${ch.n}_${id}`; btns.appendChild(button(disc('scene', sid) ? lbl : '?', '', () => playScenes([sid], () => progress('story'), false), !disc('scene', sid))); }
      e.querySelector('div').appendChild(btns); g.appendChild(e);
    });
    g.dataset.fit = 'pstory'; g.classList.add('pstory'); c.appendChild(g);
    c.appendChild(h('div', 'tiles ptiles', `<div class="tile"><div class="eyebrow">Höchster Abschnitt</div><div class="v red">${num((m.stats || {}).endless_bestAnte)}</div></div><div class="tile"><div class="eyebrow">Meiste Punkte</div><div class="v">${num((m.stats || {}).endless_bestScore)}</div></div><div class="tile"><div class="eyebrow">Größter Dreh</div><div class="v mint">${num((m.stats || {}).endless_bestSpin)}</div></div><div class="tile"><div class="eyebrow">Endlos-Runs</div><div class="v">${num((m.stats || {}).endless_runs)}</div></div>`));
  } else if (progTab === 'col') {
    setTimeout(() => Tut.event('collection'), 0);
    const cats = h('div', 'tabs'); for (const [id, n] of [['joker', 'Joker'], ['kombo', 'Kombos'], ['sym', 'Symbole'], ['cons', 'Karten'], ['upg', 'Upgrades'], ['boss', 'Bosse']]) cats.appendChild(button(n, 'tab' + (colCat === id ? ' on' : ''), () => { colCat = id; progress('col'); }));
    c.appendChild(cats);
    const items = []; let known = 0;
    const entry = (art, ok, t, s, col) => `<div class="entry tiptap${ok ? '' : ' locked'}" data-tipt="${esc(t)}" data-tip="${esc(s)}">${art ? `<img src="${art}">` : '<img src="art/Icons/lock.png">'}<div><div class="t" style="color:${col || 'inherit'}">${esc(t)}</div><div class="s">${esc(s)}</div></div></div>`;
    const lockText = l => { const a = IDX.achievements[l]; return a ? `Freischaltung „${a.name}“: ${a.desc}` : 'Gesperrt'; };
    // Joker als Kartenraster: entdeckt = Karte, unentdeckt = Silhouette, gesperrt = Schloss (antippen zeigt Details)
    if (colCat === 'joker') for (let rr = 3; rr >= 0; rr--) for (const j of D.jokers) if (j.rar === rr) { const o = isJokerOwned(j, unl), d = disc('joker', j.id); if (d) known++; const tip = !o ? 'Gesperrt · ' + rarName(j.rar) + '\n' + lockText(j.lock) : !d ? 'Unentdeckt · ' + rarName(j.rar) + '\nTaucht im Shop auf.' : j.name + ' · ' + rarName(j.rar) + '\n' + j.fx; items.push(`<div class="jtile tiptap ${!o ? 'lock' : !d ? 'silh' : 'ok'}" style="border-color:${d ? RAR[j.rar] : 'var(--line)'}" title="${esc(tip)}" data-tip="${esc(tip)}"><img src="${o ? `art/Jokers/${j.id}.png` : 'art/Icons/lock.png'}" loading="lazy"></div>`); }
    if (colCat === 'kombo') for (const j of D.jokers) { if (!j.combo || j.combo < j.id) continue; const pj = J(j.combo); if (!pj) continue; const a = disc('joker', j.id), b = disc('joker', pj.id); if (a && b) known++; const half = (d, ok) => ok ? `<div><img src="art/Jokers/${d.id}.png"><div style="font-size:11px;font-weight:800;color:${RAR[d.rar]}">${esc(d.name)}</div></div>` : '<div><div class="q">?</div><div class="faint" style="font-size:11px">???</div></div>'; items.push(`<div class="combo-card${a && b ? ' done' : ''}"><div class="pair">${half(j, a)}<b style="font-family:Bangers;font-size:26px;color:${a && b ? 'var(--red)' : 'var(--faint)'}">+</b>${half(pj, b)}</div><div style="font-size:11px;margin-top:6px" class="${a && b ? 'red' : 'muted'}">${a && b ? esc(j.comboFx) : a || b ? 'Ein Partner fehlt noch. Er taucht im Shop häufiger auf, wenn du den anderen hast.' : 'Unentdeckte Kombo'}</div></div>`); }
    if (colCat === 'sym') for (const s of D.symbols) { const o = isOwned(s, unl), d = disc('sym', s.id); if (d) known++; items.push(!o ? entry(null, false, 'Gesperrtes Symbol', lockText(s.lock)) : !d ? entry(null, false, 'Unentdecktes Symbol', 'Verfügbar, erscheint im Shop.') : entry(`art/Symbols/${s.id}.png`, true, `${s.name} · ${s.chips} Chips`, s.fx, RAR[s.rar])); }
    if (colCat === 'cons') for (const cd of D.cards) { const d = disc('cons', cd.id); if (d) known++; items.push(d ? entry(`art/Icons/${cd.id}.png`, true, cd.name, cd.fx, RAR[cd.rar]) : entry(null, false, 'Unentdeckte Karte', 'Erscheint im Shop.')); }
    if (colCat === 'upg') for (const u of D.upgrades) { const o = isOpen(u.lock, unl), d = disc('upg', u.id); if (d) known++; items.push(!o ? entry(null, false, 'Gesperrtes Upgrade', lockText(u.lock)) : entry('art/Icons/upg.png', d, d ? `${u.name} · max. ${u.max}` : 'Unentdecktes Upgrade', d ? u.fx : 'Erscheint im Shop.')); }
    if (colCat === 'boss') for (const b of D.bosses) { const d = disc('boss', b.id); if (d) known++; items.push(entry('art/Icons/jester.png', d, d ? b.name : 'Unbekannter Boss', d ? b.desc.replace('{line}', 'eine Linie').replace('{reel}', 'X').replace('{sym}', 'dein häufigstes Symbol') : 'Begegne ihm in einem Boss Blind.', d ? 'var(--coral)' : '')); }
    c.appendChild(h('div', '', `<span class="pill red">${known} von ${items.length} entdeckt</span>`));
    const g = h('div', colCat === 'joker' ? 'jgrid' : colCat === 'kombo' ? 'grid3 kgrid' : 'grid3 cgrid'); g.style.marginTop = '10px'; g.dataset.fit = 'col-' + colCat; g.innerHTML = items.join(''); c.appendChild(g);
  } else if (progTab === 'stats') {
    const s = m.stats || {}; const rows = [['Runs', s.runs], ['Siege', s.wins], ['Niederlagen', s.losses], ['Bester Abschnitt', s.bestAnte], ['Größter Dreh', s.bestSpin], ['Drehs gesamt', s.spins], ['Bosse besiegt', s.bossWins], ['Spielzeit (Min.)', Math.round((s.time || 0) / 60)]];
    c.appendChild(h('div', 'tiles stiles', rows.map(([l, v]) => `<div class="tile"><div class="eyebrow">${l}</div><div class="v">${num(v || 0)}</div></div>`).join('')));
  } else {
    const g = h('div', 'grid3 cgrid'); g.dataset.fit = 'unl';
    for (const a of D.achievements) { const ok = unl.includes(a.id); g.appendChild(h('div', 'entry tiptap' + (ok ? '' : ' locked'), `<img src="art/Icons/${ok ? 'upg' : 'lock'}.png"><div><div class="t" style="color:${ok ? 'var(--mint)' : 'inherit'}">${esc(a.name)}</div><div class="s">${esc(a.desc)}</div></div>`)); g.lastChild.dataset.tipt = a.name; g.lastChild.dataset.tip = a.desc; }
    c.appendChild(g);
  }
  runFits($('scr-progress')); refit($('scr-progress'));
}

// ---------------- Manga-Seiten ----------------
const LAYOUT = { '1': ['1fr', '1fr', ['1/2/2/3']], '2h': ['1fr 1fr', '1fr', ['1/1/2/2', '1/2/2/3']], '2v': ['1fr', '1fr 1fr', ['1/1/2/2', '2/1/3/2']], '3': ['1fr 1fr', '1.1fr 1fr', ['1/1/2/3', '2/1/3/2', '2/2/3/3']], '4': ['1fr 1fr', '1fr 1fr', ['1/1/2/2', '1/2/2/3', '2/1/3/2', '2/2/3/3']] };
let scene = null;
function sceneDef(id) { if (STORY.scenes[id]) return STORY.scenes[id]; const m = /^ch(\d+)_(\w+)$/.exec(id); if (!m) return null; const ch = STORY.chapters.find(c => c.n === +m[1]); return ch && ch.scenes[m[2]] ? ch.scenes[m[2]] : null; }
function playScenes(ids, then, onlyUnseen = true) {
  const m = M(), seen = id => m.disc && m.disc.scene && m.disc.scene.includes(id);
  const play = ids.filter(id => sceneDef(id) && (!onlyUnseen || !seen(id)));
  if (!play.length) { then && then(); return; }
  for (const id of play) cmd({ op: 'discover', type: 'scene', id }); autosave();
  const f0 = play[0]; Snd.track(f0.endsWith('_boss') ? 'boss' : f0.endsWith('_outro') ? 'victory' : 'story'); Snd.sfx(9);
  scene = { pages: play.flatMap(id => sceneDef(id)), i: 0, then };
  closePanel(); show('story'); renderPage();
}
function renderPage() {
  const pg = scene.pages[scene.i], L = LAYOUT[pg.layout] || LAYOUT['3'], box = $('page');
  box.style.gridTemplateColumns = L[0]; box.style.gridTemplateRows = L[1]; box.innerHTML = '';
  (pg.panels || []).forEach((pn, k) => {
    const e = h('div', 'mpanel bg-' + (pn.bg || 'tone')); e.style.gridArea = L[2][k] || 'auto'; e.style.animationDelay = (k * .18) + 's';
    const ch = pn.art && STORY.characters[pn.art];
    e.innerHTML = `${ch ? `<img class="ch ${pn.pos || 'center'}" src="art/Story/${ch.art}.png">` : ''}${pn.caption ? `<div class="cap">${esc(pn.caption)}</div>` : ''}${(pn.bubbles || []).map(b => `<div class="bub"><b>${esc(upper((STORY.characters[b.who] || {}).name || ''))}</b>${esc(b.text)}</div>`).join('')}${pn.sfx ? `<div class="sfx">${esc(pn.sfx)}</div>` : ''}`;
    box.appendChild(e);
  });
  $('pg-num').innerHTML = `<span class="pgw">SEITE </span>${scene.i + 1} / ${scene.pages.length}`; $('pg-prev').disabled = scene.i === 0;
}
$('pg-next').onclick = () => { if (!scene) return; Snd.sfx(8); if (scene.i < scene.pages.length - 1) { scene.i++; renderPage(); } else endScene(); };
$('pg-prev').onclick = () => { if (scene && scene.i > 0) { scene.i--; Snd.sfx(8); renderPage(); } };
$('pg-skip').onclick = () => endScene();
$('page').onclick = () => $('pg-next').click();
function endScene() { const t = scene && scene.then; scene = null; if (t) t(); else menu(); }

let lastMusic = .35;
function toggleMusic() { const s = M().settings; if (s.music > .001) { lastMusic = s.music; cmd({ op: 'settings', set: { music: 0 } }); } else cmd({ op: 'settings', set: { music: lastMusic > .001 ? lastMusic : .35 } }); Snd.volume(); autosave(); toast(M().settings.music > .001 ? 'Musik an' : 'Musik aus'); }
['mute-game', 'mute-menu'].forEach(id => { const b = $(id); if (b) b.onclick = () => { toggleMusic(); b.classList.toggle('mute-off', M().settings.music <= .001); }; });

// ---------------- Kisten (Freischalt-System) ----------------
// Symbol-Kiste: alle freischaltbaren Symbole (nie die Startsymbole), Seltenheit nach Gewicht. Joker-Kiste: nur legendäre Joker.
// Bekommen: Symbol-Kiste je besiegtem Boss, Joker-Kiste je gewonnenem Run. Duplikate geben Splitter, Kisten kosten Splitter.
function crateCfg() { return Object.assign({ symWeights: [55, 25, 15, 5], jokerRar: 3, costSym: 5, costJoker: 15 }, D.crates || {}); }
function crateCount(type) { const s = (M() && M().stats) || {}; return Math.max(0, Math.round(s[type === 'joker' ? 'crateJoker' : 'crateSym'] || 0)); }
function crateShards() { return Math.max(0, Math.round((st.prog || {}).coins || 0)); }   // Kisten kosten Manga Coins
function cratePool(type) { const c = crateCfg(), F = (st.prog || {}).features || {}; return type === 'joker' ? D.jokers.filter(j => j.rar === c.jokerRar) : D.symbols.filter(s => s.lock && (s.rar < 3 || F.legendSyms)); }
function crateOwned(type) { const unl = M().unlocked || []; return cratePool(type).filter(it => type === 'joker' ? isJokerOwned(it, unl) : isOwned(it, unl)).length; }
function crateBox(type, big) { return `<div class="crate ${type}${big ? ' big' : ''}"><div class="lid"></div><div class="body"><span>${type === 'joker' ? 'J' : '★'}</span></div></div>`; }
function openCrates() {
  openPanel('crates', p => {
    const c = crateCfg(), sh = crateShards();
    p.appendChild(band('Freischalten', 'KISTEN'));
    p.appendChild(h('div', 'shards', `<span class="coin">C</span><b>${num(sh)}</b> Manga Coins `+ tip('Jede Kiste schaltet einen Gegenstand dauerhaft frei. Neue Symbole tauchen danach im Shop auf, neue Joker im Joker-Angebot. Kisten kaufst du mit Manga Coins, doppelte Gegenstände geben Coins zurück. Gratis-Kisten gibt es für jedes abgeschlossene Kapitel und jeden besiegten Boss.\n\nAlles Freigeschaltete findest du unter Fortschritt → Sammlung.', 'So funktionieren Kisten')));
    const g = h('div', 'crate-grid');
    for (const type of ['sym', 'joker']) {
      const n = crateCount(type), pool = cratePool(type), own = crateOwned(type), cost = type === 'joker' ? c.costJoker : c.costSym, F = (st.prog || {}).features || {}, open = type === 'joker' ? F.jokerCrates : F.symCrates;
      const tipTxt = type === 'joker' ? 'Enthält nur legendäre Joker. Bevorzugt Joker, die du noch nicht hast.' : `Enthält alle ${pool.length} freischaltbaren Symbole.\nChance: Gewöhnlich ${c.symWeights[0]} % · Ungewöhnlich ${c.symWeights[1]} % · Selten ${c.symWeights[2]} % · Legendär ${c.symWeights[3]} %`;
      const info = type === 'joker' ? `Nur legendäre Joker · ${own}/${pool.length} freigeschaltet. Bevorzugt Joker, die du noch nicht hast.`
        : `${pool.length} freischaltbare Symbole · ${own}/${pool.length} freigeschaltet.<br>Chance: Gewöhnlich ${c.symWeights[0]} % · Ungewöhnlich ${c.symWeights[1]} % · Selten ${c.symWeights[2]} % · Legendär ${c.symWeights[3]} %`;
      const card = h('div', 'ink-panel crate-card', `${crateBox(type)}<div class="ct">${type === 'joker' ? 'JOKER-KISTE' : 'SYMBOL-KISTE'} ${tip(tipTxt, type === 'joker' ? 'Joker-Kiste' : 'Symbol-Kiste')}</div><div class="cown">${own}/${pool.length} freigeschaltet</div><div class="cn">${n} vorhanden</div><div class="ci">${info}</div><div class="cw muted">${open ? 'Gratis-Kisten gibt es für jedes abgeschlossene Kapitel.' : '🔒 Kaufen ab ' + levelName(((st.prog || {}).unlockAt || {})[type === 'joker' ? 'jokerCrates' : 'symCrates'])}</div>`);
      const rb = h('div', 'rowbtns');
      rb.appendChild(button(n ? 'ÖFFNEN' : 'Keine Kiste', 'primary grow', () => crateOpen(type), !n, 'Keine Kiste vorhanden. Kaufe eine mit Manga Coins oder schließe ein Kapitel ab.'));
      rb.appendChild(button(`Kaufen · ${cost} Coins`, '', () => { cmd({ op: 'buyCrate', type }); if (st.res.ok) { Snd.sfx(1); autosave(true); openCrates(); } }, !open || sh < cost, !open ? 'Noch gesperrt.' : `Du brauchst ${cost} Manga Coins (du hast ${sh}).`));
      card.appendChild(rb); g.appendChild(card);
    }
    p.appendChild(g);
    p.appendChild(h('div', 'muted crate-tipline', 'Tipp: Alles Freigeschaltete findest du unter Fortschritt → Sammlung.'));
  });
}
function crateOpen(type) {
  cmd({ op: 'openCrate', type, seed: (Date.now() ^ (Math.random() * 1e9)) | 0 }); const r = st.res;
  if (!r.ok) { toast('Keine Kiste vorhanden.'); return; }
  autosave(true);
  const isJ = r.type === 'joker', d = isJ ? J(r.id) : SYM(r.id);
  openPanel('crates', p => {
    const stage = h('div', 'crate-stage', `<div class="burst"></div>${crateBox(type, true)}<div class="reveal"></div>`); p.appendChild(stage);
    Snd.sfx(6);
    setTimeout(() => { stage.classList.add('open'); Snd.sfx(r.dup ? 2 : (r.rar >= 3 ? 4 : 11), 1); }, 1100);
    const rev = stage.querySelector('.reveal');
    rev.innerHTML = `<div class="rv-card" style="border-color:${RAR[r.rar]}"><img src="${isJ ? 'art/Jokers/' : 'art/Symbols/'}${r.id}.png"></div>
      <div class="rv-tag" style="background:${RAR[r.rar]}">${esc(rarName(r.rar))} · ${isJ ? 'Joker' : 'Symbol'}</div>
      <div class="rv-name">${esc(d ? d.name : r.id)}</div><div class="rv-fx">${esc(d ? (isJ ? d.fx : d.chips + ' Chips. ' + d.fx) : '')}</div>
      <div class="rv-new ${r.dup ? 'dup' : ''}">${r.dup ? `SCHON VORHANDEN · +${r.shards} MANGA COINS` : 'NEU FREIGESCHALTET!'}</div>`;
    const rb = h('div', 'rowbtns'); rb.style.justifyContent = 'center';
    if (crateCount(type)) rb.appendChild(button('Nächste öffnen', 'primary', () => crateOpen(type)));
    rb.appendChild(button('Zurück zu den Kisten', '', () => openCrates()));
    p.appendChild(rb);
  });
}

// ---------------- Fortschritt: Manga Coins, Level, Freischaltungen, Herausforderungen ----------------
const FEAT_NAME = { coins: 'Manga Coins', symCrates: 'Symbol-Kisten', collection: 'Sammlung & Fortschritt', challenges: 'Herausforderungen', jokerCrates: 'Joker-Kisten', legendSyms: 'Legendäre Symbole in Kisten', endless: 'Endlos-Modus' };
function levelName(l) { if (l <= 0) return 'dem Tutorial'; const c = Math.floor((l - 1) / 3) + 1, b = (l - 1) % 3 + 1; return `Kapitel ${c} · Level ${b}`; }
function curLevel() { const L = (st.prog || {}).levels || 0; return Math.min(24, L + 1); }
function isJokerOwned(j, unl) { return j.rar === crateCfg().jokerRar ? unl.includes('#' + j.id) : isOwned(j, unl); }
function nextUnlock() { const P = st.prog || {}, ua = P.unlockAt || {}; let best = null; for (const f in ua) if (!(P.features || {})[f] && FEAT_NAME[f] && (!best || ua[f] < ua[best])) best = f; return best ? { f: best, name: FEAT_NAME[best], at: ua[best] } : null; }
function renderMenuProgress() {
  const P = st.prog || {}, L = P.levels || 0, cl = curLevel(), ch = Math.floor((cl - 1) / 3) + 1, lv = (cl - 1) % 3 + 1;
  const pct = Math.round(L / 24 * 100), nx = nextUnlock(), open = (P.challenges || []).filter(c => !c.done).length;
  const foot = $('menu-foot'); foot.className = 'mprog ink-panel';
  foot.innerHTML = `<div class="mp-head"><span>${P.tutDone ? (L >= 24 ? 'STORY ABGESCHLOSSEN' : `KAPITEL ${ch} · LEVEL ${lv}/3`) : 'TUTORIAL'}</span><b>${pct} %</b></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="mp-grid"><div><span class="coin">C</span><b>${num(P.coins || 0)}</b> Manga Coins</div><div><b>${P.symOwned || 0}</b>/${D.symbols.length} Symbole</div><div><b>${P.jokerOwned || 0}</b>/${D.jokers.length} Joker</div><div>${(P.features || {}).challenges ? `<b>${open}</b> Herausforderungen offen` : 'Herausforderungen 🔒'}</div></div>
    <div class="mp-next">${nx ? `Nächste Freischaltung: <b>${esc(nx.name)}</b> nach ${levelName(nx.at)}` : 'Alles freigeschaltet!'}</div>`;
  foot.onclick = () => openProgressInfo();
}
let progInfoTab = 'unl';
function openProgressInfo(tab) {
  progInfoTab = tab || progInfoTab;
  openPanel('proginfo', p => {
    const P = st.prog || {}, ua = P.unlockAt || {}, F = P.features || {};
    p.appendChild(band('Dein Weg', 'FORTSCHRITT'));
    const tabs = h('div', 'tabs pi-tabs');
    for (const [id, n] of [['unl', 'Freischaltungen'], ['chg', F.challenges ? `Herausforderungen · ${(P.challenges || []).filter(c => !c.done).length} offen` : 'Herausforderungen 🔒']]) tabs.appendChild(button(n, 'tab' + (progInfoTab === id ? ' on' : ''), () => openProgressInfo(id)));
    tabs.insertAdjacentHTML('beforeend', tip('Jedes Story-Level gibt beim ersten Abschluss Manga Coins, jedes Kapitel einen Bonus und eine Gratis-Kiste. Mit Coins öffnest du Kisten und schaltest Symbole und legendäre Joker frei. Herausforderungen geben zusätzliche Coins.', 'Dein Weg'));
    p.appendChild(tabs);
    if (progInfoTab === 'unl') {
      const rows = Object.keys(FEAT_NAME).sort((a, b) => ua[a] - ua[b]).map(f => `<div class="fu-row ${F[f] ? 'ok' : ''}"><span>${F[f] ? '✔' : '🔒'}</span><b>${esc(FEAT_NAME[f])}</b><i>${F[f] ? 'freigeschaltet' : 'nach ' + levelName(ua[f])}</i></div>`).join('');
      p.appendChild(h('div', 'fu-list', rows));
    } else if (F.challenges) p.appendChild(challengeList());
    else p.appendChild(h('p', 'muted', `Herausforderungen werden nach ${levelName(ua.challenges)} freigeschaltet.`));
  });
}
function challengeList() {
  const P = st.prog || {}, box = h('div', 'chg-list'); box.dataset.fit = 'chg';
  const doneOf = c => !!((P.challenges || []).find(x => x.id === c.id) || {}).done;
  for (const c of [...(D.challenges || [])].sort((a, b) => doneOf(a) - doneOf(b))) { const s = (P.challenges || []).find(x => x.id === c.id) || {}; const pr = Math.min(1, (s.prog || 0) / (c.goal || 1));
    box.appendChild(h('div', 'chg' + (s.done ? ' done' : ''), `<div class="chg-t"><b>${esc(c.name)}</b><span class="coin">C</span>${c.coins}</div><div class="chg-d">${esc(c.desc)}</div><div class="bar"><i style="width:${Math.round(pr * 100)}%"></i></div><div class="chg-s">${s.done ? 'ERLEDIGT' : c.goal > 1 ? `${num(Math.min(s.prog || 0, c.goal))} / ${num(c.goal)}` : 'offen'}</div>`)); }
  return box;
}
// ---- Ereignisse aus dem Spielkern → Banner/Animationen ----
const ProgFx = (() => {
  const q = []; let busy = false;
  function show(kind, title, sub, cls) { q.push({ kind, title, sub, cls }); if (!busy) next(); }
  function next() {
    const it = q.shift(); if (!it) { busy = false; return; } busy = true;
    const el = h('div', 'pbanner ' + (it.cls || ''), `<div class="pb-burst"></div><div class="pb-in"><div class="pb-k">${esc(it.kind)}</div><div class="pb-t">${esc(it.title)}</div>${it.sub ? `<div class="pb-s">${esc(it.sub)}</div>` : ''}</div>`);
    document.body.appendChild(el); Snd.sfx(it.cls === 'big' ? 11 : 1);
    const dur = it.cls === 'big' ? 3200 : 2200;
    let gone = false; const fin = () => { if (gone) return; gone = true; el.remove(); next(); };
    el.onclick = fin;
    setTimeout(() => { el.classList.add('out'); setTimeout(fin, 300); }, dur);
  }
  return { handle(events) {
    let coins = 0;
    for (const e of events) {
      const [k, a, b] = e.split(':');
      if (k === 'coins') coins += +a;
      else if (k === 'level') show('LEVEL GESCHAFFT', levelName(+a), (+a < 24 ? 'Weiter mit ' + levelName(+a + 1) : 'Story abgeschlossen!'));
      else if (k === 'chapter') show('KAPITEL ABGESCHLOSSEN', `Kapitel ${a}`, `Bonus: ${b === 'joker' ? 'Joker-Kiste' : 'Symbol-Kiste'} gratis!`, 'big');
      else if (k === 'unlock') show('NEU FREIGESCHALTET', FEAT_NAME[a] || a, 'Zu finden im Hauptmenü', 'big');
      else if (k === 'chg') { const c = (D.challenges || []).find(x => x.id === a); show('HERAUSFORDERUNG GESCHAFFT', c ? c.name : a, c ? `+${c.coins} Manga Coins` : ''); }
    }
    if (coins > 0 && ((st.prog || {}).features || {}).coins !== false) coinPop(coins);
  } };
})();
function coinPop(n) { const el = h('div', 'coinpop', `<span class="coin">C</span>+${num(n)}`); document.body.appendChild(el); setTimeout(() => el.remove(), 1800); }

// ---------------- Tutorial (15 Schritte, jeder zählt erst nach der echten Aktion) ----------------
const Tut = (() => {
  const S = [
    { t: 'Die Slotmaschine', x: 'Das ist dein Automat: drei Walzen voller Symbole. Treffer auf den Gewinnlinien bringen Punkte.', on: 'game', hl: '#reels', next: true },
    { t: 'Erster Dreh', x: 'Tippe auf DREHEN und lass die Walzen laufen.', on: 'game', hl: '#spin-btn', done: o => o.op === 'spin' },
    { t: 'Symbole und Punkte', x: 'Jedes Symbol hat Chips. Bei einem Treffer gilt: Chips × Mult = Punkte. Die Rechnung siehst du unter den Walzen.', on: 'game', hl: '#status', next: true },
    { t: 'Gewinnkombinationen', x: 'Drei gleiche Symbole auf einer aktiven Linie zählen dreifach, zwei nebeneinander einfach. Weitere Linien kaufst du im Shop.', on: 'game', hl: '#reels', next: true },
    { t: 'Das Rundenziel', x: 'Oben stehen Punktziel und übrige Drehs. Erreiche das Ziel, bevor die Drehs ausgehen.', on: 'game', hl: '#hud-stats', next: true },
    { t: 'Erste Runde schaffen', x: 'Dreh weiter, bis du das Punktziel erreichst. Dann ist das erste Level geschafft.', on: 'game', hl: '#spin-btn', done: () => st.hasRun && R().phase === 'shop' },
    { t: 'Das Joker-System', x: 'Willkommen im Shop! Joker wirken dauerhaft auf jeden Dreh: mehr Chips, mehr Mult, besondere Effekte.', on: 'shop', next: true },
    { t: 'Dein erster Joker', x: 'Kaufe einen Joker. Er erscheint rechts in deiner Joker-Leiste.', on: 'shop', hl: '.item:has(.kind)', done: () => st.hasRun && R().jokers.length > 0 },
    { t: 'Symbole sammeln', x: 'Kaufe jetzt ein Symbol. Es kommt in dein Inventar, im Editor setzt du es auf die Walzen.', on: 'shop', done: (o, s0) => st.hasRun && invCount() > s0 },
    { t: 'Story-Belohnung', x: 'Für jedes geschaffte Story-Level bekommst du einmalig Manga Coins. Deine ersten Coins hast du schon!', on: 'any', next: true },
    { t: 'Manga Coins', x: 'Manga Coins sind deine dauerhafte Währung. Damit kaufst du Kisten mit neuen Symbolen und Jokern. Als Geschenk bekommst du jetzt eine Symbol-Kiste!', on: 'any', next: true, enter: () => cmd({ op: 'tutCrate' }) },
    { t: 'Erste Kiste öffnen', x: 'Tippe oben auf MENÜ und dann auf KISTEN. Öffne dort deine Symbol-Kiste. Dein Run bleibt gespeichert.', on: 'any', hl: '.menu-btn', done: o => o.op === 'openCrate' && st.res && st.res.ok },
    { t: 'Neuer Gegenstand', x: 'Neu freigeschaltet! Das Symbol gehört dir jetzt dauerhaft und taucht ab sofort im Shop auf.', on: 'any', next: true },
    { t: 'Die Sammlung', x: 'Öffne im Hauptmenü FORTSCHRITT und dort die Sammlung. Hier siehst du alles, was du freigeschaltet hast.', on: 'any', done: o => o.op === '#collection' },
    { t: 'Neues verwenden', x: 'Zurück in den Story-Modus: Kaufe im Shop ein Symbol oder setze im Editor ein Symbol aus dem Inventar auf deine Walzen.', on: 'any', done: (o, s0) => (o.op === 'buy' && st.hasRun && invCount() > s0) || (o.op === 'editPlace' && st.res && st.res.ok) },
  ];
  let base = 0, hl = null, lastStep = -1;
  const invCount = () => { const inv = (st.hasRun && R().inv) || {}; return Array.isArray(inv) ? inv.reduce((a, x) => a + (x[1] || 0), 0) : Object.values(inv).reduce((a, b) => a + b, 0); };
  const active = () => st.prog && !st.prog.tutDone && Core;
  const step = () => (st.prog && st.prog.tutStep) || 0;
  function go(n) {
    if (n >= S.length) { cmd({ op: 'tutorial', step: S.length, done: true }); autosave(true); ProgFx && ProgFx.handle(['unlock:story']); toast('Tutorial geschafft! Viel Spaß beim Freischalten.'); render(); return; }
    cmd({ op: 'tutorial', step: n }); autosave(); base = invCount(); if (S[n].enter) S[n].enter(); render();
  }
  function where() { const ov = !$('overlay').classList.contains('hidden'); if (ov && panelKind === 'shop') return 'shop'; return screen; }
  function render() {
    let box = $('tut'); if (!active()) { if (box) box.remove(); clearHl(); return; }
    const n = step(), s = S[n]; if (!s) return;
    if (n !== lastStep) { lastStep = n; base = invCount(); }
    const w = where(), show = s.on === 'any' ? (w !== 'login' && w !== 'load' && w !== 'story') : s.on === 'shop' ? w === 'shop' : (w === 'game' && $('overlay').classList.contains('hidden'));
    if (!box) { box = h('div', 'tutbox'); box.id = 'tut'; document.body.appendChild(box); }
    box.classList.toggle('hidden', !show);
    const key = n + '|' + show + '|' + w; if (box.dataset.k === key) return; box.dataset.k = key;
    box.innerHTML = `<div class="tut-top"><span class="tut-n">TUTORIAL ${n + 1}/${S.length}</span><a class="tut-skip">Überspringen</a></div><div class="tut-t">${esc(s.t)}</div><div class="tut-x">${esc(s.x)}</div><div class="tut-dots">${S.map((_, i) => `<i class="${i < n ? 'ok' : i === n ? 'cur' : ''}"></i>`).join('')}</div>${s.next ? '<button class="btn primary tut-next">WEITER</button>' : '<div class="tut-wait">Führe die Aktion aus, dann geht es weiter.</div>'}`;
    const nb = box.querySelector('.tut-next'); if (nb) nb.onclick = () => { Snd.sfx(0); go(n + 1); };
    box.querySelector('.tut-skip').onclick = () => confirmBox('Tutorial überspringen?', 'Du kannst trotzdem alles normal spielen. Die Story-Freischaltungen kommen wie gewohnt mit deinem Fortschritt.', () => { cmd({ op: 'tutorial', done: true }); autosave(true); render(); if (screen === 'menu') menu(); });
    clearHl(); box.classList.remove('top'); if (show && s.hl) { const el = document.querySelector(s.hl); if (el) { el.classList.add('tut-hl'); hl = el; placeBox(box, el); } }
  }
  // Handy: Kasten weicht nach oben aus, wenn er das markierte Element verdecken würde
  function placeBox(box, el) { const a = box.getBoundingClientRect(), b = el.getBoundingClientRect(); if (a.top < b.bottom - 6 && a.bottom > b.top + 6 && b.top > a.height + 20) box.classList.add('top'); }
  function clearHl() { if (hl) hl.classList.remove('tut-hl'); hl = null; }
  function onCmd(o) {
    if (!active() || !o || o.op === 'tutorial' || o.op === 'tutCrate') return;
    const n = step(), s = S[n]; if (s && s.done && s.done(o, base)) go(n + 1); else setTimeout(render, 0);
  }
  setInterval(() => { if (active()) render(); else if ($('tut')) render(); }, 600);
  return { onCmd, render, event(name) { onCmd({ op: '#' + name }); } };
})();
