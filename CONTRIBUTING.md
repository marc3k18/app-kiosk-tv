# Contributing

Thanks for your interest! This is a small personal project, shared in case it is useful to others. Issues and pull requests are welcome.

## Before you start

- For anything bigger than a small fix, open an issue first to discuss it.
- Keep the project's principle: **show only what Home Assistant gives**. No value is guessed or computed on the device (time, date, season, sun position...). If something is missing, it belongs in a Home Assistant template sensor, documented in `docs/home-assistant.md`.
- It is a TV, not a tablet: everything must fit on one screen, nothing to touch, nothing that scrolls or rotates. Show only what is active or needs attention.
- `ha.js`, `scene.js` and `vivant.js` are shared with another project and keep their French identifiers. See `docs/development.md`.

## Making a change

1. Fork the repository and create a branch.
2. Copy `public/config.example.js` to `public/config.js` and point it at your Home Assistant.
3. Make your change. Keep the style of the surrounding code (`.editorconfig`).
4. Run `bash scripts/test.sh`.
5. If your change is visible, add a screenshot to the pull request. **Do not include personal data** (entity names, calendars, addresses, camera images) in screenshots, issues or commits.
6. Add a line under an `Unreleased` section of `CHANGELOG.md`.

## Commit messages

Short, in English, in the imperative mood: `Add humidity to the climate tile`.
