/* pr-wl.js — strato d'accesso di PastryRecipe (Ricettario di Michele Di Leva).
   I moduli portati da Recipe-and-more parlano con un oggetto «WL» (account Google, brigata, sezioni, logo).
   Qui c'è la versione per questa app: un solo ricettario, accesso con la password dell'app
   e funzioni di modifica con il PIN admin, come prima. Nessun login Google, nessuna brigata. */
(function () {
  'use strict';
  var SB_URL = 'https://tedjmlbpojdohtawepvr.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlZGptbGJwb2pkb2h0YXdlcHZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxNjY1OTMsImV4cCI6MjA5Mjc0MjU5M30.5aelZWmJOqbkKekQPUmY2RL-EcH__T1uT1d3q_7C4JI';
  window.WL_CONFIG = { supabaseUrl: SB_URL, supabaseAnonKey: SB_KEY };
  // il tema Atelier (Éclat) resta disponibile, ma non sostituisce il tema scelto
  try { if (!localStorage.getItem('mdl_eclat_v3')) localStorage.setItem('mdl_eclat_v3', '1'); } catch (e) {}

  var SECTIONS = [
    { k: 'colazioni', l: 'Monoporzioni', sub: 'Impasti \u00b7 Creme \u00b7 Lievitati' },
    { k: 'fine-dining', l: 'Fine Dining', sub: 'Alta cucina \u00b7 Dessert' },
    { k: 'gelateria', l: 'Gelateria', sub: 'Gelati \u00b7 Sorbetti' },
    { k: 'torte', l: 'Torte', sub: 'Torte \u00b7 Mousse' }
  ];
  function $(id) { return document.getElementById(id); }
  function unlocked() { try { return sessionStorage.getItem('mdl_ul') === '1'; } catch (e) { return false; } }
  function admin() {
    try { if (typeof isAdmin !== 'undefined' && isAdmin) return true; } catch (e) {}
    try { return sessionStorage.getItem('adm') === '1' || localStorage.getItem('mdl_adm') === new Date().toDateString(); } catch (e) { return false; }
  }

  var WL = window.WL = {
    pr: true,                         // versione PastryRecipe: accesso con password e PIN
    sb: null, uid: undefined, ws: undefined, prefix: '', roles: {},
    url: SB_URL, key: SB_KEY, keepHere: false, settingsHooks: [],
    role: function () { return admin() ? 'owner' : 'staff'; },
    roleLabel: function () { return admin() ? 'Amministratore' : 'Consultazione'; },
    inTeam: function () { return false; },
    canEdit: function () { return admin(); },
    isAdmin: function () { return false; },          // logo, nome, sezioni e brigata non si cambiano qui
    canLead: function () { return admin(); },
    teams: function () { return []; },
    signedIn: function () { return unlocked(); },
    user: function () { return { user_metadata: { full_name: 'Michele' } }; },
    email: function () { return ''; },
    token: function () { return SB_KEY; },
    apiH: function (extra) { var h = { 'Content-Type': 'application/json' }; if (extra) for (var k in extra) h[k] = extra[k]; return h; },
    rest: function (path, opt) {
      opt = opt || {};
      var h = { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY };
      if (opt.headers) for (var k in opt.headers) h[k] = opt.headers[k];
      return fetch(SB_URL + '/rest/v1/' + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined })
        .then(function (r) { return r.text().then(function (t) { var d = null; try { d = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) throw new Error((d && d.message) || ('Errore ' + r.status)); return d; }); });
    },
    push: function () {}, pull: function () { return Promise.resolve(); }, teamsSync: function () { return Promise.resolve(); },
    keep: function () { return null; }, setKeep: function () {}, keepAsk: function () {}, _keepSave: function () {}, _dirty: function () {}, _rememberAccount: function () {},
    readOnlyNote: function () { try { adminGate(function () {}, 'Per modificare serve il PIN admin.'); } catch (e) { alert('Per modificare serve il PIN admin.'); } },
    inviteLink: function () { return location.origin; },
    signIn: function () {}, switchAccount: function () {}, signOut: function () {}, useWorkspace: function () {},
    slugify: function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); },
    fileToDataURL: function (file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(file); }); },
    renderTeam: function () {}
  };
  window.WL_TOKEN = function () { return SB_KEY; };

  /* ── sezioni (fisse, come prima) ── */
  WL.sections = function () { return SECTIONS.slice(); };
  WL.saveSections = function () {};
  WL.secLabel = function (k) {
    if (k === 'tutti') return 'Tutti i Ricettari';
    if (k === 'biblioteca') return 'Biblioteca';
    var s = SECTIONS.filter(function (x) { return x.k === k; })[0];
    return s ? s.l : (k || '');
  };
  WL.secMap = function () { var m = {}; SECTIONS.forEach(function (s) { m[s.k] = s.l; }); return m; };
  WL.secPairs = function () { return SECTIONS.map(function (s) { return [s.k, s.l]; }); };
  WL.secKeys = function () { return SECTIONS.map(function (s) { return s.k; }); };
  WL.defSec = function () { return 'colazioni'; };
  WL.secOptions = function (sel, opts) {
    if (!sel) return;
    var cur = sel.value; opts = opts || {};
    sel.innerHTML = '';
    if (opts.first) { var f = document.createElement('option'); f.value = opts.first[0]; f.textContent = opts.first[1]; sel.appendChild(f); }
    SECTIONS.forEach(function (s) { var o = document.createElement('option'); o.value = s.k; o.textContent = s.l; sel.appendChild(o); });
    if (opts.tutti) { var t = document.createElement('option'); t.value = 'tutti'; t.textContent = 'Tutte'; sel.appendChild(t); }
    if (Array.prototype.some.call(sel.options, function (o) { return o.value === cur; })) sel.value = cur;
  };
  WL.applySections = function () {
    var L = {}, S = {};
    SECTIONS.forEach(function (s) { L[s.k] = s.l; S[s.k] = s.sub; });
    L.tutti = 'Tutti i Ricettari'; S.tutti = 'Tutte le ricette';
    try { window.SLABELS = L; window.SSUBS = S; } catch (e) {}
    try { window.AI_SECTIONS = WL.secMap(); } catch (e) {}
  };
  WL._secMoves = [];

  /* ── home: i sei pannelli di sempre ── */
  var ICONS = {
    colazioni: '<svg class="panel-icon" width="38" height="38" viewBox="0 0 64 64" fill="none"><path d="M20 28Q20 44 32 44Q44 44 44 28" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/><line x1="20" y1="28" x2="44" y2="28" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><line x1="27" y1="16" x2="27" y2="22" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".5"/><line x1="32" y1="14" x2="32" y2="22" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".5"/><line x1="37" y1="16" x2="37" y2="22" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".5"/></svg>',
    'fine-dining': '<svg class="panel-icon" width="38" height="38" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="34" r="16" stroke="#C9A84C" stroke-width="1.4" opacity=".4"/><circle cx="32" cy="34" r="10" stroke="#C9A84C" stroke-width="1" opacity=".6"/><path d="M24 26Q24 30 26 32L26 50M40 16L40 28Q40 32 38 34L38 50" stroke="#C9A84C" stroke-width="1.4" stroke-linecap="round" opacity=".7"/></svg>',
    gelateria: '<svg class="panel-icon" width="38" height="38" viewBox="0 0 64 64" fill="none"><path d="M24 20Q24 14 32 14Q40 14 40 20L38 38Q36 46 32 48Q28 46 26 38Z" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".8"/><path d="M26 24Q32 28 38 24" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".5"/></svg>',
    torte: '<svg class="panel-icon" width="38" height="38" viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="42" rx="18" ry="6" stroke="#fff" stroke-width="1.4" fill="none" opacity=".5"/><path d="M14 42L14 32Q14 26 32 26Q50 26 50 32L50 42" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/><line x1="32" y1="11" x2="32" y2="19" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".6"/></svg>',
    tutti: '<svg class="panel-icon" width="38" height="38" viewBox="0 0 64 64" fill="none"><rect x="12" y="14" width="18" height="22" rx="2" stroke="#C9A84C" stroke-width="1.4" fill="none" opacity=".7"/><rect x="34" y="18" width="18" height="22" rx="2" stroke="#C9A84C" stroke-width="1.4" fill="none" opacity=".5"/><rect x="18" y="30" width="28" height="18" rx="2" stroke="#C9A84C" stroke-width="1.4" fill="none" opacity=".8"/></svg>',
    biblioteca: '<svg class="panel-icon" width="38" height="38" viewBox="0 0 64 64" fill="none"><path d="M14 16h12a6 6 0 0 1 6 6v28a5 5 0 0 0-5-5H14z" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" opacity=".8"/><path d="M50 16H38a6 6 0 0 0-6 6v28a5 5 0 0 1 5-5h13z" stroke="#C9A84C" stroke-width="1.5" stroke-linejoin="round" opacity=".8"/></svg>'
  };
  var PANELS = [
    { k: 'colazioni', t: '<em>Monoporzioni</em>', sub: 'Impasti &middot; Creme &middot; Lievitati' },
    { k: 'fine-dining', t: '<em>Fine</em> Dining', sub: 'Alta cucina &middot; Dessert' },
    { k: 'gelateria', t: '<em>Gelateria</em>', sub: 'Gelati &middot; Sorbetti' },
    { k: 'torte', t: '<em>Torte</em>', sub: 'Torte &middot; Mousse' },
    { k: 'tutti', t: '<em>Tutti</em> i Ricettari', sub: 'Tutte le ricette' },
    { k: 'biblioteca', t: '<em>Biblioteca</em>', sub: 'Ebook &middot; PDF &middot; Note' }
  ];
  WL.renderPanels = function () {
    var box = $('landPanels'); if (!box) return;
    if (box.querySelector('.panel')) return;   // già disegnati: i collegamenti restano
    var n = PANELS.length;
    box.innerHTML = PANELS.map(function (p, i) {
      return '<div class="panel" data-sec="' + p.k + '" data-pal="' + p.k + '"><div class="panel-bg"></div><div class="panel-noise"></div>' +
        '<div class="panel-body fd"><p class="panel-num fsc">0' + (i + 1) + ' / 0' + n + '</p>' + ICONS[p.k] +
        '<p class="panel-title">' + p.t + '</p><p class="panel-sub fsc">' + p.sub + '</p></div><div class="panel-arr fd">&rsaquo;</div></div>';
    }).join('');
  };

  /* ── nome e logo ── */
  WL.brand = function () { return { name: 'Michele Di Leva', sub: 'Ricettario Professionale', doc: 'Michele Di Leva \u00b7 Pastry Chef', logo: '', slug: '' }; };
  WL.saveBrand = function () {};
  WL.logoSrc = function () { var im = document.querySelector('#landing .land-logo img'); return (im && im.src) || ''; };
  WL.applyBrand = function () {
    document.documentElement.style.setProperty('--wl-mono', '"MDL"');
    document.title = 'Ricettario \u00b7 Michele Di Leva';
    var b = WL.brand(), src = WL.logoSrc();
    [].forEach.call(document.querySelectorAll('img.wl-logo'), function (im) { if (src && im.src !== src) im.src = src; });
    [].forEach.call(document.querySelectorAll('.wl-name'), function (e) { e.textContent = b.name; });
    [].forEach.call(document.querySelectorAll('.wl-sub'), function (e) { e.textContent = b.sub; });
  };
  WL.readLogo = function () { return Promise.reject(new Error('Il logo non si cambia da qui')); };
  WL.cropLogo = function (src) { return Promise.resolve(src); };

  /* ── account e accesso (Impostazioni): password dell'app e PIN admin ── */
  WL.openSettings = function (host) {
    if (!host && window.SET && SET.open) return SET.open('account');
    var old = $('wlSheet'); if (old) old.remove();
    var A = admin();
    var bg = document.createElement('div'); bg.id = 'wlSheet'; bg.className = host ? 'wl-embed' : 'wl-bg';
    bg.innerHTML = '<div class="wl-sh" role="dialog" aria-label="Accesso"><div class="wl-hd"><b class="fd">Accesso</b><button type="button" class="wl-x" aria-label="Chiudi">&times;</button></div>' +
      '<section class="wl-card" id="wlAccCard"><b class="wl-t">' + (A ? 'Amministratore attivo' : 'Sola consultazione') + '</b>' +
      '<p class="wl-n">' + (A ? 'Puoi aggiungere, modificare ed eliminare ricette, libri e documenti.' : 'Per aggiungere o modificare ricette serve il PIN admin.') + '</p>' +
      '<div class="wl-row"><button type="button" class="wl-btn ' + (A ? 'danger' : 'gold') + '" id="prAdmBtn">' + (A ? 'Esci da amministratore' : 'Accedi come amministratore') + '</button></div>' +
      (A ? '<label class="wl-l" for="prNewPwd">Password dell\u2019app</label><div class="wl-row"><input class="wl-in" id="prNewPwd" type="password" autocomplete="new-password" placeholder="Nuova password per entrare"><button type="button" class="wl-btn" id="prPwdSave">Salva</button></div><p class="wl-msg" id="prPwdMsg"></p>' : '') +
      '</section>' +
      (A && window.VID && VID.guide ? '<section class="wl-card" id="wlShareCard"><b class="wl-t">Salva da Instagram e TikTok</b><p class="wl-n">Imposta una volta il tasto Condividi: da un reel, un TikTok o una pagina web la ricetta arriva qui.</p><button type="button" class="wl-btn gold" id="wlShareGuide">Come si fa</button></section>' : '') +
      '</div>';
    (host || document.body).appendChild(bg);
    var x = bg.querySelector('.wl-x'); if (x) x.onclick = function () { if (host && window.SET && SET.close) SET.close(); else bg.remove(); };
    var ab = bg.querySelector('#prAdmBtn');
    if (ab) ab.onclick = function () {
      var redraw = function () { try { if (window.SET && SET.close) SET.close(); } catch (e) {} setTimeout(function () { try { MDL_OPEN(); } catch (e) {} }, 300); };
      if (admin()) { try { MDL_ADM_TOGGLE(); } catch (e) { try { sessionStorage.removeItem('adm'); localStorage.removeItem('mdl_adm'); } catch (x) {} window.isAdmin = false; } try { checkAdmin(); tbAdmin(); } catch (e) {} redraw(); }
      else adminGate(redraw, 'Inserisci il PIN per attivare le funzioni di amministrazione.');
    };
    var ps = bg.querySelector('#prPwdSave');
    if (ps) ps.onclick = function () {
      var v = (bg.querySelector('#prNewPwd').value || '').trim(), m = bg.querySelector('#prPwdMsg');
      if (v.length < 4) { m.textContent = 'Almeno 4 caratteri'; return; }
      try { localStorage.setItem('mdl_apwd', v); m.textContent = '\u2713 Nuova password salvata su questo dispositivo'; bg.querySelector('#prNewPwd').value = ''; } catch (e) { m.textContent = 'Non riesco a salvarla'; }
    };
    var sg = bg.querySelector('#wlShareGuide'); if (sg) sg.onclick = function () { try { VID.guide(); } catch (e) {} };
    WL.settingsHooks.forEach(function (fn) { try { fn(bg); } catch (e) { console.error(e); } });
    return bg;
  };

  /* ── avvio: come prima (pagina della password, poi la home) ── */
  WL.start = function () {
    WL.applySections();
    WL.renderPanels();
    WL.applyBrand();
    WL._booted = true;
    /* modifiche dalle schede nuove: se non sei admin chiede il PIN, poi continua */
    ['openEdit', 'openCfm', 'openQuickProc', 'openMove', 'openMultiMove'].forEach(function (k) {
      var f = window[k]; if (typeof f !== 'function' || f._pr) return;
      var g = function () {
        var a = arguments, self = this;
        var A = false; try { A = !!isAdmin; } catch (e) {}
        if (A) return f.apply(self, a);
        try { adminGate(function () { f.apply(self, a); }, 'Per modificare serve il PIN admin.'); } catch (e) { f.apply(self, a); }
      };
      g._pr = true; window[k] = g;
    });
    /* all'ingresso: se hai scritto il PIN admin entri già da admin,
       altrimenti compare la richiesta del PIN, che puoi saltare */
    var sp = window.submitPwd;
    if (typeof sp === 'function' && !sp._pr) {
      window.submitPwd = function () {
        var inp = $('pwdInp'), v = inp ? (inp.value || '') : '', was = unlocked();
        var r = sp.apply(this, arguments);
        if (was || !unlocked()) return r;
        var pin = (typeof ADMIN_PIN !== 'undefined') ? ADMIN_PIN : 'MDL2025';
        if (v === pin) {
          try { sessionStorage.setItem('adm', '1'); localStorage.setItem('mdl_adm', new Date().toDateString()); } catch (e) {}
          try { isAdmin = true; checkAdmin(); tbAdmin(); } catch (e) {}
        } else if (!admin()) {
          setTimeout(function () {
            try {
              adminGate(function () {}, 'Entra come amministratore per aggiungere, modificare ed eliminare ricette. Puoi anche saltare e solo consultare.');
              var no = document.querySelector('#admGate .ag-no'); if (no) no.textContent = 'Salta';
            } catch (e) {}
          }, 450);
        }
        return r;
      };
      window.submitPwd._pr = true;
    }
    try { window.boot(); } catch (e) { console.error(e); }
  };
})();
