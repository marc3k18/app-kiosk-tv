# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## [1.4.0] - 2026-12-25

### Added
- The weather effects of the tablet project (its version 0.79): real rain and real light at home, puddles sized by the rain fallen, a cloud bank and a chip for what is coming, light or heavy rain and snow, showers in bursts, freezing rain, dew, hoar frost and mist, a weather vane, firs that bend in the gusts, shadows, thaw, a heavy sky when the barometer falls, and snowbanks that rise during a storm. See "Finer weather effects" in docs/home-assistant.md.

## [1.3.7] - 2026-12-25

### Fixed
- The age of a temperature comes from the recorded values: a restart of Home Assistant no longer makes an old reading look fresh.

## [1.3.6] - 2026-12-25

### Added
- A temperature that has not changed for 3 hours shows its age in a dashed tile, and its chart stops at the last reading.
- `eventNames`: names shown instead of the calendar's own, for holiday calendars that only exist in English.

### Changed
- Same camera picture, less work: the hidden video controls are off (they kept every animation of the decor on the main thread), and one 15 per second timer draws the cameras, instead of a page update for every frame of each one.

## [1.3.5] - 2026-12-21

### Changed
- Smooth cameras cost less: drawn together, at most 15 times a second.

## [1.3.4] - 2026-12-21

### Changed
- Camera pictures are scaled down with high quality smoothing: no more jagged lines.

## [1.3.3] - 2026-12-21

### Changed
- Every tile chart covers the last 12 hours. Power and network use Home Assistant's 5 minute averages instead of every reading.

## [1.3.2] - 2026-12-21

### Changed
- Glucose tile: same colours as the tablet. The tile is neutral in range, amber when low or high, red when very low or very high, and the line takes its colour from the value, over the target band.

## [1.3.1] - 2026-12-21

### Added
- The `climate` tile has a chart of the last 24 hours: temperature in red, humidity in blue.

### Changed
- The tiles fill their panel, and every chart starts at the same height and touches the bottom of its tile.

## [1.3.0] - 2026-12-21

### Added
- Nine tiles: the second row holds five narrower tiles.
- A `temperature` tile can show a fan (`fan`), like the `climate` tile.

## [1.2.0] - 2026-12-21

### Changed
- Compact agenda: no title, one line per event, the day on the left and the time on the right. Whole-day events have no time.
- The same event listed twice in a day (same time and colour) is shown once.

## [1.1.3] - 2026-12-21

### Changed
- Cameras are back to their full 16:9 picture, nothing is cropped. The agenda shows what fits below.

## [1.1.2] - 2026-12-21

### Changed
- The `label` of a camera is optional: without it, no name is written over the picture.

## [1.1.1] - 2026-12-21

### Changed
- Cameras are 5 px shorter, which leaves room for one more agenda line.

## [1.1.0] - 2026-12-21

### Changed
- The alerts and now playing panel moved to the left, under the weather.
- The agenda moved to the right, under the cameras. The cameras take the height they need, so any number of them can be listed, and the agenda shows what fits in the rest.
- The agenda skips days with nothing planned, today included: it starts at the next day that has events.

## [1.0.2] - 2026-12-12

### Changed
- One car is always drawn in the driveway. The car count sensor is no longer read (the `carCount` entity is gone from the config).

## [1.0.1] - 2026-12-10

### Fixed
- A camera stuck on a black picture now restarts by itself: a watchdog starts a fresh go2rtc player when the picture has not moved for 45 seconds.
- The weather and agenda panels are measured again once the web fonts are loaded.

### Changed
- Changes from Home Assistant that arrive together are drawn together (at most every 250 ms) instead of redrawing the page for each one.
- The weather and agenda panels are only measured when their content changes, which avoids forced layouts on every update.
- No more request for `/favicon.ico`.

## [1.0.0] - 2026-12-07

First public release.

### Changed
- Code, comments and documentation in English. On-screen text stays in French.
- All installation-specific settings moved to `public/config.js` (ignored by Git), with a documented `public/config.example.js`.
- Bottom tiles, chips, calendars, cameras, alert cards, lights and media player are now fully configurable; any entity left out is not shown.
- The access token is read from `token.js` (`window.KIOSK_TOKEN`).
- The page reloads itself when `version.js` changes (was `config.js`).
- Alert card kinds renamed to `critical`, `maintenance` and `notice`.
- Test addresses renamed to `#test=offline` and `#test=stale`.
- The house number on the gable comes from the configuration (`houseNumber`).

### Added
- README, MIT licence, third-party notices, contributing and security guides.
- Documentation for Home Assistant setup, deployment and development.
- `scripts/test.sh` (static checks) and `scripts/check-live.sh` (post-deployment check).

## [0.11.1] - 2026-12-06

Private development versions (0.1.0 to 0.11.1), before the project was published:

- Full-screen layout for 1920 x 1080 with overscan margin and burn-in protection.
- Weather panel with animated icons, hourly and daily forecasts, and text-first compacting.
- Agenda from several calendars, filled to the available height.
- Live go2rtc cameras with person detection frame.
- Alert cards and now-playing card.
- Bottom tiles with sparklines and smart plug indicators.
- Living scene shared with the wall tablet project: real lights, cars, moon, snow on the ground, seasons, Christmas lights on the fir trees.
- "Home Assistant is not answering" banner and automatic reload.

[1.0.1]: https://github.com/marc3k18/app-kiosk-tv/releases/tag/v1.0.1
[1.0.0]: https://github.com/marc3k18/app-kiosk-tv/releases/tag/v1.0.0
