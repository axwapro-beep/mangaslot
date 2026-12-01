// MangaSlot Web – Accounts und Online-Spielstand über Supabase (kostenlos).
// Anmeldung nur mit Benutzername + Passwort: intern wird daraus eine Kennung <name>@spieler.mangaslot.app gebildet
// (es wird nie eine E-Mail verschickt). Passwörter speichert Supabase gehasht (bcrypt).
// Spielstände: Tabelle "saves", eine Zeile je Account, Zugriff per Row-Level-Security nur auf die eigene Zeile.
// Gast-Modus: Spielstand nur im Browser (localStorage).
const Api = (() => {
  const CFG = window.MANGASLOT_CONFIG || {};
  const URL0 = (CFG.supabaseUrl || '').replace(/\/$/, ''), KEY = CFG.supabaseKey || '';
  const K = { s: 'mangaslot.session', g: 'mangaslot.guest', gb: 'mangaslot.guest.bundle' };
  let sess = null; try { sess = JSON.parse(localStorage.getItem(K.s) || 'null'); } catch (e) {}
  let guest = !sess && localStorage.getItem(K.g) === '1';
  let saving = null, pending = null, lastSaved = '', kick = null, blocked = false, lastNetFail = 0;   // blocked: Stand konnte nicht geladen werden → nie einen leeren Stand hochladen
  // Kennung aus dem Namen. Umlaute/ß sind in E-Mail-Kennungen nicht erlaubt (Registrierung schlug fehl) →
  // jedes Zeichen außer a-z 0-9 _ - wird als +XXXX (Unicode, 4 Hex-Stellen) geschrieben. Reine ASCII-Namen bleiben wie bisher.
  const enc = name => Array.from(name.trim().toLowerCase()).map(ch => /[a-z0-9_\-]/.test(ch) ? ch : '+' + ch.codePointAt(0).toString(16).padStart(4, '0')).join('');
  const idOf = name => enc(name) + '@spieler.mangaslot.app';
  const rawIdOf = name => name.trim().toLowerCase() + '@spieler.mangaslot.app';
  const backupKey = () => 'mangaslot.backup.' + (sess ? sess.uid : '');
  const NAME_RE = /^[A-Za-z0-9_\-äöüÄÖÜß]{3,20}$/;

  function err(msg, status) { const e = new Error(msg); e.status = status; return e; }
  function german(j, status) {
    const m = (j && (j.msg || j.error_description || j.message || j.error)) || '';
    if (/already registered|already exists/i.test(m)) return 'Dieser Benutzername ist schon vergeben.';
    if (/invalid login|invalid_grant|invalid credentials/i.test(m)) return 'Benutzername oder Passwort ist falsch.';
    if (/password/i.test(m) && /6|short|least/i.test(m)) return 'Passwort: mindestens 6 Zeichen.';
    if (/rate|too many/i.test(m) || status === 429) return 'Zu viele Versuche. Bitte kurz warten.';
    return m || ('Fehler ' + status);
  }
  // Funkloch: nie länger als ms warten, ohne Netz gar nicht erst versuchen
  async function http(method, path, body, auth, extra, ms = 9000) {
    if (navigator.onLine === false) throw err('Keine Internetverbindung.', 0);
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ac && setTimeout(() => ac.abort(), ms);
    let r; try { r = await fetch(URL0 + path, { method, signal: ac ? ac.signal : undefined, headers: { apikey: KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (auth || KEY), ...(extra || {}) }, body: body ? JSON.stringify(body) : undefined }); } catch (e) { lastNetFail = Date.now(); throw err('Keine Internetverbindung.', 0); } finally { clearTimeout(tm); }
    let j = null; const t = await r.text(); try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw err(german(j, r.status), r.status);
    return j;
  }
  function store(s) {
    sess = s ? { access: s.access_token, refresh: s.refresh_token, exp: Date.now() + (s.expires_in || 3600) * 1000 - 60000, uid: s.user.id, name: (s.user.user_metadata && s.user.user_metadata.username) || s.user.email.split('@')[0] } : null;
    if (sess) { localStorage.setItem(K.s, JSON.stringify(sess)); localStorage.removeItem(K.g); guest = false; } else localStorage.removeItem(K.s);
  }
  async function token() {
    if (!sess) throw err('Bitte neu anmelden.', 401);
    if (Date.now() > sess.exp) { try { store(await http('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: sess.refresh })); } catch (e) { if (e.status >= 400 && e.status < 500) { store(null); throw err('Bitte neu anmelden.', 401); } throw err('Keine Internetverbindung.', 0); } }   // offline: angemeldet bleiben
    return sess.access;
  }
  // Internet wieder da → sofort hochladen statt auf den nächsten Versuch zu warten
  addEventListener('online', () => { if (kick) kick(); });
  return {
    get user() { return sess ? sess.name : ''; }, get loggedIn() { return !!sess; }, get guest() { return guest; }, get blocked() { return blocked; },
    async register(u, p) {
      u = String(u || '').trim(); if (!NAME_RE.test(u)) throw err('Benutzername: 3 bis 20 Zeichen, nur Buchstaben, Zahlen, _ und -.');
      if (String(p || '').length < 6) throw err('Passwort: mindestens 6 Zeichen.');
      const j = await http('POST', '/auth/v1/signup', { email: idOf(u), password: p, data: { username: u } });
      if (!j || !j.access_token) { if (j && j.identities && j.identities.length === 0) throw err('Dieser Benutzername ist schon vergeben.'); return this.login(u, p); }
      store(j); return { username: sess.name };
    },
    async login(u, p) {
      u = String(u || '');
      try { store(await http('POST', '/auth/v1/token?grant_type=password', { email: idOf(u), password: p })); }
      catch (e) {   // ältere Accounts mit Sonderzeichen wurden mit der unveränderten Kennung angelegt
        if (idOf(u) === rawIdOf(u) || e.status !== 400) throw e;
        store(await http('POST', '/auth/v1/token?grant_type=password', { email: rawIdOf(u), password: p }));
      }
      return { username: sess.name };
    },
    async logout() { try { if (sess) await http('POST', '/auth/v1/logout', null, await token()); } catch (e) {} store(null); guest = false; localStorage.removeItem(K.g); },
    playAsGuest() { guest = true; localStorage.setItem(K.g, '1'); },
    async check() { if (!sess) return false; try { await http('GET', '/auth/v1/user', null, await token(), null, 5000); return true; } catch (e) { if (e.status === 401 || e.status === 403) store(null); return !!sess; } },
    async load() {
      blocked = false;
      if (guest) { const s = localStorage.getItem(K.gb); return s ? JSON.parse(s) : null; }
      // lokale Sicherung dieses Accounts: falls das letzte Online-Speichern fehlschlug (Funkloch, Tab geschlossen)
      let local = null; try { local = JSON.parse(localStorage.getItem(backupKey()) || 'null'); } catch (e) {}
      if (local && Date.now() - lastNetFail < 15000) { lastSaved = ''; return local; }   // Netz hat eben schon versagt: nicht noch einmal warten
      let rows;
      try { rows = await http('GET', `/rest/v1/saves?select=data&user_id=eq.${encodeURIComponent(sess.uid)}`, null, await token()); }
      catch (e) { if (local && e.status !== 401) { lastSaved = ''; return local; } blocked = true; throw e; }   // offline: mit der lokalen Sicherung weiterspielen
      const b = rows && rows[0] ? rows[0].data : null;
      if (b) { const o = { ...b }; delete o.ts; lastSaved = JSON.stringify(o); } else lastSaved = '';
      if (local && (!b || (local.ts || 0) > (b.ts || 0))) { lastSaved = ''; return local; }   // neuer als online → wird beim nächsten Speichern hochgeladen
      return b;
    },
    // speichert nur bei Änderungen; schnelle Folgeaufrufe werden zusammengefasst
    save(bundle) {
      const cmp = JSON.stringify(bundle); if (!guest && cmp === lastSaved) return Promise.resolve();
      bundle.ts = Date.now(); const text = JSON.stringify(bundle);
      if (guest) { localStorage.setItem(K.gb, text); return Promise.resolve(); }
      if (!sess || blocked) return Promise.resolve();
      try { localStorage.setItem(backupKey(), text); } catch (e) {}
      pending = text; if (saving) return saving;
      saving = (async () => {
        let wait = 5000;
        while (pending) {
          const t = pending; pending = null;
          try { await http('POST', '/rest/v1/saves?on_conflict=user_id', { user_id: sess.uid, data: JSON.parse(t), updated: new Date().toISOString() }, await token(), { Prefer: 'resolution=merge-duplicates,return=minimal' }); const o = JSON.parse(t); delete o.ts; lastSaved = JSON.stringify(o); wait = 5000; }
          catch (e) { console.warn('Speichern fehlgeschlagen', e.message); if (!sess) break; pending = pending || t; await new Promise(r => { const t = setTimeout(r, wait); kick = () => { clearTimeout(t); kick = null; r(); }; }); wait = Math.min(60000, wait * 2); }   // Funkloch: seltener versuchen, Stand bleibt lokal gesichert
        }
        saving = null;
      })();
      return saving;
    },
  };
})();
