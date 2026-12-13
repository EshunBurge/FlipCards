/* Shared starting points: looks (colors + fonts + card style) and templates (cards + wording). */
(function (global) {
  'use strict';

  var LOOKS = [
    { name: 'Midnight', chips: ['#060c1a', '#0b4268', '#7fc1ea'], patch: {
      theme: { bg: '#060c1a', text: '#cdcfd4', accent: '#7fc1ea', headingFont: 'System Serif', bodyFont: 'System Sans', cardFont: 'Alex Brush' },
      card: { face: '#0b4268', ink: '#c9ccd3', border: '#ffffff', borderWidth: 36, back: { style: 'classic', base: '#0b4268', accent: '#c9ccd3' } } } },
    { name: 'Sunset', chips: ['#1a0b14', '#7a1f3d', '#ff8a5b'], patch: {
      theme: { bg: '#1a0b14', text: '#f6e3d4', accent: '#ff8a5b', headingFont: 'Playfair Display', bodyFont: 'DM Sans', cardFont: 'Great Vibes' },
      card: { face: '#7a1f3d', ink: '#ffe3c4', border: '#ffe3c4', borderWidth: 28, back: { style: 'diamonds', base: '#7a1f3d', accent: '#ffe3c4' } } } },
    { name: 'Mint Paper', chips: ['#f3efe6', '#e6f2ec', '#1b5a4b'], patch: {
      theme: { bg: '#f3efe6', text: '#243b36', accent: '#2f8f78', headingFont: 'Cormorant Garamond', bodyFont: 'Inter', cardFont: 'Dancing Script' },
      card: { face: '#e6f2ec', ink: '#1b5a4b', border: '#1b5a4b', borderWidth: 26, back: { style: 'crest', base: '#1b5a4b', accent: '#bfe3d4' } } } },
    { name: 'Noir & Gold', chips: ['#0a0a0a', '#141414', '#d4af37'], patch: {
      theme: { bg: '#0a0a0a', text: '#e9e2cf', accent: '#d4af37', headingFont: 'Cinzel', bodyFont: 'Montserrat', cardFont: 'Great Vibes' },
      card: { face: '#141414', ink: '#d4af37', border: '#d4af37', borderWidth: 22, back: { style: 'classic', base: '#141414', accent: '#d4af37' } } } },
    { name: 'Neon Arcade', chips: ['#0b0720', '#120a3a', '#ff3df2'], patch: {
      theme: { bg: '#0b0720', text: '#e8e6ff', accent: '#ff3df2', headingFont: 'Space Grotesk', bodyFont: 'Space Grotesk', cardFont: 'Bebas Neue' },
      card: { face: '#120a3a', ink: '#38f9ff', border: '#ff3df2', borderWidth: 18, back: { style: 'starburst', base: '#120a3a', accent: '#38f9ff' } } } },
    { name: 'Bubblegum', chips: ['#fff1f6', '#ff7eb6', '#5b2a86'], patch: {
      theme: { bg: '#fff1f6', text: '#4a1d5c', accent: '#d6338a', headingFont: 'Abril Fatface', bodyFont: 'Poppins', cardFont: 'Pacifico' },
      card: { face: '#ff7eb6', ink: '#ffffff', border: '#5b2a86', borderWidth: 30, back: { style: 'diamonds', base: '#5b2a86', accent: '#ff9fcb' } } } }
  ];

  function card(rank, suit, title, link) { return { rank: rank, suit: suit, title: title, link: link }; }

  var TEMPLATES = [
    { id: 'portfolio', name: 'Portfolio', blurb: 'Show off your work, writing and story.', look: 'Midnight',
      heading: { eyebrow: 'Choose your suit', title: 'Explore my work' },
      cards: [card('A', 'hearts', 'About me', '/about/'), card('A', 'spades', 'Projects', '/projects/'), card('A', 'diamonds', 'Blog', '/blog/'), card('A', 'clubs', 'Contact', '/contact/')] },
    { id: 'business', name: 'Business', blurb: 'Services, pricing, team and contact.', look: 'Noir & Gold',
      heading: { eyebrow: 'What we do', title: 'Our services' },
      cards: [card('A', 'spades', 'Services', '/services/'), card('A', 'diamonds', 'Pricing', '/pricing/'), card('A', 'hearts', 'Our team', '/team/'), card('A', 'clubs', 'Get in touch', '/contact/')] },
    { id: 'creative', name: 'Creative studio', blurb: 'Photos, films, music and a shop.', look: 'Sunset',
      heading: { eyebrow: 'Pick a card', title: 'The studio' },
      cards: [card('A', 'hearts', 'Photos', '/photos/'), card('A', 'star', 'Films', '/films/'), card('A', 'diamonds', 'Music', '/music/'), card('A', 'clubs', 'Shop', '/shop/')] },
    { id: 'cafe', name: 'Café', blurb: 'Menu, ordering, hours and events.', look: 'Mint Paper',
      heading: { eyebrow: 'Today’s special', title: 'Come on in' },
      cards: [card('A', 'hearts', 'Menu', '/menu/'), card('A', 'clubs', 'Order online', '/order/'), card('A', 'diamonds', 'Visit us', '/visit/'), card('A', 'spades', 'Events', '/events/')] }
  ];

  function merge(a, b) {
    Object.keys(b).forEach(function (k) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { a[k] = a[k] || {}; merge(a[k], b[k]); }
      else a[k] = b[k];
    });
    return a;
  }
  function find(list, key, v) { return list.filter(function (x) { return x[key] === v; })[0]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  global.FCData = {
    LOOKS: LOOKS,
    TEMPLATES: TEMPLATES,
    look: function (name) { return find(LOOKS, 'name', name) || LOOKS[0]; },
    template: function (id) { return find(TEMPLATES, 'id', id); },
    merge: merge,
    clone: clone,
    /** A partial config for a template, optionally wearing a different look. */
    config: function (templateId, lookName) {
      var t = find(TEMPLATES, 'id', templateId) || TEMPLATES[0];
      var l = find(LOOKS, 'name', lookName || t.look) || LOOKS[0];
      return merge(merge({}, clone(l.patch)), { heading: clone(t.heading), cards: clone(t.cards) });
    }
  };
})(window);
