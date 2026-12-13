/*! FlipCards — a customizable flip-card deck you can drop into any site.
 *
 *   <div data-flipcards>
 *     <script type="application/json">{ ...config... }</script>
 *   </div>
 *   <script src="flipcards.js"></script>
 *
 * or from JavaScript:  FlipCards.mount(element, config)
 */
(function (global) {
  'use strict';

  var CURRENT = document.currentScript;
  var BASE = CURRENT && CURRENT.src ? CURRENT.src.replace(/[^\/]*$/, '').replace(/\?.*$/, '') : '';
  var uid = 0;

  /* ------------------------------------------------------------------ *
   * Catalog
   * ------------------------------------------------------------------ */
  var SUITS = ['hearts', 'spades', 'diamonds', 'clubs', 'star', 'none'];
  var BACK_STYLES = ['classic', 'diamonds', 'starburst', 'crest'];
  var BACK_ALIAS = { ornate: 'classic', lattice: 'diamonds', dots: 'diamonds', stripes: 'starburst', solid: 'crest' };

  var FONTS = [
    { name: 'System Serif', cat: 'serif', google: false },
    { name: 'System Sans', cat: 'sans', google: false },
    { name: 'Playfair Display', cat: 'serif', google: true },
    { name: 'Cormorant Garamond', cat: 'serif', google: true },
    { name: 'DM Serif Display', cat: 'serif', google: true },
    { name: 'Lora', cat: 'serif', google: true },
    { name: 'Libre Baskerville', cat: 'serif', google: true },
    { name: 'Cinzel', cat: 'serif', google: true },
    { name: 'Inter', cat: 'sans', google: true },
    { name: 'Space Grotesk', cat: 'sans', google: true },
    { name: 'Poppins', cat: 'sans', google: true },
    { name: 'Montserrat', cat: 'sans', google: true },
    { name: 'DM Sans', cat: 'sans', google: true },
    { name: 'Oswald', cat: 'sans', google: true },
    { name: 'Alex Brush', cat: 'script', google: true },
    { name: 'Great Vibes', cat: 'script', google: true },
    { name: 'Dancing Script', cat: 'script', google: true },
    { name: 'Pacifico', cat: 'script', google: true },
    { name: 'Abril Fatface', cat: 'display', google: true },
    { name: 'Bebas Neue', cat: 'display', google: true },
    { name: 'Permanent Marker', cat: 'display', google: true },
    { name: 'Press Start 2P', cat: 'display', google: true }
  ];
  var FALLBACK = {
    serif: 'Georgia, "Times New Roman", serif',
    sans: 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif',
    script: '"Brush Script MT", cursive',
    display: 'Impact, "Arial Black", sans-serif'
  };

  var DEFAULTS = {
    theme: {
      bg: '#060c1a', text: '#cdcfd4', accent: '#7fc1ea',
      headingFont: 'System Serif', bodyFont: 'System Sans', cardFont: 'Alex Brush'
    },
    heading: { show: true, eyebrow: 'Choose Your Suit', title: 'Explore My Deck' },
    layout: {
      cardWidth: 240, gap: 48, radius: 4, shadow: 60, titleSize: 100,
      flip: 'horizontal', deal: true, float: true, lift: true, fullHeight: true, newTab: false
    },
    card: {
      face: '#0b4268', ink: '#c9ccd3', border: '#ffffff', borderWidth: 36,
      back: { style: 'classic', base: '#0b4268', accent: '#c9ccd3', monogram: '', image: '', trim: false }
    },
    cards: [
      { rank: 'A', suit: 'hearts',   title: 'About',    link: '#about' },
      { rank: 'A', suit: 'spades',   title: 'Projects', link: '#projects' },
      { rank: 'A', suit: 'diamonds', title: 'Journal',  link: '#journal' },
      { rank: 'A', suit: 'clubs',    title: 'Contact',  link: '#contact' }
    ]
  };

  /* ------------------------------------------------------------------ *
   * Sanitising helpers. Configs can arrive from URLs, imports and embeds,
   * so every value is checked before it reaches the DOM.
   * ------------------------------------------------------------------ */
  function hex(v, fb) {
    return typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim()) ? v.trim() : fb;
  }
  function num(v, fb, min, max) {
    v = parseFloat(v);
    return isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;
  }
  function str(v, fb, max) { return typeof v === 'string' ? v.slice(0, max || 200) : fb; }
  function bool(v, fb) { return typeof v === 'boolean' ? v : fb; }
  function oneOf(v, list, fb) { return list.indexOf(v) > -1 ? v : fb; }
  function font(v, fb) {
    for (var i = 0; i < FONTS.length; i++) if (FONTS[i].name === v) return v;
    return fb;
  }
  function hasScheme(u) { return /^[a-z][a-z0-9+.\-]*:/i.test(u); }
  function safeLink(u) {
    u = typeof u === 'string' ? u.trim().slice(0, 500) : '';
    if (!u) return '';
    if (hasScheme(u)) return /^(https?|mailto|tel):/i.test(u) ? u : '';
    return u;
  }
  function safeImg(u) {
    u = typeof u === 'string' ? u.trim() : '';
    if (!u || u.length > 4000000) return '';
    if (hasScheme(u)) return /^(https?:|data:image\/(png|jpe?g|webp|gif|avif);base64,)/i.test(u) ? u : '';
    return u;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    var x = rgb(a), y = rgb(b);
    return '#' + [0, 1, 2].map(function (i) {
      return ('0' + Math.round(x[i] + (y[i] - x[i]) * t).toString(16)).slice(-2);
    }).join('');
  }

  /** Returns a complete, validated config. Missing or bad values fall back to defaults. */
  function normalize(input) {
    input = input && typeof input === 'object' ? input : {};
    var D = DEFAULTS, t = input.theme || {}, h = input.heading || {}, l = input.layout || {};
    var c = input.card || {}, b = c.back || {};
    var out = {
      version: 1,
      theme: {
        bg: hex(t.bg, D.theme.bg), text: hex(t.text, D.theme.text), accent: hex(t.accent, D.theme.accent),
        headingFont: font(t.headingFont, D.theme.headingFont),
        bodyFont: font(t.bodyFont, D.theme.bodyFont),
        cardFont: font(t.cardFont, D.theme.cardFont)
      },
      heading: {
        show: bool(h.show, true),
        eyebrow: str(h.eyebrow, D.heading.eyebrow, 80),
        title: str(h.title, D.heading.title, 80)
      },
      layout: {
        cardWidth: num(l.cardWidth, D.layout.cardWidth, 100, 420),
        gap: num(l.gap, D.layout.gap, 0, 120),
        radius: num(l.radius, D.layout.radius, 0, 10),
        shadow: num(l.shadow, D.layout.shadow, 0, 100),
        titleSize: num(l.titleSize, D.layout.titleSize, 40, 160),
        flip: l.flip === 'vertical' ? 'vertical' : 'horizontal',
        deal: bool(l.deal, true), float: bool(l.float, true), lift: bool(l.lift, true),
        fullHeight: bool(l.fullHeight, true), newTab: bool(l.newTab, false)
      },
      card: {
        face: hex(c.face, D.card.face), ink: hex(c.ink, D.card.ink), border: hex(c.border, D.card.border),
        borderWidth: num(c.borderWidth, D.card.borderWidth, 0, 70),
        back: {
          style: oneOf(BACK_ALIAS[b.style] || b.style, BACK_STYLES, 'classic'),
          base: hex(b.base, D.card.back.base), accent: hex(b.accent, D.card.back.accent),
          monogram: str(b.monogram, '', 3), image: safeImg(b.image), trim: bool(b.trim, false)
        }
      },
      cards: []
    };
    var list = Array.isArray(input.cards) ? input.cards : D.cards;
    list.slice(0, 24).forEach(function (k) {
      k = k && typeof k === 'object' ? k : {};
      out.cards.push({
        rank: str(k.rank, 'A', 3),
        suit: oneOf(k.suit, SUITS, 'hearts'),
        title: str(k.title, '', 60),
        link: safeLink(k.link),
        face: k.face ? hex(k.face, '') : '',
        image: safeImg(k.image),
        trim: bool(k.trim, false),
        titleTilt: num(k.titleTilt, -8, -30, 30)
      });
    });
    return out;
  }

  /* ------------------------------------------------------------------ *
   * Fonts
   * ------------------------------------------------------------------ */
  function fontStack(name) {
    if (name === 'System Serif') return FALLBACK.serif;
    if (name === 'System Sans') return FALLBACK.sans;
    var f = FONTS.filter(function (x) { return x.name === name; })[0];
    return '"' + name + '", ' + FALLBACK[f ? f.cat : 'sans'];
  }
  function loadFonts(theme) {
    var used = [theme.headingFont, theme.bodyFont, theme.cardFont].filter(function (n, i, a) {
      var f = FONTS.filter(function (x) { return x.name === n; })[0];
      return f && f.google && a.indexOf(n) === i;
    });
    var link = document.getElementById('fc-fonts');
    if (!used.length) { if (link) link.remove(); return; }
    var href = 'https://fonts.googleapis.com/css2?' + used.map(function (n) {
      return 'family=' + encodeURIComponent(n).replace(/%20/g, '+');
    }).join('&') + '&display=swap';
    if (!link) {
      link = document.createElement('link');
      link.id = 'fc-fonts';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  }

  /* ------------------------------------------------------------------ *
   * Card art (inline SVG, 872 x 1247 viewBox)
   * ------------------------------------------------------------------ */
  var W = 872, H = 1247;

  /** Suit glyphs drawn in a 100 x 100 box. */
  function suitShape(name) {
    switch (name) {
      case 'hearts':
        return '<path d="M50 92C12 62 4 38 20 20C34 6 50 16 50 30C50 16 66 6 80 20C96 38 88 62 50 92Z"/>';
      case 'diamonds':
        return '<path d="M50 4L88 50L50 96L12 50Z"/>';
      case 'spades':
        return '<path d="M50 4C50 4 94 38 94 62C94 78 72 86 58 72C60 84 62 92 72 97L28 97C38 92 40 84 42 72C28 86 6 78 6 62C6 38 50 4 50 4Z"/>';
      case 'clubs':
        return '<circle cx="50" cy="27" r="21"/><circle cx="26" cy="62" r="21"/><circle cx="74" cy="62" r="21"/>' +
               '<path d="M50 45L60 97L40 97Z"/><rect x="28" y="48" width="44" height="22"/>';
      case 'star':
        return '<path d="M50 4L62 37L97 37L69 58L80 92L50 71L20 92L31 58L3 37L38 37Z"/>';
      default:
        return '';
    }
  }

  function wrapTitle(t) {
    var words = t.trim().split(/\s+/).filter(Boolean), lines = [], cur = '';
    words.forEach(function (w) {
      if (cur && (cur + ' ' + w).length > 11) { lines.push(cur); cur = w; }
      else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 4);
  }

  function frontSVG(card, cfg) {
    var c = cfg.card, bw = c.borderWidth, face = card.face || c.face, ink = c.ink;
    var rx = (W * cfg.layout.radius / 100).toFixed(1), ry = (H * cfg.layout.radius / 100).toFixed(1);
    var mark = mix(face, ink, 0.2);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">';
    if (bw > 0) s += '<rect width="' + W + '" height="' + H + '" rx="' + rx + '" ry="' + ry + '" fill="' + c.border + '"/>';
    s += '<rect x="' + bw + '" y="' + bw + '" width="' + (W - 2 * bw) + '" height="' + (H - 2 * bw) +
         '" rx="' + Math.max(0, rx - bw) + '" ry="' + Math.max(0, ry - bw) + '" fill="' + face + '"/>';

    // big watermark suit
    if (card.suit !== 'none') {
      s += '<g transform="translate(436 600) scale(5.2) translate(-50 -50)" fill="' + mark + '">' + suitShape(card.suit) + '</g>';
    }

    // title
    var lines = wrapTitle(card.title);
    if (lines.length) {
      var maxLen = Math.max.apply(null, lines.map(function (x) { return x.length; }));
      var size = Math.min(190, 640 / (Math.max(maxLen, 4) * 0.46));
      var lh = size * 0.95, y0 = 640 - (lines.length - 1) * lh / 2 + size * 0.3;
      s += '<g transform="rotate(' + card.titleTilt + ' 436 640)" fill="' + ink + '" text-anchor="middle" font-size="' + size.toFixed(1) + '">';
      lines.forEach(function (ln, i) {
        s += '<text x="436" y="' + (y0 + i * lh).toFixed(1) + '">' + esc(ln) + '</text>';
      });
      s += '</g>';
    }

    // corner indices (top-left, mirrored bottom-right)
    var corner = '<text class="fc-index" x="125" y="' + (bw + 150) + '" text-anchor="middle" font-size="130" fill="' + ink + '">' + esc(card.rank) + '</text>';
    if (card.suit !== 'none') {
      corner += '<g transform="translate(88 ' + (bw + 185) + ') scale(0.74)" fill="' + ink + '">' + suitShape(card.suit) + '</g>';
    }
    s += corner + '<g transform="rotate(180 436 623.5)">' + corner + '</g>';
    return s + '</svg>';
  }

  function f1(n) { return (+n).toFixed(1); }

  /* ---- card backs: every design is 180° rotationally symmetric, like a real deck ---- */
  function petals(cx, cy, r, A) {
    var s = '<g transform="translate(' + cx + ' ' + cy + ')" fill="none" stroke="' + A + '" stroke-width="3">';
    for (var i = 0; i < 12; i++) {
      s += '<ellipse cx="0" cy="' + f1(-r * 0.55) + '" rx="' + f1(r * 0.17) + '" ry="' + f1(r * 0.42) + '" transform="rotate(' + (i * 30) + ')"/>';
    }
    return s + '</g>';
  }
  function rays(cx, cy, r, A, n) {
    var s = '<g stroke="' + A + '" stroke-linecap="round" fill="none">';
    for (var i = 0; i < n; i++) {
      var a = i * 2 * Math.PI / n, long = i % 2 === 0, r1 = r * 0.3, r2 = r * (long ? 0.88 : 0.68);
      s += '<line x1="' + f1(cx + Math.cos(a) * r1) + '" y1="' + f1(cy + Math.sin(a) * r1) + '" x2="' + f1(cx + Math.cos(a) * r2) +
           '" y2="' + f1(cy + Math.sin(a) * r2) + '" stroke-width="' + (long ? 3.5 : 2.5) + '"/>';
    }
    return s + '</g>';
  }
  function monoDisk(k, r) {
    if (!k.mono) return '';
    return '<circle cx="' + k.cx + '" cy="' + k.cy + '" r="' + r + '" fill="' + k.B + '" stroke="' + k.A + '" stroke-width="6"/>' +
           '<text x="' + k.cx + '" y="' + (k.cy + 4) + '" text-anchor="middle" dominant-baseline="central" font-size="' +
           (k.mono.length > 2 ? 96 : 140) + '" fill="' + k.A + '">' + esc(k.mono) + '</text>';
  }
  function frame(x, y, A, sw, rx) {
    return '<rect x="' + x + '" y="' + y + '" width="' + (W - 2 * x) + '" height="' + (H - 2 * y) + '" rx="' + (rx || 18) +
           '" fill="none" stroke="' + A + '" stroke-width="' + sw + '"/>';
  }
  function fleur(x, y, A, rot) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ')" fill="' + A + '">' +
           '<path d="M0 -36L22 0L0 36L-22 0Z"/><circle cx="-42" cy="0" r="6"/><circle cx="42" cy="0" r="6"/></g>';
  }

  var BACKS = {
    /* ornate scale-work border, dotted panel, twin medallions */
    classic: function (k) {
      var A = k.A, B = k.B, P = k.P, f = k.bw + 60, px = f + 84, py = f + 84, pw = W - 2 * px, ph = H - 2 * py;
      var defs = '<pattern id="' + P + 's" width="44" height="44" patternUnits="userSpaceOnUse">' +
        [[0, 0], [44, 0], [0, 44], [44, 44], [22, 22]].map(function (c) {
          return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="22" fill="none" stroke="' + A + '" stroke-width="2.4" opacity="0.7"/>';
        }).join('') + '</pattern>' +
        '<pattern id="' + P + 'd" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="15" cy="15" r="3.2" fill="' + A + '" opacity="0.5"/></pattern>' +
        '<clipPath id="' + P + 'c"><rect x="' + px + '" y="' + py + '" width="' + pw + '" height="' + ph + '"/></clipPath>';
      var s = frame(k.bw + 24, k.bw + 24, A, 5) + frame(k.bw + 40, k.bw + 40, A, 2);
      s += '<rect x="' + f + '" y="' + f + '" width="' + (W - 2 * f) + '" height="' + (H - 2 * f) + '" fill="url(#' + P + 's)"/>';
      s += '<rect x="' + f + '" y="' + f + '" width="' + (W - 2 * f) + '" height="' + (H - 2 * f) + '" fill="none" stroke="' + A + '" stroke-width="4"/>';
      s += '<rect x="' + px + '" y="' + py + '" width="' + pw + '" height="' + ph + '" fill="' + B + '" stroke="' + A + '" stroke-width="5"/>';
      s += '<rect x="' + px + '" y="' + py + '" width="' + pw + '" height="' + ph + '" fill="url(#' + P + 'd)"/>';
      s += '<g clip-path="url(#' + P + 'c)" fill="none" stroke="' + A + '" stroke-width="3">';
      [[px, py], [px + pw, py], [px, py + ph], [px + pw, py + ph]].forEach(function (pt) {
        [120, 90, 60, 30].forEach(function (r) { s += '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="' + r + '"/>'; });
      });
      s += '</g>';
      s += fleur(k.cx, py + 56, A) + fleur(k.cx, H - py - 56, A, 180) + fleur(px + 50, k.cy, A, 90) + fleur(W - px - 50, k.cy, A, 90);
      [-200, 200].forEach(function (dy) {
        var y = k.cy + dy;
        s += '<circle cx="' + k.cx + '" cy="' + y + '" r="168" fill="' + B + '" stroke="' + A + '" stroke-width="6"/>' +
             '<circle cx="' + k.cx + '" cy="' + y + '" r="146" fill="none" stroke="' + A + '" stroke-width="2.5"/>' +
             rays(k.cx, y, 146, A, 36) + petals(k.cx, y, 70, A) +
             '<circle cx="' + k.cx + '" cy="' + y + '" r="14" fill="' + A + '"/>';
      });
      s += k.mono ? monoDisk(k, 104)
        : '<circle cx="' + k.cx + '" cy="' + k.cy + '" r="54" fill="' + B + '" stroke="' + A + '" stroke-width="5"/><circle cx="' + k.cx + '" cy="' + k.cy + '" r="20" fill="' + A + '"/>';
      return { defs: defs, body: s };
    },

    /* classic diamond-lattice back */
    diamonds: function (k) {
      var A = k.A, B = k.B, P = k.P, f = k.bw + 64;
      var defs = '<pattern id="' + P + 'l" width="72" height="72" patternUnits="userSpaceOnUse" patternTransform="translate(' + (k.cx % 72) + ' ' + (k.cy % 72) + ')">' +
        '<path d="M36 0L72 36L36 72L0 36Z" fill="none" stroke="' + A + '" stroke-width="3" opacity="0.8"/>' +
        '<path d="M36 24L48 36L36 48L24 36Z" fill="' + A + '" opacity="0.55"/></pattern>';
      var s = frame(k.bw + 24, k.bw + 24, A, 5) + frame(k.bw + 40, k.bw + 40, A, 2);
      s += '<rect x="' + f + '" y="' + f + '" width="' + (W - 2 * f) + '" height="' + (H - 2 * f) + '" fill="url(#' + P + 'l)" stroke="' + A + '" stroke-width="4"/>';
      s += '<path d="M' + k.cx + ' ' + (k.cy - 250) + 'L' + (k.cx + 175) + ' ' + k.cy + 'L' + k.cx + ' ' + (k.cy + 250) + 'L' + (k.cx - 175) + ' ' + k.cy + 'Z" fill="' + B + '" stroke="' + A + '" stroke-width="8"/>';
      s += '<path d="M' + k.cx + ' ' + (k.cy - 218) + 'L' + (k.cx + 152) + ' ' + k.cy + 'L' + k.cx + ' ' + (k.cy + 218) + 'L' + (k.cx - 152) + ' ' + k.cy + 'Z" fill="none" stroke="' + A + '" stroke-width="3"/>';
      s += rays(k.cx, k.cy, 150, A, 24);
      s += k.mono ? monoDisk(k, 96)
        : '<circle cx="' + k.cx + '" cy="' + k.cy + '" r="46" fill="' + B + '" stroke="' + A + '" stroke-width="5"/><circle cx="' + k.cx + '" cy="' + k.cy + '" r="18" fill="' + A + '"/>';
      return { defs: defs, body: s };
    },

    /* radiating sunburst */
    starburst: function (k) {
      var A = k.A, B = k.B, P = k.P, f = k.bw + 56, n = 48, R = 1600, s2 = '';
      var defs = '<clipPath id="' + P + 'c"><rect x="' + f + '" y="' + f + '" width="' + (W - 2 * f) + '" height="' + (H - 2 * f) + '" rx="14"/></clipPath>';
      for (var i = 0; i < n; i += 2) {
        var a1 = i * 2 * Math.PI / n, a2 = (i + 1) * 2 * Math.PI / n;
        s2 += '<path d="M' + k.cx + ' ' + k.cy + 'L' + f1(k.cx + R * Math.cos(a1)) + ' ' + f1(k.cy + R * Math.sin(a1)) + 'L' + f1(k.cx + R * Math.cos(a2)) + ' ' + f1(k.cy + R * Math.sin(a2)) + 'Z"/>';
      }
      var s = frame(k.bw + 24, k.bw + 24, A, 5) + frame(k.bw + 40, k.bw + 40, A, 2);
      s += '<g clip-path="url(#' + P + 'c)"><g fill="' + A + '" opacity="0.2">' + s2 + '</g>';
      [150, 235, 330, 440].forEach(function (r, i) {
        s += '<circle cx="' + k.cx + '" cy="' + k.cy + '" r="' + r + '" fill="none" stroke="' + A + '" stroke-width="' + (i % 2 ? 2.5 : 4) + '" opacity="0.8"/>';
      });
      s += '</g><rect x="' + f + '" y="' + f + '" width="' + (W - 2 * f) + '" height="' + (H - 2 * f) + '" rx="14" fill="none" stroke="' + A + '" stroke-width="4"/>';
      s += '<circle cx="' + k.cx + '" cy="' + k.cy + '" r="120" fill="' + B + '" stroke="' + A + '" stroke-width="7"/>';
      s += k.mono ? monoDisk(k, 120) + '' : '<g transform="translate(' + k.cx + ' ' + k.cy + ') scale(1.1) translate(-50 -50)" fill="' + A + '">' + suitShape('star') + '</g>';
      return { defs: defs, body: s };
    },

    /* pinstriped cartouche with the four suits */
    crest: function (k) {
      var A = k.A, B = k.B, P = k.P, f = k.bw + 64, px = f + 20;
      var defs = '<pattern id="' + P + 'p" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="3" fill="' + A + '" opacity="0.25"/></pattern>';
      var s = frame(k.bw + 24, k.bw + 24, A, 5) + frame(k.bw + 40, k.bw + 40, A, 2);
      s += '<rect x="' + f + '" y="' + f + '" width="' + (W - 2 * f) + '" height="' + (H - 2 * f) + '" fill="url(#' + P + 'p)" stroke="' + A + '" stroke-width="4"/>';
      s += '<rect x="' + (k.cx - 230) + '" y="' + (k.cy - 330) + '" width="460" height="660" rx="230" fill="' + B + '" stroke="' + A + '" stroke-width="7"/>';
      s += '<rect x="' + (k.cx - 208) + '" y="' + (k.cy - 308) + '" width="416" height="616" rx="208" fill="none" stroke="' + A + '" stroke-width="3"/>';
      [['hearts', px + 20, f + 20, 0], ['spades', W - px - 20, f + 20, 0], ['spades', px + 20, H - f - 20, 180], ['hearts', W - px - 20, H - f - 20, 180]].forEach(function (c, i) {
        var sh = i === 0 || i === 3 ? 'hearts' : 'spades';
        s += '<g transform="translate(' + c[1] + ' ' + c[2] + ') rotate(' + c[3] + ') scale(0.8) translate(-50 0)" fill="' + A + '">' + suitShape(sh) + '</g>';
      });
      s += k.mono
        ? '<text x="' + k.cx + '" y="' + (k.cy + 6) + '" text-anchor="middle" dominant-baseline="central" font-size="' + (k.mono.length > 2 ? 190 : 290) + '" fill="' + A + '">' + esc(k.mono) + '</text>'
        : '<g transform="translate(' + k.cx + ' ' + k.cy + ') scale(3) translate(-50 -50)" fill="' + A + '">' + suitShape('star') + '</g>';
      return { defs: defs, body: s };
    }
  };

  function backSVG(cfg, id) {
    var c = cfg.card, b = c.back, bw = c.borderWidth;
    var rx = (W * cfg.layout.radius / 100).toFixed(1), ry = (H * cfg.layout.radius / 100).toFixed(1);
    var k = { A: b.accent, B: b.base, bw: bw, P: 'fc' + id, cx: W / 2, cy: H / 2, mono: b.monogram };
    var o = (BACKS[b.style] || BACKS.classic)(k);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>' + o.defs + '</defs>';
    if (bw > 0) s += '<rect width="' + W + '" height="' + H + '" rx="' + rx + '" ry="' + ry + '" fill="' + c.border + '"/>';
    s += '<rect x="' + bw + '" y="' + bw + '" width="' + (W - 2 * bw) + '" height="' + (H - 2 * bw) +
         '" rx="' + Math.max(0, rx - bw) + '" ry="' + Math.max(0, ry - bw) + '" fill="' + b.base + '"/>';
    return s + o.body + '</svg>';
  }

  function imgFace(src, trim, alt) {
    var d = document.createElement('div');
    var img = document.createElement('img');
    img.src = src; img.alt = alt || ''; img.loading = 'lazy'; img.decoding = 'async';
    d.appendChild(img);
    return { el: d.firstChild, trim: trim };
  }

  /* ------------------------------------------------------------------ *
   * Mounting
   * ------------------------------------------------------------------ */
  function ensureCss() {
    if (document.querySelector('link[href*="flipcards.css"], style[data-flipcards-css]')) return;
    if (!BASE) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = BASE + 'flipcards.css';
    document.head.appendChild(l);
  }

  function mount(host, input, opts) {
    opts = opts || {};
    ensureCss();
    var instId = ++uid;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasHover = window.matchMedia && matchMedia('(hover: hover)').matches;
    var observers = [], timers = [], cfg;

    function cleanup() {
      observers.forEach(function (o) { o.disconnect(); });
      timers.forEach(clearTimeout);
      observers = []; timers = [];
    }

    function render(next, animate) {
      cleanup();
      cfg = normalize(next);
      var T = cfg.theme, L = cfg.layout;
      loadFonts(T);

      host.className = 'fc-root' +
        (L.fullHeight ? ' fc-full' : '') + (L.lift ? ' fc-lift' : '') + (opts.compact ? ' fc-compact' : '') +
        (L.flip === 'vertical' ? ' fc-flip-v' : '') + (L.deal ? '' : ' fc-no-deal');
      var st = host.style;
      st.setProperty('--fc-bg', T.bg);
      st.setProperty('--fc-text', T.text);
      st.setProperty('--fc-accent', T.accent);
      st.setProperty('--fc-head', fontStack(T.headingFont));
      st.setProperty('--fc-body', fontStack(T.bodyFont));
      st.setProperty('--fc-card-font', fontStack(T.cardFont));
      st.setProperty('--fc-w', L.cardWidth + 'px');
      st.setProperty('--fc-gap', L.gap + 'px');
      st.setProperty('--fc-radius', L.radius + '%');
      st.setProperty('--fc-shadow', (L.shadow / 100).toFixed(2));
      st.setProperty('--fc-title-scale', (L.titleSize / 100).toFixed(2));
      host.textContent = '';

      var heading = null;
      if (cfg.heading.show && (cfg.heading.eyebrow || cfg.heading.title)) {
        heading = document.createElement('div');
        heading.className = 'fc-heading';
        if (cfg.heading.eyebrow) {
          var e = document.createElement('div');
          e.className = 'fc-eyebrow fc-reveal';
          e.textContent = cfg.heading.eyebrow;
          heading.appendChild(e);
        }
        if (cfg.heading.title) {
          var h = document.createElement('h2');
          h.className = 'fc-title fc-reveal';
          h.style.transitionDelay = '0.12s';
          h.textContent = cfg.heading.title;
          heading.appendChild(h);
        }
        host.appendChild(heading);
      }

      var deck = document.createElement('div');
      deck.className = 'fc-deck';
      var rots = [-12, 6, -6, 12];
      var cards = cfg.cards.map(function (card, i) {
        var el = document.createElement(card.link ? 'a' : 'div');
        el.className = 'fc-card';
        el.style.setProperty('--fc-rot', rots[i % 4] + 'deg');
        el.style.setProperty('--fc-delay', Math.min(i * 0.15, 0.9) + 's');
        el.style.setProperty('--fc-float-delay', (-1.5 * i) + 's');
        el.setAttribute('aria-label', card.title || card.rank);
        if (card.link) {
          el.href = card.link;
          if (L.newTab && !opts.preview) { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
        } else {
          el.tabIndex = 0;
          el.setAttribute('role', 'group');
        }

        var inner = document.createElement('div');
        inner.className = 'fc-inner';

        var back = document.createElement('div');
        back.className = 'fc-face fc-back';
        var bk = cfg.card.back;
        if (bk.image) {
          var bi = imgFace(bk.image, bk.trim, '');
          if (bk.trim) back.classList.add('fc-trim');
          back.appendChild(bi.el);
        } else {
          back.innerHTML = backSVG(cfg, instId + '-' + i);
        }

        var front = document.createElement('div');
        front.className = 'fc-face fc-front';
        if (card.image) {
          var fi = imgFace(card.image, card.trim, '');
          if (card.trim) front.classList.add('fc-trim');
          front.appendChild(fi.el);
        } else {
          front.innerHTML = frontSVG(card, cfg);
        }

        inner.appendChild(back);
        inner.appendChild(front);
        el.appendChild(inner);

        el.addEventListener('click', function (ev) {
          if (opts.preview) {
            ev.preventDefault();
            if (opts.onCardClick) opts.onCardClick(i);
            if (!hasHover) el.classList.toggle('fc-flipped');
            return;
          }
          if (hasHover) return;
          // touch: first tap flips, second tap follows the link
          if (!el.classList.contains('fc-flipped')) { ev.preventDefault(); el.classList.add('fc-flipped'); }
          else if (!card.link) { ev.preventDefault(); el.classList.remove('fc-flipped'); }
        });
        deck.appendChild(el);
        return el;
      });
      host.appendChild(deck);

      function showHeading() {
        if (!heading) return;
        [].forEach.call(heading.querySelectorAll('.fc-reveal'), function (n) { n.classList.add('fc-visible'); });
      }
      function startFloat() {
        if (!L.float) return;
        cards.forEach(function (c) { c.classList.add('fc-floating'); });
      }
      function reveal() {
        deck.classList.add('fc-in-view');
        if (L.deal && !reduce && animate) timers.push(setTimeout(startFloat, 850 + 450));
        else startFloat();
      }

      if (!animate || reduce || !('IntersectionObserver' in window)) {
        showHeading();
        reveal();
        return;
      }
      var deckObs = new IntersectionObserver(function (entries) {
        if (entries.some(function (x) { return x.isIntersecting; })) { reveal(); deckObs.disconnect(); }
      }, { threshold: 0.35 });
      deckObs.observe(deck);
      observers.push(deckObs);
      if (heading) {
        var hObs = new IntersectionObserver(function (entries) {
          if (entries.some(function (x) { return x.isIntersecting; })) { showHeading(); hObs.disconnect(); }
        }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
        hObs.observe(heading);
        observers.push(hObs);
      }
    }

    render(input, true);
    return {
      update: function (next, o) { render(next, !!(o && o.animate)); },
      config: function () { return cfg; },
      destroy: function () { cleanup(); host.textContent = ''; host.className = ''; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Auto-mount  <div data-flipcards> <script type="application/json">…
   * ------------------------------------------------------------------ */
  function autoMount() {
    [].forEach.call(document.querySelectorAll('[data-flipcards]'), function (el) {
      if (el.__flipcards) return;
      var cfg = {};
      var tag = el.querySelector('script[type="application/json"]');
      var raw = tag ? tag.textContent : el.getAttribute('data-flipcards');
      if (raw && raw.trim() && raw.trim().charAt(0) === '{') {
        try { cfg = JSON.parse(raw); } catch (err) { console.warn('FlipCards: invalid config JSON', err); }
      }
      el.__flipcards = mount(el, cfg);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else autoMount();

  global.FlipCards = {
    mount: mount,
    normalize: normalize,
    defaults: function () { return clone(normalize({})); },
    FONTS: FONTS,
    SUITS: SUITS,
    BACK_STYLES: BACK_STYLES,
    baseURL: BASE,
    art: {
      suit: suitShape,
      front: function (input, card) {
        var n = normalize(input), k = normalize({ cards: [card] }).cards[0];
        return frontSVG(k, n);
      },
      back: function (input, style) {
        var n = normalize(input); n.card.back.style = style; n.card.back.image = '';
        return backSVG(n, 't' + (++uid));
      }
    }
  };
})(window);
