/* ════════════════════════════════════════════════════════════════════
   HOME OPERATIVA — il lavoro del giorno in primo piano
   · saluto e data · timer attivi con i comandi
   · ricette in produzione (pesata o passaggi lasciati a metà) con
     avanzamento e «Riprendi» (Laboratorio) / «Cucina»
   · libro che stavi leggendo · azioni rapide
   · primi passi per chi ha l'account vuoto
   Ogni riquadro compare solo se c'è qualcosa da mostrare.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var IC = {
    gear: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    cook: '<svg viewBox="0 0 24 24"><path d="M6 14h12v5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M4 14h16M9 10c0-2 2-2 2-4M13 10c0-2 2-2 2-4"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5h6a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2.5H4zM20 5h-6a3 3 0 0 0-3 3"/><path d="M20 5v12.5h-6.5A2.5 2.5 0 0 0 11 20"/></svg>',
    team: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5 5 0 0 1 3.5 6"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>'
  };
  var DAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  function ago(t) {
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'adesso'; if (m < 60) return m + ' min fa';
    var h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' ora fa' : ' ore fa');
    var d = Math.round(h / 24); return d === 1 ? 'ieri' : d + ' giorni fa';
  }
  function first() { try { var u = WL.user(), n = (u && u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || ''; return String(n).split(/\s+/)[0] || ''; } catch (e) { return ''; } }
  function recs() { return (typeof allRecs === 'function' ? allRecs() : (window.CU || [])).filter(function (r) { return r && r.n && !r._cfg; }); }

  /* ricette in produzione: spunte o passaggi fatti, non concluse, negli ultimi 4 giorni */
  function inProduction() {
    var W = (window.XL && XL.weighed) || {}, T = W._t || {}, out = [];
    recs().forEach(function (r) {
      var k = String(r._id || r.n), t = T[k]; if (!t || Date.now() - t > 4 * 864e5) return;
      var w = W[k] || {}, sd = W['p:' + k] || {}, ni = (r.i || []).length, ns = 0, nw = 0, n = 0;
      try { n = ckSteps(r.p).steps.length; } catch (e) {}
      for (var a in w) if (w[a]) nw++;
      for (var b in sd) if (sd[b]) ns++;
      if (!nw && !ns) return;
      var done = n ? ns >= n : (ni && nw >= ni);
      out.push({ r: r, t: t, nw: nw, ni: ni, ns: ns, n: n, done: done, pct: Math.round(((ni ? nw / ni : 0) * (n ? 0.35 : 1) + (n ? ns / n * 0.65 : 0)) * 100) });
    });
    return out.sort(function (a, b) { return (a.done - b.done) || b.t - a.t; }).slice(0, 8);
  }
  function lastBook() {
    var c = null; try { c = JSON.parse(localStorage.getItem('mdl_lib_cache') || 'null'); } catch (e) {}
    var books = (window.LIB && LIB.books && LIB.books.length ? LIB.books : c && c.books) || [], prog = (window.LIB && LIB.loaded ? LIB.progress : c && c.progress) || {};
    var best = null;
    books.forEach(function (b) { var p = prog[b.id]; if (!p || !(p.percent > 0.005) || p.percent > 0.995) return; var t = Date.parse(p.updated_at || 0) || 0; if (!best || t > best.t) best = { b: b, p: p, t: t }; });
    return best;
  }
  function hasTeam() { try { return WL.inTeam() || (WL.isAdmin() && false); } catch (e) { return false; } }

  function prodCard() {
    if (!window.PR) return '';
    var sh = PR.state.todaySheet, L = WL.canLead && WL.canLead();
    if (!sh && !L) return '';
    if (!sh) return '<div class="hm-card hm-prodsheet"><span class="hm-k">Produzione di oggi</span><p class="hm-p">Nessun foglio per oggi.</p><div class="hm-pr-a"><button type="button" class="hm-b dark" data-pr="day">Crea il foglio</button></div></div>';
    var rows = (sh.data && sh.data.rows) || [], done = rows.filter(function (r) { return r.st === 'done'; }).length, mine = rows.filter(function (r) { return r.who === WL.uid && r.st !== 'done'; });
    return '<div class="hm-card hm-prodsheet"><div class="hm-ch"><span class="hm-k">Produzione di oggi</span><span class="hm-n">' + done + '/' + rows.length + '</span></div><b class="hm-pst">' + esc(sh.titolo) + '</b><span class="hm-bar"><i style="width:' + (rows.length ? done / rows.length * 100 : 0) + '%"></i></span>' +
      (mine.length ? '<p class="hm-p">Da fare per te: ' + mine.slice(0, 3).map(function (r) { return '<b>' + esc(r.t) + '</b>'; }).join(', ') + (mine.length > 3 ? ' e altre ' + (mine.length - 3) : '') + '</p>' : '') +
      '<div class="hm-pr-a"><button type="button" class="hm-b dark" data-pr="day">Apri il foglio</button></div></div>';
  }
  function msgCard() {
    if (!window.PR) return '';
    var M = PR.msgs() || [], U = PR.unread() || [];
    if (!M.length && !(WL.isAdmin && WL.isAdmin() && WL.inTeam && !WL.inTeam() && PR.state.people && PR.state.people.length > 1)) return '';
    var show = (U.length ? U : M).slice(0, 2);
    return '<div class="hm-card hm-msgs' + (U.length ? ' has-new' : '') + '"><div class="hm-ch"><span class="hm-k">Comunicazioni</span>' + (U.length ? '<span class="hm-new">' + U.length + ' nuov' + (U.length === 1 ? 'a' : 'e') + '</span>' : '') + '</div>' +
      show.map(function (m) { return '<div class="hm-m"><b>' + esc(m.author_name || '') + '</b><span>' + esc(String(m.body).slice(0, 120)) + (String(m.body).length > 120 ? '…' : '') + '</span></div>'; }).join('') +
      '<div class="hm-pr-a"><button type="button" class="hm-b' + (U.length ? ' dark' : '') + '" data-pr="msg">' + (U.length ? 'Leggi' : 'Apri') + '</button></div></div>';
  }
  function render() {
    var land = $('landing'); if (!land || !window.WL || !WL.signedIn()) return;
    var box = $('hm');
    if (!box) {
      box = document.createElement('section'); box.id = 'hm'; box.className = 'hm'; box.setAttribute('aria-label', 'Il lavoro di oggi');
      var anchor = $('landPanels'); if (!anchor) return; anchor.parentNode.insertBefore(box, anchor);
    }
    var now = new Date(), hr = now.getHours(), greet = hr < 5 ? 'Buonanotte' : hr < 13 ? 'Buongiorno' : hr < 18 ? 'Buon pomeriggio' : 'Buonasera';
    var P = inProduction(), B = lastBook(), R = recs(), T = (window.XL && XL.timers) ? XL.timers.list() : [], ed = WL.canEdit ? WL.canEdit() : true;
    var role = WL.inTeam && WL.inTeam() ? WL.roleLabel() : '';
    var prod = P.map(function (x, i) {
      var r = x.r, bits = [];
      if (x.ni) bits.push('pesata ' + x.nw + '/' + x.ni);
      if (x.n) bits.push(x.done ? 'tutti i passaggi fatti' : 'passaggio ' + Math.min(x.n, x.ns + 1) + ' di ' + x.n);
      return '<article class="hm-pr' + (x.done ? ' done' : '') + '" style="--i:' + i + '"><div class="hm-pr-top"><span class="hm-ring" style="--p:' + x.pct + '"><b>' + x.pct + '%</b></span><div class="hm-pr-t"><b>' + esc(r.n) + '</b><small>' + esc(bits.join(' · ')) + ' · ' + ago(x.t) + '</small></div></div>' +
        '<div class="hm-pr-a"><button type="button" class="hm-b dark" data-lab="' + i + '">' + (x.done ? 'Apri' : 'Riprendi') + '</button><button type="button" class="hm-b" data-cook="' + i + '">' + IC.cook + 'Cucina</button><button type="button" class="hm-ib" data-clear="' + i + '" title="Togli dalla produzione" aria-label="Togli dalla produzione">' + IC.x + '</button></div></article>';
    }).join('');
    /* azioni rapide: tessere con icona colorata e un'informazione viva sotto il nome */
    var PS = window.PR && PR.state ? PR.state.todaySheet : null, PSr = PS && PS.data && PS.data.rows ? PS.data.rows : [];
    var PSd = PSr.filter(function (r) { return r.st === 'done'; }).length;
    var nPeople = window.PR && PR.state && PR.state.people ? PR.state.people.length : 0;
    var nBooks = 0; try { nBooks = (window.LIB && LIB.books ? LIB.books().length : 0) || 0; } catch (e) {}
    var quick = [
      ed ? ['new', IC.plus, 'Nuova ricetta', 'Scrivila a mano'] : null,
      ed ? ['ai', IC.spark, 'Importa con l’AI', 'Foto, testo o PDF'] : null,
      ['prod', IC.cook, 'Produzione', PS ? (PSd + ' di ' + PSr.length + ' fatte oggi') : 'Nessun foglio oggi'],
      window.MENU ? ['menu', MENU.icon, 'Menù e degustazioni', (function () { var n = MENU.list().length; return n ? n + (n === 1 ? ' menù' : ' menù') : 'Portate e produzione'; })()] : null,
      ['set', IC.gear, 'Impostazioni', 'Account, tema, AI e dati'],
      ['lib', IC.book, 'Biblioteca', B ? ('Continua «' + B.b.title + '»') : (nBooks ? nBooks + ' libri' : 'Libri e PDF')],
      (WL.isAdmin && WL.isAdmin()) ? ['team', IC.team, 'Brigata', nPeople > 1 ? nPeople + ' persone' : 'Invita la squadra'] : null
    ].filter(Boolean).map(function (q, i) { return '<button type="button" class="hm-q" data-q="' + q[0] + '" style="--i:' + i + '"><span class="hm-qi">' + q[1] + '</span><span class="hm-qt"><b>' + q[2] + '</b><small>' + esc(q[3]) + '</small></span></button>'; }).join('');
    var empty = !R.length;
    box.innerHTML =
      '<div class="hm-head"><div><span class="hm-date">' + DAYS[now.getDay()] + ' ' + now.getDate() + ' ' + MONTHS[now.getMonth()] + (role ? ' · ' + esc(role) : '') + '</span><h2>' + greet + (first() ? ', ' + esc(first()) : '') + '</h2></div>' +
        '<div class="hm-stats"><span><b>' + R.length + '</b> ricette</span>' + (P.filter(function (x) { return !x.done; }).length ? '<span><b>' + P.filter(function (x) { return !x.done; }).length + '</b> in produzione</span>' : '') + (T.length ? '<span><b>' + T.length + '</b> timer</span>' : '') + '</div></div>' +
      '<div class="hm-grid"><div class="hm-col hm-main">' +
        (empty ? '<div class="hm-card hm-start"><span class="hm-k">Primi passi</span><h3>Riempi il tuo ricettario</h3><p>Scrivi una ricetta, oppure fotografa una pagina o carica un PDF: l’AI la trascrive con ingredienti e procedimento.</p><div class="hm-pr-a"><button type="button" class="hm-b dark" data-q="ai">' + IC.spark + 'Importa con l’AI</button><button type="button" class="hm-b" data-q="new">Scrivila a mano</button>' + ((WL.isAdmin && WL.isAdmin()) ? '<button type="button" class="hm-b" data-q="team">Invita la brigata</button>' : '') + '</div></div>' : '') +
        (prod ? '<div class="hm-card hm-prod"><div class="hm-ch"><span class="hm-k">In produzione</span><span class="hm-n">' + P.length + '</span></div><div class="hm-prs">' + prod + '</div></div>' : '') +
        (!empty ? '<div class="hm-card hm-quick"><span class="hm-k">Azioni rapide</span><div class="hm-qs">' + quick + '</div></div>' : '') +
      '</div><div class="hm-col hm-side">' +
        prodCard() + msgCard() +
        '<div class="hm-card hm-timers" id="hmTimerCard"' + (T.length ? '' : ' hidden') + '><div class="hm-ch"><span class="hm-k">Timer</span></div><div id="hmTimers" class="hm-tl"></div></div>' +
        (B ? '<button type="button" class="hm-card hm-book" id="hmBook"><span class="hm-k">Continua a leggere</span><b>' + esc(B.b.title) + '</b><small>' + esc(B.b.author || '') + '</small><span class="hm-bar"><i style="width:' + Math.round(B.p.percent * 100) + '%"></i></span><small class="hm-bp">' + Math.round(B.p.percent * 100) + '% · ' + ago(B.t || Date.now()) + '</small></button>' : '') +
      '</div></div>';
    hero(now, greet, R, P, T, role);
    sezioni(R);
    /* eventi */
    [].forEach.call(box.querySelectorAll('[data-lab]'), function (b) { b.onclick = function () { XL.open(P[+b.dataset.lab].r, 'lab'); }; });
    [].forEach.call(box.querySelectorAll('[data-cook]'), function (b) { b.onclick = function () { openCucina(P[+b.dataset.cook].r); }; });
    [].forEach.call(box.querySelectorAll('[data-clear]'), function (b) {
      b.onclick = function () {
        var r = P[+b.dataset.clear].r, k = String(r._id || r.n), W = XL.weighed;
        delete W[k]; delete W['p:' + k]; if (W._t) delete W._t[k];
        try { localStorage.setItem('xl_bench', JSON.stringify(W)); } catch (e) {}
        var card = b.closest('.hm-pr'); if (card && window.MOTION && MOTION.on()) { card.classList.add('out'); setTimeout(render, 260); } else render();
      };
    });
    [].forEach.call(box.querySelectorAll('[data-q]'), function (b) {
      b.onclick = function () {
        var q = b.dataset.q;
        if (q === 'new') { if (window.openModal) openModal(); }
        else if (q === 'ai') { if (window.openStudio) openStudio(); }
        else if (q === 'prod') { if (window.PR) PR.open('day'); }
        else if (q === 'menu') { if (window.MENU) MENU.open(); }
        else if (q === 'timer') { if (window.SX) SX.open('timer '); }
        else if (q === 'set') { try { SET.open('home'); } catch (e) { try { openDrawer(); } catch (x) {} } }
        else if (q === 'lib') { if (window.openLibrary) openLibrary(); }
        else if (q === 'team') { try { SET.open('brigata'); } catch (e) {} }
      };
    });
    [].forEach.call(box.querySelectorAll('[data-pr]'), function (b) { b.onclick = function () { PR.open(b.dataset.pr); }; });
    var hb = $('hmBook'); if (hb) hb.onclick = function () { var b = B.b; if (window.openLibrary) openLibrary(); setTimeout(function () { try { libOpenReader(b); } catch (e) {} }, 350); };
    try { if (XL.timers) XL.timers.render(); } catch (e) {}
  }
  /* testata: logo e nome a sinistra, saluto e numeri a destra, ricerca dentro la testata */
  function hero(now, greet, R, P, T, role) {
    var top = document.querySelector('#landing .land-top'); if (!top) return;
    top.classList.add('hm-top');
    var h = $('hmHero');
    if (!h) { h = document.createElement('div'); h.id = 'hmHero'; h.className = 'hm-hero'; top.appendChild(h); }
    var nP = P.filter(function (x) { return !x.done; }).length;
    var PS = window.PR && PR.state ? PR.state.todaySheet : null, rows = PS && PS.data && PS.data.rows ? PS.data.rows : [], fatte = rows.filter(function (r) { return r.st === 'done'; }).length;
    var st = [[R.length, R.length === 1 ? 'ricetta' : 'ricette']];
    if (rows.length) st.push([fatte + '/' + rows.length, 'produzione']);
    if (nP) st.push([nP, 'in lavorazione']);
    if (T.length) st.push([T.length, T.length === 1 ? 'timer' : 'timer']);
    h.innerHTML = '<span class="hm-hd">' + cap(DAYS[now.getDay()]) + ' ' + now.getDate() + ' ' + MONTHS[now.getMonth()] + (role ? ' · ' + esc(role) : '') + '</span>' +
      '<b class="hm-hg">' + greet + (first() ? ', ' + esc(first()) : '') + '</b>' +
      '<span class="hm-hs">' + st.map(function (x) { return '<span><b>' + x[0] + '</b>' + x[1] + '</span>'; }).join('') + '</span>';
    var sx = $('sxHome'); if (sx && sx.parentNode !== top) top.appendChild(sx);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* titolo sopra i ricettari e numero di ricette su ogni tessera */
  function sezioni(R) {
    var panels = $('landPanels'); if (!panels || !panels.parentNode) return;
    var hd = $('hmSecH');
    if (!hd) { hd = document.createElement('div'); hd.id = 'hmSecH'; hd.className = 'hm-sech'; panels.parentNode.insertBefore(hd, panels); }
    var cnt = {}; R.forEach(function (r) { var k = r.section || r.s || ''; cnt[k] = (cnt[k] || 0) + 1; });
    var nBooks = 0; try { nBooks = (window.LIB && LIB.books ? LIB.books().length : 0) || 0; } catch (e) {}
    var n = panels.children.length;
    hd.innerHTML = '<span class="hm-k">I tuoi ricettari</span><small>' + Math.max(0, n - 2) + ' sezioni · ' + R.length + ' ricette</small>';
    [].forEach.call(panels.querySelectorAll('.panel'), function (p) {
      var k = p.dataset.sec, v = k === 'tutti' ? R.length : k === 'biblioteca' ? nBooks : (cnt[k] || 0);
      var body = p.querySelector('.panel-body'); if (!body) return;
      var c = body.querySelector('.panel-cnt'); if (!c) { c = document.createElement('span'); c.className = 'panel-cnt'; body.appendChild(c); }
      c.textContent = k === 'biblioteca' ? (v ? v + (v === 1 ? ' libro' : ' libri') : 'apri') : v + (v === 1 ? ' ricetta' : ' ricette');
    });
  }
  var soonT = null;
  function soon() { clearTimeout(soonT); soonT = setTimeout(function () { var l = $('landing'); if (l && l.style.display !== 'none') render(); }, 120); }
  window.HM = { render: render, soon: soon, inProduction: inProduction };

  function hook(name, after) { var f = window[name]; if (typeof f !== 'function' || f._hm) return; var w = function () { var r = f.apply(this, arguments); try { after(); } catch (e) {} return r; }; w._hm = 1; for (var k in f) if (k === '_mo') w[k] = f[k]; window[name] = w; }
  function start() {
    render();
    hook('tbGoHome', soon); hook('closeCucina', soon); hook('closeLibrary', soon); hook('persistLocal', soon);
    if (window.XL && XL.close && !XL.close._hm) { var xc = XL.close; XL.close = function () { var r = xc.apply(this, arguments); soon(); return r; }; XL.close._hm = 1; }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') soon(); });
    setInterval(soon, 60000);
  }
  if (typeof window.boot === 'function') { var _b = window.boot; window.boot = function () { var r = _b.apply(this, arguments); setTimeout(start, 0); return r; }; }

  /* ── comandi rapidi personalizzabili: tasti in più che si possono aggiungere ── */
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function can() { try { return WL.canEdit(); } catch (e) { return true; } }
  if (window.RAPIDI) RAPIDI.register({
    key: 'rm-home', sel: '.hm-qs', item: '.hm-q', attr: 'data-q', title: 'Azioni rapide',
    extra: function () {
      return [
        { id: 'x-cerca', label: 'Cerca', sub: 'ricette, ingredienti, libri', color: '#4A5A52', icon: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'), run: function () { if (window.SX) SX.open(); } },
        { id: 'x-tutte', label: 'Tutte le ricette', sub: 'la collezione completa', color: '#8A5B1C', icon: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'), run: function () { if (window.openSection) openSection('tutti'); } },
        { id: 'x-timer', label: 'Timer', sub: 'avvia un conto alla rovescia', color: '#B3243F', icon: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'), run: function () { if (window.SX) SX.open('timer '); } },
        { id: 'x-gruppi', label: 'Categorie e piatti', sub: 'gruppi del ricettario', color: '#6A4FA5', show: can, icon: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'), run: function () { (typeof openCatManager === 'function' ? openCatManager : openPiattiManager)(); } },
        { id: 'x-docs', label: 'Documenti di stampa', sub: 'raccolte da stampare', color: '#2A6FB0', icon: svg('<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>'), run: function () { if (window.openDocsManager) openDocsManager(); } },
        { id: 'x-import', label: 'Importa file', sub: 'Word o TXT', color: '#1E8A8A', show: can, icon: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3"/>'), run: function () { if (window.openImport) openImport(); } },
        { id: 'x-aspetto', label: 'Tema', sub: 'colori e animazioni', color: '#B07A1E', icon: svg('<circle cx="13.5" cy="6.5" r="1.4"/><circle cx="17.5" cy="10.5" r="1.4"/><circle cx="8.5" cy="7.5" r="1.4"/><circle cx="6.5" cy="12.5" r="1.4"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.4-.3-.4-.5-.9-.5-1.4 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.6C22 5.4 17.5 2 12 2z"/>'), run: function () { if (window.SET) SET.open('aspetto'); } },
        { id: 'x-ai', label: 'Intelligenza artificiale', sub: 'chiave e stato', color: '#8B6408', icon: svg('<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>'), run: function () { if (window.SET) SET.open('ai'); } },
        { id: 'x-salute', label: 'Salute del ricettario', sub: 'doppioni e nomi simili', color: '#3D7A4A', icon: svg('<path d="M20 6L9 17l-5-5"/>'), run: function () { if (window.SET) SET.open('salute'); } },
        { id: 'x-backup', label: 'Scarica backup', sub: 'tutte le ricette', color: '#4A5A52', icon: svg('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>'), run: function () { if (window.downloadBackup) downloadBackup(); } },
        { id: 'x-account', label: 'Account', sub: 'accesso e brigata', color: '#7E5BB0', icon: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'), run: function () { if (window.SET) SET.open('account'); } }
      ];
    }
  });
})();
