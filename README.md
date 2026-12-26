# قاعة — gym companion

Arabic (Darija, RTL) gym web app: weekly sessions, a muscle per session, every exercise with
steps and a movement drawing, pre/post workout food, a music player, and a session reminder.

Live: https://akramcrypto.github.io/gym/

## Layout

- `index.html`, `css/style.css`, `js/app.js` — the app (no build step).
- `js/data.js` — muscles, recipes, tracks (static, small).
- `data/catalog.json` — the exercise index: `[id, arabic, english, muscle, equipment, hasImage]`.
  Loaded after the first paint.
- `data/m/<muscle>.json` — steps and tip per exercise, loaded when a muscle page opens.
- `data/credits.json` — licence per drawing.
- `assets/img/ex2/<id>.webp` — full drawing (start and end pose), loaded only when a card is opened.
- `assets/img/ex2/t/<id>.webp` — thumbnail used in the list.
- `_content/*.py` — the Arabic text for every exercise, one file per muscle group (source of truth
  for the text that ends up in `data/`).

## Drawings

All exercise drawings come from the Everkinetic data set (Greg Priday), CC BY-SA 4.0,
https://github.com/everkinetic/data — one visual voice across the whole library. Each drawing was
converted to a transparent line drawing on a dark surface, and the start/end poses were placed
side by side. 18 exercises have no drawing in that set and say so on the card.

## Notes

- Google sign-in uses Firebase (project `akram-design-index`), redirect flow on mobile.
- Service worker: network-first for html/js/css/json, cache-first for images and audio.
