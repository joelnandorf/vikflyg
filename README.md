# vikflyg
Lär dig vika pappersflygplan

Vik ett pappersflygplan som flyger: tre modeller (Pilen, Glidaren, Nakamura-låset) på ett A4, ritade som i en origamibok och animerade steg för steg. Static site, no build step.

## Run

```bash
npm start   # serves the site on http://localhost:8000
```

ES modules need an HTTP server, so opening `index.html` straight from disk won't work. After the first load the service worker caches everything for offline use.

## Test

```bash
npm test
```

The tests cover the folding engine (`src/engine.js`): model definition in, per-step paper state out.

## Layout

- `src/engine.js` folding geometry and 3D solid (pure, tested)
- `src/models.js` the three models as data (Swedish text)
- `src/draw.js` SVG drawing, `src/player.js` step player, `src/main.js` page wiring
