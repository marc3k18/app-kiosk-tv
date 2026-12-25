# app-kiosk-tv

A full-screen Home Assistant dashboard for a living-room TV. A small computer plugged into the TV over HDMI opens one web page in a kiosk browser, with no keyboard, no mouse and no touch: everything is visible at once, nothing scrolls and nothing rotates.

The page shows the weather, an agenda, live cameras, alerts, a few sensor tiles and, in the middle, an animated house whose windows light up with your real lights, under a sky that follows the real sun, moon, weather and seasons.

> On-screen text is in French (this is the author's own TV). The code, the configuration and the documentation are in English.

## Features

- **Clock and date** from Home Assistant (`sensor.time`, `sensor.date`), never from the device's clock.
- **Weather**: current conditions with feels-like temperature, the next 6 hours, the next 6 days, and a free text forecast. When the text is long, the forecasts get more compact so the text is always shown in full.
- **Weather alert banner** across the top, coloured by the alert level.
- **Agenda**: events from several Home Assistant calendars, as many days as fit. A "work" calendar can be hidden on days off, and events can be hidden by title.
- **Live cameras** from [go2rtc](https://github.com/AlexxIT/go2rtc) (MSE or WebRTC), with an orange frame while a person is detected.
- **Alerts**: one card per category, each fed by a Home Assistant sensor holding one line per problem. Nothing is shown when all is well.
- **Now playing**: the current track and album art of a media player, only while it plays and only if there is room under the alerts.
- **Tiles**: glucose (CGM) with trend and a 12 hour chart, temperature and humidity with a fan switch, live power draw, internet speed, fridge and freezer temperatures with their smart plug.
- **Living scene**: a snowy house drawn in SVG, its windows following your lights, a car in the driveway, Christmas lights, and a sky with clouds, rain, snow, fog, lightning, stars, the moon's real phase, seasonal ground details and more.
- **Made for a TV**: drawn for 1920 x 1080 and scaled to any screen, with a safety margin for overscan, a few pixels of movement every minute against burn-in, and an automatic reload when a new version is published or when Home Assistant has been unreachable for 5 minutes.
- **No build step, no dependencies**: plain HTML, CSS and JavaScript served as static files.

## Requirements

- Home Assistant with the WebSocket API reachable from the TV, and a long-lived access token (preferably of a dedicated non-admin user).
- Optional: go2rtc (standalone or bundled with Frigate) for the cameras.
- Any static web server (Apache, nginx, Caddy, `python3 -m http.server` for a quick test).
- A browser in kiosk mode on the TV computer (Chromium works well).

## Quick start

1. Clone the repository and copy the example configuration:

   ```sh
   git clone https://github.com/marc3k18/app-kiosk-tv.git
   cd app-kiosk-tv
   cp public/config.example.js public/config.js
   ```

2. Edit `public/config.js`: your Home Assistant address, your go2rtc address, and your entity ids. Every option is explained in the file. Leave out what you do not have.

3. Create `public/token.js` with a long-lived access token (Home Assistant, your profile, Security, Long-lived access tokens):

   ```js
   window.KIOSK_TOKEN = 'your-long-lived-access-token';
   ```

   `config.js` and `token.js` are ignored by Git. For a real installation, keep the token out of the web root and serve it only to the TV: see [docs/deployment.md](docs/deployment.md).

4. Serve the `public` folder and open it in a browser:

   ```sh
   python3 -m http.server 8091 --directory public
   ```

   Then open `http://localhost:8091/`.

## Documentation

- [Configuration and Home Assistant setup](docs/home-assistant.md): the entities the page expects, a dedicated user and token, and the template sensors for the scene.
- [Deployment](docs/deployment.md): web server, token handling, kiosk browser on the TV.
- [Development](docs/development.md): project layout, tests, test addresses, release process.

## Project layout

| Path | Role |
|---|---|
| `public/index.html` | The page and its panels |
| `public/dashboard.js` | Everything the page shows, wired to Home Assistant |
| `public/dashboard.css` | The 1920 x 1080 layout |
| `public/config.example.js` | Example configuration, to copy to `public/config.js` |
| `public/tablet-bridge.js` | Maps the configuration to the names used by the three shared files below |
| `public/ha.js` | Home Assistant WebSocket client |
| `public/scene.js` | The house, the sky and the fir trees, in SVG |
| `public/vivant.js` | The living scene: weather, seasons and effects |
| `public/version.js` | The published version, watched by the page for automatic reloads |
| `public/go2rtc/` | go2rtc's web video player (third-party, MIT) |
| `public/fonts/` | Fraunces and Outfit (SIL Open Font License) |
| `scripts/` | Tests and post-deployment check |
| `bin/` | Entry points for the author's deployment tool |

`ha.js`, `scene.js` and `vivant.js` are shared with the author's wall tablet dashboard and kept identical to it, so their identifiers are in French (their comments are in English). See [docs/development.md](docs/development.md).

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first, and report security problems as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Bundled third-party files keep their own licences, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
