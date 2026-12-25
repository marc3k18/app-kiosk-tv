# Development

No build step and no dependencies: edit the files in `public/` and reload the page. Node.js is only needed for the syntax checks.

## Tests

```sh
bash scripts/test.sh
```

Checks the syntax of every script, that `VERSION`, `public/version.js` and `CHANGELOG.md` agree, that no local configuration or token is tracked by Git, and that every element id used by `dashboard.js` exists in `index.html`.

## Test addresses

Add these to the page address to check a state without waiting for it:

| Address | Shows |
|---|---|
| `#test=offline` | Home Assistant unreachable (banner and dashed panels) |
| `#test=stale` | A glucose reading 47 minutes old and temperatures 5 hours old |
| `#decor=meteo:snowy,elev:-20,mois:12,noel:on` | The scene with forced values: weather condition, sun elevation, month, Christmas lights. Other keys: `jour`, `vent`, `neige`, `luneh`, `niveau`, `avis`, `sol`, `pleut`, `sombre`, `glace`, `tempete`, `force`, `rosee`, `vient`, `vienth`, `chute`, `rafale`, `dir`, and more in `vivant.js` (`lireEssai`) |

Several can be combined, for example `#test=offline&decor=noel:on`.

## Files shared with the tablet project

`ha.js`, `scene.js` and `vivant.js` come from the author's wall tablet dashboard and are kept identical to it, so a fix can be copied from one project to the other. That is why their identifiers are in French and why they read their settings from `window.TABLETTE`. `tablet-bridge.js` builds `window.TABLETTE` from `window.KIOSK_CONFIG`; nothing else in this project should use the French names. Their comments are in English.

Their public interfaces, as used by `dashboard.js`:

- `HA.demarrer({ entites, surEtat, surChangement })`: connect and subscribe; `HA.valeur(id)`, `HA.nombre(id)`, `HA.etat(id)`: state as text, number, or full state object; `HA.appeler(domain, service, entityIds, data, callback)`; `HA.demander(message, callback)`; `HA.abonner(message, callback)`.
- `Scene.construire(svg, lights)`, `Scene.ciel(moment, condition)`, `Scene.lumiere(index, on, brightness, unavailable)`, `Scene.pourcentGroupe(index, percent)`, `Scene.noel(on)`, `Scene.autos(count)`, `Scene.tombe(element, kind)`.
- `Vivant.maj()`: redraw the living scene; `Vivant.moment()`: `nuit`, `crepuscule` or `jour` (night, dusk, day) from the sun's elevation; `Vivant.dehors()`: current outdoor values; `Vivant.oublier()`: force a full redraw.

## Releases

1. Update `VERSION` and `public/version.js` to the same [semantic version](https://semver.org/).
2. Add a section to `CHANGELOG.md`.
3. Run `bash scripts/test.sh`.
4. Commit, tag `vX.Y.Z`, push.

## Style

- 2 spaces, LF line endings, UTF-8 (see `.editorconfig`).
- Plain ES5-style JavaScript in classic scripts (no build), modules only for the bundled go2rtc player.
- English for code, comments and documentation; on-screen text stays in French.
