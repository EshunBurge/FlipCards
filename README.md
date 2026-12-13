# FlipCards

A customizable flip-card navigation deck for your website. Deal a hand of playing cards that flip on hover and link wherever you like — then change every color, font, label and symbol from a built-in editor and take the result to your own site.

**Original deck in the wild:** https://eshun.net/flip-cards/

## What's in the box

- **`index.html`** — the FlipCards website: hero deck, features, live template previews, card backs, how it works, embed code and FAQ.
- **`builder.html`** — the editor. A three-step welcome guide helps you pick a template, a look and a headline. Then you get a live preview (with desktop / tablet / phone sizes and undo / redo) and four tabs:

| Tab | What you can change |
| --- | --- |
| **Cards** | Headline, then each card's title, link, symbol (♥ ♠ ♦ ♣ ★), corner letter, title tilt, custom color or your own artwork. Add, duplicate, delete and reorder up to 12 cards. Click a card in the preview to jump to it. |
| **Look** | 6 ready-made looks, page / card / edge colors, 4 card-back designs (Classic, Diamonds, Starburst, Crest) with a monogram or your own back image, and 20+ fonts |
| **Layout** | Card size, spacing, corner radius, shadow, headline size, flip direction, deal-in / floating / hover-lift, open links in a new tab |
| **Publish** | Download a complete page, copy an embed snippet, save / open settings, copy a share link |

Your work saves automatically in the browser.

## Use it on your site

**1. Single file** — *Export → Download site (.html)*. Upload that one file anywhere (GitHub Pages, Netlify, any host).

**2. Embed in an existing page** — host `flipcards.js` and `flipcards.css`, then paste the snippet from *Export → Embed*:

```html
<link rel="stylesheet" href="flipcards.css">
<div data-flipcards>
  <script type="application/json">
    { "heading": { "title": "Explore My Deck" },
      "theme": { "accent": "#ff8a5b" },
      "cards": [
        { "rank": "A", "suit": "hearts", "title": "About", "link": "/about/" },
        { "rank": "A", "suit": "spades", "title": "Work",  "link": "/work/" }
      ] }
  </script>
</div>
<script src="flipcards.js"></script>
```

**3. From JavaScript**

```js
const deck = FlipCards.mount(document.getElementById('deck'), config);
deck.update(newConfig);   // re-render
deck.destroy();
```

Any field you leave out falls back to its default. See `flipcards.js` (`DEFAULTS`) for the full list.

## Files

- `flipcards.js` / `flipcards.css` — the deck (no dependencies). Cards are drawn as SVG, so every color is editable.
- `index.html`, `site.js`, `site.css` — the website. `builder.html`, `builder.js`, `builder.css` — the editor. `templates.js` — starter templates and looks.
- `cards-*.png` — the original artwork, used by **Publish → Load the original portfolio deck**.

## Notes

- Touch devices: first tap flips a card, second tap follows the link.
- Keyboard: tabbing to a card flips it. `prefers-reduced-motion` is respected.
- Configs from share links and imports are sanitized (colors, URLs, fonts and text are validated before use).
- Google Fonts are loaded only for the fonts you pick.
