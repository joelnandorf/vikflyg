# vikflyg
Lär dig vika pappersflygplan

Vik ett pappersflygplan som flyger: tre modeller (Pilen, Glidaren, Nakamura-låset) på ett A4, ritade som i en origamibok och animerade steg för steg. Static site, no build step.

## Run

```bash
npm start   # serves the site on http://localhost:8000
```

ES modules need an HTTP server, so opening `index.html` straight from disk won't work. After the first load the service worker caches everything for offline use.

## Flight simulator (prototype)

`flyg.html` throws a folded model (Pilen, Glidaren, Nakamura-låset, each with its own flight data in `src/flightModels.js`) from one of seven landmarks in CesiumJS, in three modes: longest distance, longest airtime, or landing in a target circle (`src/score.js`, `target` per place in `src/places.js`). Best scores per place, model and mode are kept in localStorage. On touch devices an on-screen stick (`src/controls.js`: drag right/left to bank, up/down to pitch) and a Kasta button appear; on a narrow screen the settings start folded. W/S pitch, A/D bank, space throws again.

- Without a key: OpenStreetMap imagery on a flat globe.
- With a free Cesium ion token (paste it in the page or use `?token=...`): world terrain and OSM 3D buildings.
- The plane is drawn from the folded model itself: `src/airframe.js` turns the opened solid from `engine.js` into polygons (metres, nose at +x), and `src/flyg.js` renders them as a Cesium primitive shaded under a fixed light.
- `src/flight.js` is the physics (point-mass glider in metres, tested), `src/places.js` the launch spots, `src/flyg.js` the Cesium wiring. The plane is drawn 25x larger than life so it can be seen.

## Redigera med Pages CMS

`.pages.yml` gör att [Pages CMS](https://pagescms.org) kan redigera utkastplatserna (`content/places.json`: koordinater, kasthöjd, vind och mål) utan att röra koden. Öppna repot i Pages CMS och välj *Utkastplatser*. `npm test` kontrollerar att varje mål går att nå.

## Test

```bash
npm test
```

The tests cover the folding engine (`src/engine.js`: model definition in, per-step paper state out) and the flight physics (`src/flight.js`).

## Layout

- `src/engine.js` folding geometry and 3D solid (pure, tested)
- `src/models.js` the three models as data (Swedish text)
- `src/draw.js` SVG drawing, `src/player.js` step player, `src/main.js` page wiring
