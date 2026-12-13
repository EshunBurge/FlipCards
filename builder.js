/* FlipCards Builder */
(function () {
  'use strict';
  var FC = window.FlipCards, D = window.FCData;
  var KEY = 'flipcards.config.v1', WKEY = KEY + '.welcomed';
  var SUIT_GLYPH = { hearts: '♥', spades: '♠', diamonds: '♦', clubs: '♣', star: '★', none: '–' };
  var SUIT_NAME = { hearts: 'Hearts', spades: 'Spades', diamonds: 'Diamonds', clubs: 'Clubs', star: 'Star', none: 'No symbol' };
  var BACK_NAME = { classic: 'Classic', diamonds: 'Diamonds', starburst: 'Starburst', crest: 'Crest' };
  var MAX_CARDS = 12;

  var BLANK = { id: 'blank', name: 'Start blank', blurb: 'Two cards to build on.', look: 'Midnight',
    heading: { eyebrow: '', title: 'My deck' },
    cards: [{ rank: 'A', suit: 'hearts', title: 'First card', link: '' }, { rank: 'A', suit: 'spades', title: 'Second card', link: '' }] };
  var STARTS = D.TEMPLATES.concat([BLANK]);
  function startConfig(t, look) {
    var l = D.look(look || t.look);
    return D.merge(D.merge({}, D.clone(l.patch)), { heading: D.clone(t.heading), cards: D.clone(t.cards) });
  }

  /* ---------------------------------------------------------------- *
   * State
   * ---------------------------------------------------------------- */
  function b64decode(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); return decodeURIComponent(escape(atob(s))); }
  function b64encode(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function store(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function fetchStored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var params = new URLSearchParams(location.search);
  var fromHash = null;
  try { var m = location.hash.match(/^#cfg=([\w\-]+)/); if (m) fromHash = FC.normalize(JSON.parse(b64decode(m[1]))); } catch (e) { /* ignore */ }
  var saved = null;
  try { var raw = fetchStored(KEY); if (raw) saved = FC.normalize(JSON.parse(raw)); } catch (e) { /* ignore */ }

  var startTpl = D.template(params.get('t'));
  var cfg = fromHash || saved || FC.normalize(startConfig(D.TEMPLATES[0]));
  if (startTpl) cfg = FC.normalize(startConfig(startTpl));
  var showWelcome = !!startTpl || params.has('welcome') || (!fromHash && fetchStored(WKEY) !== '1');

  var deckEl = document.getElementById('deck');
  var frame = document.getElementById('frame');
  var panel = document.getElementById('panel');
  var welcomeEl = document.getElementById('welcome');
  var sel = 0, currentTab = 'cards';
  var refreshers = [], cardsHost, embedRefresh = null, backSync = null;
  var preview = FC.mount(deckEl, cfg, { preview: true, onCardClick: function (i) { if (welcomeEl.hidden) selectCard(i); } });

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }

  /* ---- history (undo / redo) ---- */
  var hist = [JSON.stringify(cfg)], hi = 0, hTimer = null;
  var undoBtn = document.getElementById('undo'), redoBtn = document.getElementById('redo');
  function updHist() { undoBtn.disabled = hi <= 0; redoBtn.disabled = hi >= hist.length - 1; }
  function pushNow() {
    clearTimeout(hTimer); hTimer = null;
    var s = JSON.stringify(cfg);
    if (s === hist[hi]) return;
    hist = hist.slice(0, hi + 1); hist.push(s);
    if (hist.length > 80) hist.shift();
    hi = hist.length - 1; updHist();
  }
  function pushHist() { clearTimeout(hTimer); hTimer = setTimeout(pushNow, 450); }
  function restore(i) {
    if (hTimer) pushNow();
    if (i < 0 || i >= hist.length) return;
    hi = i; cfg = JSON.parse(hist[i]);
    sel = Math.min(sel, cfg.cards.length - 1);
    render(); save(); refreshAll(); renderCards(); updHist();
  }
  undoBtn.addEventListener('click', function () { if (hTimer) pushNow(); restore(hi - 1); });
  redoBtn.addEventListener('click', function () { restore(hi + 1); });
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redoBtn.click(); else undoBtn.click(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redoBtn.click(); }
  });

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!store(KEY, JSON.stringify(cfg))) toast('Couldn’t save in this browser — use “Save your work” to keep a copy.');
    }, 300);
  }
  function markSel() {
    var on = currentTab === 'cards' && welcomeEl.hidden;
    [].forEach.call(deckEl.querySelectorAll('.fc-card'), function (c, i) {
      c.classList.toggle('bd-sel', on && i === sel);
      c.classList.toggle('fc-flipped', on && i === sel);
    });
  }
  function render() { preview.update(cfg); markSel(); }
  function commit() { render(); save(); pushHist(); if (backSync) backSync(); if (embedRefresh) embedRefresh(); }

  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, cfg); }
  function set(path, v) {
    var ks = path.split('.'), o = cfg;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = v;
  }

  /* ---------------------------------------------------------------- *
   * Tiny DOM helper and controls
   * ---------------------------------------------------------------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  var HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  function six(v) { v = String(v || '#000000'); return v.length === 4 ? v.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3') : v; }
  function row(label, control, stack) { return h('div', { class: 'row' + (stack ? ' stack' : '') }, [h('span', { class: 'lab', text: label }), control]); }
  function sec(title, kids) { return h('div', { class: 'sec' }, [h('h3', { text: title })].concat(kids)); }

  function colorCtl(path, label, reg) {
    var pick = h('input', { type: 'color', 'aria-label': label });
    var txt = h('input', { type: 'text', maxlength: 7, spellcheck: 'false', 'aria-label': label + ' (hex)' });
    function sync() { var v = get(path); pick.value = six(v); txt.value = v; }
    pick.addEventListener('input', function () { set(path, pick.value); txt.value = pick.value; commit(); });
    txt.addEventListener('change', function () {
      var v = txt.value.trim(); if (v[0] !== '#') v = '#' + v;
      if (HEX.test(v)) { set(path, v); commit(); } sync();
    });
    (reg || refreshers).push(sync); sync();
    return row(label, h('div', { class: 'color' }, [pick, txt]));
  }
  function textCtl(path, label, o, reg) {
    o = o || {};
    var inp = h('input', { type: 'text', maxlength: o.max || 80, placeholder: o.ph || '', 'aria-label': label });
    function sync() { inp.value = get(path) || ''; }
    inp.addEventListener('input', function () { set(path, inp.value); commit(); });
    (reg || refreshers).push(sync); sync();
    return row(label, inp, true);
  }
  function selectCtl(path, label, options, reg) {
    var s = h('select', { 'aria-label': label }, options.map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
    function sync() { s.value = get(path); }
    s.addEventListener('change', function () { set(path, s.value); commit(); });
    (reg || refreshers).push(sync); sync();
    return row(label, s);
  }
  function rangeCtl(path, label, min, max, step, unit, reg) {
    var r = h('input', { type: 'range', min: min, max: max, step: step || 1, 'aria-label': label }), out = h('output');
    function sync() { r.value = get(path); out.textContent = r.value + (unit || ''); }
    r.addEventListener('input', function () { set(path, parseFloat(r.value)); out.textContent = r.value + (unit || ''); commit(); });
    (reg || refreshers).push(sync); sync();
    return row(label, h('div', { class: 'range' }, [r, out]));
  }
  function checkCtl(path, label, reg) {
    var c = h('input', { type: 'checkbox', 'aria-label': label });
    function sync() { c.checked = !!get(path); }
    c.addEventListener('change', function () { set(path, c.checked); commit(); });
    (reg || refreshers).push(sync); sync();
    return row(label, c);
  }

  function downscale(file, max) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/webp', 0.88));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }
  function imageCtl(path, label, reg, after) {
    var thumb = h('img', { class: 'thumb', alt: '' });
    var file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    var up = h('button', { type: 'button', class: 'btn sm', text: 'Upload', onclick: function () { file.click(); } });
    var rm = h('button', { type: 'button', class: 'btn sm', text: 'Remove', onclick: function () { set(path, ''); commit(); sync(); if (after) after(); } });
    function sync() { var v = get(path); thumb.hidden = !v; rm.hidden = !v; if (v) thumb.src = v; }
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f) return;
      downscale(f, 900).then(function (data) {
        set(path, data); set(path.replace(/image$/, 'trim'), false); commit(); sync(); if (after) after();
      }).catch(function () { toast('That file couldn’t be read as an image.'); });
      file.value = '';
    });
    (reg || refreshers).push(sync); sync();
    return row(label, h('div', { class: 'actions', style: 'flex-wrap:nowrap;align-items:center' }, [thumb, up, rm, file]));
  }

  /* ---------------------------------------------------------------- *
   * Applying looks / templates
   * ---------------------------------------------------------------- */
  function applyLook(look) {
    var next = D.merge(D.clone(cfg), D.clone(look.patch));
    cfg = FC.normalize(next); commit(); refreshAll();
  }
  function applyStart(t, lookName) {
    var next = FC.normalize(startConfig(t, lookName));
    next.layout = cfg.layout;                         // keep size / motion choices
    cfg = next; sel = 0; commit(); refreshAll(); renderCards();
  }

  /* ---------------------------------------------------------------- *
   * Panes
   * ---------------------------------------------------------------- */
  var fontOpts = FC.FONTS.map(function (f) { return [f.name, f.name]; });

  function cardsPane() {
    cardsHost = h('div', { class: 'cards' });
    renderCards();
    var add = h('button', { type: 'button', class: 'btn primary', text: '+ Add a card', onclick: function () {
      if (cfg.cards.length >= MAX_CARDS) return toast('A deck can have up to ' + MAX_CARDS + ' cards.');
      var suits = ['hearts', 'spades', 'diamonds', 'clubs'];
      cfg.cards.push({ rank: 'A', suit: suits[cfg.cards.length % 4], title: 'New card', link: '', face: '', image: '', trim: false, titleTilt: -8 });
      sel = cfg.cards.length - 1; commit(); renderCards(); scrollToSel();
    } });
    return [
      h('p', { class: 'intro', text: 'Each card is a link on your page. Click a card in the preview to edit it, or use the list below.' }),
      sec('Headline', [
        checkCtl('heading.show', 'Show a headline above the cards'),
        textCtl('heading.title', 'Headline'),
        textCtl('heading.eyebrow', 'Small label above it')
      ]),
      sec('Your cards', [cardsHost, add])
    ];
  }

  function highlightBlocks() {
    [].forEach.call(cardsHost.children, function (el, i) { el.classList.toggle('sel', i === sel); });
  }
  function scrollToSel() {
    var d = cardsHost.children[sel];
    if (d && d.scrollIntoView) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function renderCards() {
    if (!cardsHost) return;
    cardsHost.textContent = '';
    if (sel >= cfg.cards.length) sel = cfg.cards.length - 1;
    cfg.cards.forEach(function (card, i) {
      var reg = [], p = 'cards.' + i + '.';
      var glyph = h('span', { class: 'cd-glyph', text: SUIT_GLYPH[card.suit] });

      function move(d) {
        var j = i + d; if (j < 0 || j >= cfg.cards.length) return;
        var t = cfg.cards[i]; cfg.cards[i] = cfg.cards[j]; cfg.cards[j] = t;
        sel = j; commit(); renderCards(); scrollToSel();
      }
      function iconBtn(txt, title, fn, cls, dis) {
        return h('button', { type: 'button', title: title, 'aria-label': title, class: cls || '', onclick: fn, disabled: dis }, [txt]);
      }

      var suitBtns = FC.SUITS.map(function (s) {
        return h('button', { type: 'button', 'aria-label': SUIT_NAME[s], title: SUIT_NAME[s], 'aria-pressed': card.suit === s ? 'true' : 'false', text: SUIT_GLYPH[s], onclick: function () {
          card.suit = s; commit();
          suitBtns.forEach(function (b2, k) { b2.setAttribute('aria-pressed', FC.SUITS[k] === s ? 'true' : 'false'); });
          glyph.textContent = SUIT_GLYPH[s];
        } });
      });

      var faceOn = h('input', { type: 'checkbox', 'aria-label': 'Use a different color for this card' });
      var faceRow = colorCtl(p + 'face', 'Card color', reg);
      function syncFace() { faceOn.checked = !!card.face; faceRow.hidden = !card.face; }
      faceOn.addEventListener('change', function () {
        card.face = faceOn.checked ? cfg.card.face : '';
        commit(); syncFace(); reg.forEach(function (f) { f(); });
      });
      syncFace();

      var titleInp = h('input', { type: 'text', maxlength: 60, value: card.title, placeholder: 'e.g. About me' });
      titleInp.addEventListener('input', function () { card.title = titleInp.value; commit(); });
      var linkInp = h('input', { type: 'text', maxlength: 500, value: card.link, placeholder: '/about/  or  https://…' });
      linkInp.addEventListener('input', function () { card.link = linkInp.value; commit(); });

      var block = h('div', { class: 'cd' + (i === sel ? ' sel' : '') }, [
        h('div', { class: 'cd-head' }, [
          h('span', { class: 'cd-num', text: String(i + 1) }), glyph,
          h('div', { class: 'cd-btns' }, [
            iconBtn('↑', 'Move earlier', function () { move(-1); }, '', i === 0),
            iconBtn('↓', 'Move later', function () { move(1); }, '', i === cfg.cards.length - 1),
            iconBtn('⧉', 'Duplicate card', function () {
              if (cfg.cards.length >= MAX_CARDS) return toast('A deck can have up to ' + MAX_CARDS + ' cards.');
              cfg.cards.splice(i + 1, 0, D.clone(card)); sel = i + 1; commit(); renderCards(); scrollToSel();
            }),
            iconBtn('✕', 'Delete card', function () { cfg.cards.splice(i, 1); commit(); renderCards(); }, 'del')
          ])
        ]),
        h('label', { class: 'f' }, [h('span', { text: 'Title on the card' }), titleInp]),
        h('label', { class: 'f' }, [h('span', { text: 'Where it goes (link)' }), linkInp]),
        h('details', {}, [
          h('summary', { text: 'More options' }),
          h('div', {}, [
            h('div', { class: 'row stack' }, [h('span', { class: 'lab', text: 'Symbol' }), h('div', { class: 'suits' }, suitBtns)]),
            textCtl(p + 'rank', 'Corner letter', { max: 3 }, reg),
            rangeCtl(p + 'titleTilt', 'Title tilt', -30, 30, 1, '°', reg),
            row('Use a different card color', faceOn), faceRow,
            imageCtl(p + 'image', 'Use my own artwork', reg, function () { renderCards(); })
          ])
        ])
      ]);
      block.addEventListener('focusin', function () { if (sel !== i) { sel = i; highlightBlocks(); markSel(); } });
      cardsHost.appendChild(block);
    });
    if (!cfg.cards.length) cardsHost.appendChild(h('p', { class: 'hint', text: 'No cards yet — add one below.' }));
    markSel();
  }

  function selectCard(i) {
    sel = i; showTab('cards'); renderCards(); scrollToSel();
  }

  function lookPane() {
    var looks = h('div', { class: 'grid2' }, D.LOOKS.map(function (l) {
      return h('button', { type: 'button', class: 'pick', onclick: function () { applyLook(l); toast(l.name + ' look applied'); } }, [
        h('span', { class: 'chips' }, l.chips.map(function (c) { return h('i', { style: 'background:' + c }); })), l.name
      ]);
    }));

    var backBtns = FC.BACK_STYLES.map(function (s) {
      var th = h('div', { class: 'th' });
      return { style: s, th: th, btn: h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', onclick: function () { set('card.back.style', s); commit(); } }, [th, BACK_NAME[s]]) };
    });
    backSync = function () {
      backBtns.forEach(function (b) {
        b.th.innerHTML = FC.art.back(cfg, b.style);
        b.btn.setAttribute('aria-pressed', cfg.card.back.style === b.style ? 'true' : 'false');
      });
    };
    refreshers.push(backSync); backSync();

    return [
      h('p', { class: 'intro', text: 'Start with a ready-made look, then fine-tune any color or font below.' }),
      sec('Ready-made looks', [looks, h('p', { class: 'hint', text: 'Looks change colors, fonts and card style — your cards stay the same.' })]),
      sec('Page colors', [
        colorCtl('theme.bg', 'Page background'),
        colorCtl('theme.text', 'Headline & text'),
        colorCtl('theme.accent', 'Small label')
      ]),
      sec('Card fronts', [
        colorCtl('card.face', 'Card color'),
        colorCtl('card.ink', 'Letters & symbols'),
        colorCtl('card.border', 'Card edge'),
        rangeCtl('card.borderWidth', 'Edge thickness', 0, 70, 1)
      ]),
      sec('Card backs', [
        h('div', { class: 'backs' }, backBtns.map(function (b) { return b.btn; })),
        colorCtl('card.back.base', 'Back color'),
        colorCtl('card.back.accent', 'Pattern color'),
        textCtl('card.back.monogram', 'Monogram (1–3 letters)', { max: 3, ph: 'e.g. E' }),
        imageCtl('card.back.image', 'Use my own back design'),
        h('p', { class: 'hint', text: 'Uploading your own image replaces the pattern.' })
      ]),
      sec('Fonts', [
        selectCtl('theme.headingFont', 'Headline', fontOpts),
        selectCtl('theme.bodyFont', 'Small text', fontOpts),
        selectCtl('theme.cardFont', 'Card titles', fontOpts)
      ])
    ];
  }

  function layoutPane() {
    return [
      h('p', { class: 'intro', text: 'Control how big the cards are and how they move. Try the phone and tablet previews at the top.' }),
      sec('Size & spacing', [
        rangeCtl('layout.cardWidth', 'Card size', 100, 420, 5, 'px'),
        rangeCtl('layout.gap', 'Space between cards', 0, 120, 2, 'px'),
        rangeCtl('layout.radius', 'Rounded corners', 0, 10, 0.5, '%'),
        rangeCtl('layout.shadow', 'Shadow strength', 0, 100, 5, '%'),
        rangeCtl('layout.titleSize', 'Headline size', 40, 160, 5, '%'),
        checkCtl('layout.fullHeight', 'Fill the whole screen height')
      ]),
      sec('Movement', [
        selectCtl('layout.flip', 'Flip direction', [['horizontal', 'Side to side'], ['vertical', 'Top to bottom']]),
        checkCtl('layout.deal', 'Deal the cards in when the page loads'),
        checkCtl('layout.float', 'Gentle floating'),
        checkCtl('layout.lift', 'Lift a little on hover'),
        h('p', { class: 'hint', text: 'Visitors whose devices ask for reduced motion automatically get a calmer version.' })
      ]),
      sec('Links', [checkCtl('layout.newTab', 'Open links in a new tab')])
    ];
  }

  /* ---- publishing ---- */
  function download(name, text, type) {
    var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type })), download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function copy(text, ok) {
    function fallback() {
      var t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = text;
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); toast(ok); } catch (e) { toast('Couldn’t copy — select the text and press Ctrl+C.'); }
      t.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(ok); }, fallback);
    else fallback();
  }
  function cfgJSON(pretty) { return JSON.stringify(FC.normalize(cfg), null, pretty ? 2 : 0).replace(/</g, '\\u003c'); }
  function usesRelativeImages() {
    var c = FC.normalize(cfg);
    return [c.card.back.image].concat(c.cards.map(function (k) { return k.image; })).some(function (u) { return u && !/^(https?:|data:)/i.test(u); });
  }
  function slug(s) { return (s || 'deck').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deck'; }
  function fetchText(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.text(); }); }
  function buildSite() {
    return Promise.all([fetchText(FC.baseURL + 'flipcards.css'), fetchText(FC.baseURL + 'flipcards.js')]).then(function (a) {
      var c = FC.normalize(cfg);
      return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
        '<title>' + (c.heading.title || 'My deck').replace(/[<>&]/g, '') + '</title>\n<style data-flipcards-css>\n' + a[0] + '\n</style>\n' +
        '<style>html,body{margin:0;background:' + c.theme.bg + '}</style>\n</head>\n<body>\n' +
        '<div data-flipcards>\n<script type="application/json">\n' + cfgJSON(true) + '\n<\/script>\n</div>\n' +
        '<script>\n' + a[1].replace(/<\/script/gi, '<\\/script') + '\n<\/script>\n</body>\n</html>\n';
    });
  }
  function embedCode() {
    var base = FC.baseURL || 'https://YOUR-SITE.com/flipcards/';
    return '<!-- FlipCards: paste where you want the deck to appear -->\n<link rel="stylesheet" href="' + base + 'flipcards.css">\n' +
      '<div data-flipcards>\n<script type="application/json">\n' + cfgJSON(true) + '\n<\/script>\n</div>\n<script src="' + base + 'flipcards.js"><\/script>';
  }
  function shareURL() {
    var c = FC.normalize(cfg), stripped = false;
    c.cards.forEach(function (k) { if (/^data:/.test(k.image)) { k.image = ''; stripped = true; } });
    if (/^data:/.test(c.card.back.image)) { c.card.back.image = ''; stripped = true; }
    return { url: location.origin + location.pathname + '#cfg=' + b64encode(JSON.stringify(c)), stripped: stripped };
  }

  function publishPane() {
    var code = h('textarea', { readonly: true, 'aria-label': 'Embed code', spellcheck: 'false' });
    embedRefresh = function () { code.value = embedCode(); }; embedRefresh();
    var importer = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    importer.addEventListener('change', function () {
      var f = importer.files[0]; if (!f) return;
      f.text().then(function (t) {
        cfg = FC.normalize(JSON.parse(t)); sel = 0; commit(); refreshAll(); renderCards(); toast('Imported ' + f.name);
      }).catch(function () { toast('That file isn’t a valid FlipCards settings file.'); });
      importer.value = '';
    });
    return [
      h('p', { class: 'intro', text: 'Happy with it? Pick whichever way fits how your site is built.' }),
      h('div', { class: 'pub' }, [
        h('h4', { text: '① Get a complete page' }),
        h('p', { text: 'One file you can upload to GitHub Pages, Netlify or any web host. Best if you’re starting a new site.' }),
        h('button', { type: 'button', class: 'btn primary big', text: 'Download my website (.html)', onclick: function () {
          buildSite().then(function (html) {
            download(slug(cfg.heading.title) + '.html', html, 'text/html');
            toast(usesRelativeImages() ? 'Downloaded. Keep your image files next to it.' : 'Downloaded — upload it anywhere.');
          }).catch(function () { toast('Open the builder from a web server (or GitHub Pages) to download.'); });
        } })
      ]),
      h('div', { class: 'pub' }, [
        h('h4', { text: '② Add it to a site you already have' }),
        h('p', { text: 'Paste this where the deck should appear. Works in WordPress, Squarespace, Webflow or plain HTML.' }),
        code,
        h('div', { class: 'actions code-note' }, [h('button', { type: 'button', class: 'btn', text: 'Copy code', onclick: function () { copy(code.value, 'Code copied'); } })]),
        h('p', { class: 'hint', text: 'Upload flipcards.js and flipcards.css to your site too, and the links above will point at them.' })
      ]),
      h('div', { class: 'pub' }, [
        h('h4', { text: '③ Save your work' }),
        h('p', { text: 'Your deck saves automatically in this browser. Keep a copy or share it with someone.' }),
        h('div', { class: 'actions' }, [
          h('button', { type: 'button', class: 'btn', text: 'Download settings', onclick: function () { download('flipcards-settings.json', cfgJSON(true), 'application/json'); } }),
          h('button', { type: 'button', class: 'btn', text: 'Open settings…', onclick: function () { importer.click(); } }),
          h('button', { type: 'button', class: 'btn', text: 'Copy share link', onclick: function () {
            var s = shareURL();
            if (s.url.length > 12000) return toast('Too big for a link — download the settings instead.');
            copy(s.url, s.stripped ? 'Link copied (uploaded images aren’t included)' : 'Share link copied');
          } }), importer
        ])
      ]),
      sec('More', [
        h('div', { class: 'actions' }, [
          h('button', { type: 'button', class: 'btn', text: 'Replay the welcome guide', onclick: function () { openWelcome(1); } }),
          h('button', { type: 'button', class: 'btn', text: 'Load the original portfolio deck', onclick: function () {
            var o = D.merge(D.merge({}, D.clone(D.look('Midnight').patch)), {
              heading: { show: true, eyebrow: 'Choose Your Suit', title: 'Explore My Deck' },
              card: { back: { image: 'cards-back.png', trim: true } },
              cards: [
                { rank: 'E', suit: 'hearts', title: 'Software design', link: '/software-design/', image: 'cards-software.png', trim: true },
                { rank: 'E', suit: 'spades', title: 'Graphic design', link: '/graphic-design/', image: 'cards-graphic-design.png', trim: true },
                { rank: 'E', suit: 'diamonds', title: 'Science projects', link: '/science-projects/', image: 'cards-science.png', trim: true },
                { rank: 'E', suit: 'clubs', title: 'Just for fun', link: '/just-for-fun/', image: 'cards-fun.png', trim: true }
              ] });
            cfg = FC.normalize(o); sel = 0; commit(); refreshAll(); renderCards(); toast('Original deck loaded');
          } }),
          h('button', { type: 'button', class: 'btn danger', text: 'Start over', onclick: function () {
            if (!confirm('Start over? You can still press Undo afterwards.')) return;
            cfg = FC.normalize(startConfig(D.TEMPLATES[0])); sel = 0; commit(); refreshAll(); renderCards(); toast('Started over');
          } })
        ])
      ])
    ];
  }

  /* ---------------------------------------------------------------- *
   * Shell: tabs
   * ---------------------------------------------------------------- */
  var TABS = [['cards', '♠', 'Cards', cardsPane], ['look', '◐', 'Look', lookPane], ['layout', '▦', 'Layout', layoutPane], ['publish', '↗', 'Publish', publishPane]];
  var panes = {}, tabs = {};
  var tablist = h('div', { class: 'tabs', role: 'tablist' });
  panel.appendChild(tablist);
  TABS.forEach(function (t) {
    tabs[t[0]] = h('button', { type: 'button', class: 'tab', role: 'tab', onclick: function () { showTab(t[0]); } }, [h('i', { text: t[1] }), t[2]]);
    panes[t[0]] = h('div', { class: 'pane', role: 'tabpanel' }, t[3]());
    tablist.appendChild(tabs[t[0]]); panel.appendChild(panes[t[0]]);
  });
  function showTab(id) {
    currentTab = id;
    Object.keys(panes).forEach(function (k) { panes[k].hidden = k !== id; tabs[k].setAttribute('aria-selected', k === id ? 'true' : 'false'); });
    markSel();
  }
  function refreshAll() { refreshers.forEach(function (f) { f(); }); }
  showTab('cards');
  document.getElementById('go-publish').addEventListener('click', function () { showTab('publish'); });

  /* ---- device preview ---- */
  [].forEach.call(document.querySelectorAll('[data-size]'), function (b) {
    b.addEventListener('click', function () {
      frame.dataset.size = b.dataset.size;
      [].forEach.call(document.querySelectorAll('[data-size]'), function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
    });
  });

  /* ---------------------------------------------------------------- *
   * Welcome guide (3 steps; the live preview stays visible beside it)
   * ---------------------------------------------------------------- */
  var wStep = 1, wTpl = startTpl ? startTpl.id : null, wLook = startTpl ? startTpl.look : null;

  function openWelcome(step) { wStep = step || 1; welcomeEl.hidden = false; renderWelcome(); markSel(); }
  function closeWelcome() { welcomeEl.hidden = true; store(WKEY, '1'); refreshAll(); markSel(); }
  function finishWelcome() {
    closeWelcome(); showTab('cards'); sel = 0; renderCards(); markSel();
    toast('All set! Click any card to edit it.');
  }

  function renderWelcome() {
    welcomeEl.textContent = '';
    var body = h('div', { class: 'w-in' });
    var dots = h('div', { class: 'w-dots' }, [1, 2, 3].map(function (n) { return h('i', { class: n <= wStep ? 'on' : '' }); }));
    body.appendChild(dots);

    if (wStep === 1) {
      body.appendChild(h('h2', { id: 'w-title', text: 'Welcome to FlipCards' }));
      body.appendChild(h('p', { text: 'Let’s set up your deck in three quick steps. You’ll see it change in the preview as you go. What’s your deck for?' }));
      body.appendChild(h('div', { class: 'w-list' }, STARTS.map(function (t) {
        var glyphs = t.cards.slice(0, 4).map(function (c) { return SUIT_GLYPH[c.suit]; }).join(' ');
        return h('button', { type: 'button', class: 'tplbtn', 'aria-pressed': wTpl === t.id ? 'true' : 'false', onclick: function () {
          wTpl = t.id; wLook = t.look; applyStart(t); renderWelcome();
        } }, [h('b', { text: t.name }), h('span', { text: t.blurb }), h('em', { text: glyphs })]);
      })));
    } else if (wStep === 2) {
      body.appendChild(h('h2', { id: 'w-title', text: 'Pick a look' }));
      body.appendChild(h('p', { text: 'Tap one to try it on. You can fine-tune every color and font later.' }));
      body.appendChild(h('div', { class: 'grid2' }, D.LOOKS.map(function (l) {
        return h('button', { type: 'button', class: 'pick', 'aria-pressed': wLook === l.name ? 'true' : 'false', onclick: function () {
          wLook = l.name; applyLook(l); renderWelcome();
        } }, [h('span', { class: 'chips' }, l.chips.map(function (c) { return h('i', { style: 'background:' + c }); })), l.name]);
      })));
    } else {
      body.appendChild(h('h2', { id: 'w-title', text: 'Name your deck' }));
      body.appendChild(h('p', { text: 'This is the text above your cards. Leave the small label empty if you don’t want one.' }));
      var reg = [];
      body.appendChild(textCtl('heading.title', 'Headline', {}, reg));
      body.appendChild(textCtl('heading.eyebrow', 'Small label', {}, reg));
      body.appendChild(h('div', { class: 'w-tip', text: 'Next, click any card in the preview to rename it and set where it links.' }));
    }
    welcomeEl.appendChild(body);

    var foot = h('div', { class: 'w-foot' });
    foot.appendChild(h('button', { type: 'button', class: 'skip', text: 'Skip the guide', onclick: closeWelcome }));
    if (wStep > 1) foot.appendChild(h('button', { type: 'button', class: 'btn', text: 'Back', onclick: function () { wStep--; renderWelcome(); } }));
    foot.appendChild(h('button', { type: 'button', class: 'btn primary', text: wStep < 3 ? 'Next' : 'Open the editor', onclick: function () {
      if (wStep < 3) { if (wStep === 1 && !wTpl) { wTpl = 'portfolio'; wLook = D.TEMPLATES[0].look; } wStep++; renderWelcome(); }
      else finishWelcome();
    } }));
    welcomeEl.appendChild(foot);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !welcomeEl.hidden) closeWelcome(); });

  window.addEventListener('hashchange', function () {
    var m2 = location.hash.match(/^#cfg=([\w\-]+)/);
    if (!m2) return;
    try { cfg = FC.normalize(JSON.parse(b64decode(m2[1]))); commit(); refreshAll(); renderCards(); } catch (e) { /* ignore */ }
  });

  updHist();
  if (showWelcome) openWelcome(startTpl ? 2 : 1);
  markSel();
})();
