/* Homepage behaviour: realistic table + scroll-driven motion */
(function () {
  'use strict';
  var FC = window.FlipCards, D = window.FCData;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vh = innerHeight;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  /* ---- card art ---- */
  var base = { card: { ink: '#f6efe2', border: '#f6efe2', borderWidth: 26 }, layout: { radius: 4 } };
  function backSvg(style, bg, fg, mono) {
    return FC.art.back({ card: { border: '#f6efe2', borderWidth: 30, back: { base: bg, accent: fg, monogram: mono || '' } } }, style);
  }

  /* ---- hero: dealt cards (face-down, flip with scroll) ---- */
  var cloth = document.getElementById('cloth');
  var dealt = document.getElementById('dealt');
  var hand = [
    { suit: 'hearts',   title: 'Menu',    face: '#b3262e', r: -12, y: 4 },
    { suit: 'spades',   title: 'Journal', face: '#1a1d21', r: -6,  y: 0.8 },
    { suit: 'diamonds', title: 'Shop',    face: '#2a4a9f', r: 0,   y: 0 },
    { suit: 'clubs',    title: 'Contact', face: '#1a1d21', r: 6,   y: 0.8 },
    { suit: 'star',     title: 'Events',  face: '#b3262e', r: 12,  y: 4 }
  ];
  var links = ['/menu/', '/journal/', '/shop/', '/contact/', '/events/'];
  var tip = el('div', 'tip');
  var cards = hand.map(function (c, i) {
    var d = el('div', 'dc');
    d.style.setProperty('--r', c.r + 'deg');
    d.style.setProperty('--y', c.y + 'cqw');
    d.style.setProperty('--d', (0.2 + i * 0.13) + 's');
    d.style.setProperty('--dx', '30cqw');
    d.innerHTML = '<div class="tilt"><div class="flip"><div class="face front">' +
      FC.art.front(base, { rank: 'A', suit: c.suit, title: c.title, face: c.face }) + '<i class="gloss"></i></div>' +
      '<div class="face back">' + backSvg('classic', '#7d1a21', '#f1d9a6') + '</div></div></div>';
    dealt.appendChild(d);
    var tilt = d.querySelector('.tilt');
    d.addEventListener('mousemove', function (e) {
      var r = d.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      tilt.style.setProperty('--ry', ((px - .5) * 28) + 'deg');
      tilt.style.setProperty('--rx', ((.5 - py) * 22) + 'deg');
      tilt.style.setProperty('--tz', '30px');
      tilt.style.setProperty('--gx', (px * 100) + '%');
    });
    d.addEventListener('mouseenter', function () {
      var cr = cloth.getBoundingClientRect(), r = d.getBoundingClientRect();
      tip.textContent = '\u2192 ' + links[i];
      tip.style.left = (r.left + r.width / 2 - cr.left) + 'px';
      tip.style.top = (r.top - cr.top + 4) + 'px';
      tip.classList.add('on');
    });
    d.addEventListener('click', function () {
      var fl = d.querySelector('.flip');
      fl.classList.add('t');
      d._ov = (parseFloat(fl.style.getPropertyValue('--fa')) < 90) ? 180 : 0;
      fl.style.setProperty('--fa', d._ov + 'deg');
    });
    d.addEventListener('mouseleave', function () {
      tip.classList.remove('on');
      tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--tz', '0px');
    });
    return d;
  });

  /* deck of cards on the felt */
  var deck = document.getElementById('deck');
  for (var k = 0; k < 7; k++) { var di = el('i', '', backSvg('classic', '#7d1a21', '#f1d9a6')); di.style.setProperty('--k', k); deck.appendChild(di); }

  /* chip stacks */
  var chips = document.getElementById('chips'), ck = 0;
  [
    { l: '3%',  b: '36%', c: '#c8372d', n: 6 },
    { l: '8.5%', b: '27%', c: '#16181a', n: 4 },
    { l: '87%', b: '30%', c: '#2a4a9f', n: 5 },
    { l: '91%', b: '40%', c: '#c8372d', n: 3 }
  ].forEach(function (s) {
    var w = el('div', 'stk'); w.style.left = s.l; w.style.bottom = s.b;
    for (var i = 0; i < s.n; i++) {
      var c = el('span', 'chip');
      c.style.setProperty('--i', i); c.style.setProperty('--k', ck++); c.style.setProperty('--c', s.c);
      c.style.setProperty('--dx', ((i * 37 % 5) - 2) * 0.07 + 'cqw');
      w.appendChild(c);
    }
    chips.appendChild(w);
  });

  /* table leans slightly toward the pointer */
  if (!reduce) tableWrap0().addEventListener('mousemove', function (e) {
    var r = this.getBoundingClientRect();
    document.getElementById('table').style.setProperty('--mx', (((e.clientX - r.left) / r.width - 0.5) * 5) + 'deg');
  });
  function tableWrap0() { return document.querySelector('.table-wrap'); }

  /* lamp follows the pointer */
  cloth.appendChild(tip);
  cloth.addEventListener('mousemove', function (e) {
    var r = cloth.getBoundingClientRect();
    cloth.style.setProperty('--lx', ((e.clientX - r.left) / r.width * 100) + '%');
    cloth.style.setProperty('--ly', ((e.clientY - r.top) / r.height * 100) + '%');
  });

  /* ---- headings: split into words ---- */
  [].forEach.call(document.querySelectorAll('.split'), function (h) {
    var t = h.textContent.trim().replace(/\s+/g, ' ');
    h.setAttribute('aria-label', t);
    h.innerHTML = t.split(' ').map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w + '</span></span>'; }).join(' ');
  });

  /* ---- marquee band ---- */
  var band = document.getElementById('band'), seg = '';
  for (var n = 0; n < 6; n++) seg += '<span>Hearts</span><b>&hearts;</b><span>Spades</span><b>&spades;</b><span>Clubs</span><b>&clubs;</b><span>Diamonds</span><b>&diams;</b>';
  band.innerHTML = seg;

  /* ---- templates: live decks that deal when scrolled into view ---- */
  var grid = document.getElementById('template-grid');
  D.TEMPLATES.forEach(function (t) {
    var cfg = D.config(t.id, t.look);
    D.merge(cfg, { heading: { show: false }, layout: { fullHeight: false, float: false, deal: !reduce, cardWidth: 130, gap: 14, lift: false } });
    cfg.cards.forEach(function (c) { c.link = ''; });
    var tile = el('article', 'tpl');
    var deckEl = el('div', 'tpl-deck'), host = el('div');
    deckEl.appendChild(host);
    var info = el('div', 'tpl-info', '<div><h3></h3><p></p></div><a>Use this deck &rarr;</a>');
    info.querySelector('h3').textContent = t.name;
    info.querySelector('p').textContent = t.blurb;
    info.querySelector('a').href = 'builder.html?t=' + encodeURIComponent(t.id);
    tile.appendChild(deckEl); tile.appendChild(info);
    grid.appendChild(tile);
    FC.mount(host, cfg, { compact: true });
  });

  /* ---- code: lines type in ---- */
  var code = document.querySelector('#snippet code');
  var srcLines = code.textContent.split('\n');
  code.innerHTML = '';
  srcLines.forEach(function (ln, i) {
    var sp = el('span', 'ln'); sp.style.setProperty('--i', i); sp.textContent = ln;
    code.appendChild(sp);
    if (i < srcLines.length - 1) code.appendChild(document.createTextNode('\n'));
  });

  /* ---- reveal targets ---- */
  function mark(sel, cls, stagger) {
    [].forEach.call(document.querySelectorAll(sel), function (e, i) {
      e.classList.add('rv'); if (cls) e.classList.add(cls);
      if (stagger) e.style.setProperty('--i', i % 4);
    });
  }
  mark('.frow-copy', 'left'); mark('.tpl', '', true); mark('.sec-sub'); mark('.dev-copy', 'left'); mark('.steps li', 'pop', true); mark('.faq-list details', '', true);
  var codeBox = document.querySelector('.code-box'); codeBox.classList.add('rv', 'right');

  var targets = [].slice.call(document.querySelectorAll('.rv, .split'));
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(function (t) { t.classList.add('on'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) { if (t.classList.contains('now')) requestAnimationFrame(function () { t.classList.add('on'); }); else io.observe(t); });
  }

  /* ---- closer: floating backs and chips (parallax) ---- */
  var floats = document.getElementById('floats');
  [
    { t: 'back', s: 'classic',   bg: '#7d1a21', fg: '#f1d9a6', l: 6,  tp: 38, w: 110, sp: -.18, r: -14 },
    { t: 'back', s: 'diamonds',  bg: '#14231f', fg: '#e6c97d', l: 82, tp: 30, w: 130, sp: -.28, r: 12 },
    { t: 'back', s: 'starburst', bg: '#1b3f6e', fg: '#e9e1cf', l: 20, tp: 62, w: 90,  sp: -.12, r: 9 },
    { t: 'back', s: 'crest',     bg: '#1a1d21', fg: '#e6c97d', l: 70, tp: 64, w: 100, sp: -.22, r: -10 },
    { t: 'chip', c: '#c8372d', l: 14, tp: 30, w: 58, sp: -.35, r: 0 },
    { t: 'chip', c: '#16181a', l: 90, tp: 58, w: 52, sp: -.1, r: 0 },
    { t: 'chip', c: '#2a4a9f', l: 66, tp: 80, w: 64, sp: -.3, r: 0 }
  ].forEach(function (f) {
    var d = el('div', 'f ' + (f.t === 'chip' ? 'c' : ''));
    d.style.left = f.l + '%'; d.style.top = f.tp + '%'; d.style.width = f.w + 'px';
    d.style.height = f.t === 'chip' ? f.w + 'px' : (f.w * 1.43) + 'px';
    if (f.t === 'chip') d.style.setProperty('--c', f.c); else d.innerHTML = backSvg(f.s, f.bg, f.fg);
    d.dataset.sp = f.sp; d.dataset.r = f.r;
    floats.appendChild(d);
  });

  /* ---- copy + menu ---- */
  var btn = document.getElementById('copy-snippet'), pre = document.getElementById('snippet');
  btn.addEventListener('click', function () {
    function done(ok) { btn.textContent = ok ? 'Copied' : 'Press Ctrl+C'; setTimeout(function () { btn.textContent = 'Copy'; }, 2000); }
    function select() { var r = document.createRange(); r.selectNodeContents(pre); var s = getSelection(); s.removeAllRanges(); s.addRange(r); done(false); }
    var txt = pre.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, select); else select();
  });
  var mb = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  function closeMenu() { menu.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); mb.textContent = 'Menu'; }
  mb.addEventListener('click', function () { var o = menu.classList.toggle('open'); mb.setAttribute('aria-expanded', o ? 'true' : 'false'); mb.textContent = o ? 'Close' : 'Menu'; });
  [].forEach.call(menu.querySelectorAll('a'), function (a) { a.addEventListener('click', closeMenu); });
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---- scroll loop ---- */
  var nav = document.querySelector('.nav'), prog = document.getElementById('progress'),
      table = document.getElementById('table'), tableWrap = document.querySelector('.table-wrap'),
      bandEl = document.querySelector('.band'), stepsEl = document.querySelector('.steps'),
      stepLis = [].slice.call(document.querySelectorAll('.steps li')),
      shots = [].slice.call(document.querySelectorAll('.shot')),
      fl = [].slice.call(floats.children), closer = document.querySelector('.closer'), lastY = scrollY, ticking = false;

  function frame() {
    ticking = false;
    var y = scrollY, doc = document.documentElement;
    prog.style.transform = 'scaleX(' + clamp(y / (doc.scrollHeight - vh), 0, 1) + ')';
    nav.classList.toggle('stuck', y > 10);
    if (!menu.classList.contains('open')) { if (y > lastY + 4 && y > 240) nav.classList.add('hide'); else if (y < lastY - 4) nav.classList.remove('hide'); }
    lastY = y;
    if (reduce) return;

    /* table: tilts flat and cards flip over as you scroll */
    var r = tableWrap.getBoundingClientRect();
    var t = clamp((vh * 0.95 - r.top) / (vh * 0.8), 0, 1);
    table.style.setProperty('--tx', (34 * (1 - t)) + 'deg');
    table.style.setProperty('--ts', (0.9 + 0.1 * t).toFixed(3));
    cloth.style.setProperty('--ly', (26 + t * 24) + '%');
    cards.forEach(function (c, i) {
      if (c._ov !== undefined) return;
      var f = clamp((t - 0.42 - i * 0.085) / 0.2, 0, 1);
      f = f * f * (3 - 2 * f);
      c.querySelector('.flip').style.setProperty('--fa', (180 * (1 - f)) + 'deg');
      c.querySelector('.gloss').style.setProperty('--gx', (f * 120 - 10) + '%');
    });

    /* marquee */
    var br = bandEl.getBoundingClientRect();
    bandEl.firstElementChild.style.setProperty('--bx', (-(vh - br.top) * 0.55 - 120) + 'px');

    /* screenshots swing flat as they arrive */
    shots.forEach(function (sh) {
      var q = sh.getBoundingClientRect();
      var e = clamp((vh * 0.95 - q.top) / (vh * 0.6), 0, 1);
      sh.style.setProperty('--e', (1 - Math.pow(1 - e, 3)).toFixed(3));
    });

    /* steps progress line */
    var sr = stepsEl.getBoundingClientRect();
    var sp = clamp((vh * 0.75 - sr.top) / (sr.height + vh * 0.15), 0, 1);
    stepsEl.style.setProperty('--p', sp.toFixed(3));
    stepLis.forEach(function (li, i) { li.classList.toggle('act', sp > i * 0.34 + 0.02); });

    /* closer floats */
    var cr = closer.getBoundingClientRect(), mid = cr.top + cr.height / 2 - vh / 2;
    fl.forEach(function (f) {
      f.style.setProperty('--py', (mid * parseFloat(f.dataset.sp)) + 'px');
      f.style.setProperty('--pr', (parseFloat(f.dataset.r) + mid * 0.02) + 'deg');
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { vh = innerHeight; onScroll(); });
  if (reduce) cards.forEach(function (c) { c.querySelector('.flip').style.setProperty('--fa', '0deg'); table.style.setProperty('--tx', '0deg'); table.style.setProperty('--ts', '1'); });
  frame();
})();
