# Security policy

## Reporting a vulnerability

Please do **not** open a public issue for security problems. Use GitHub's [private vulnerability reporting](https://github.com/marc3k18/app-kiosk-tv/security/advisories/new) instead. You should get an answer within a week.

## Supported versions

Only the latest release receives fixes.

## Design notes

- The page needs a Home Assistant access token. It is never stored in the repository: it lives in `token.js`, which the web server should serve only to the TV (see `docs/deployment.md`). Use a dedicated **non-admin** Home Assistant user, limited to the local network.
- The page only talks to your Home Assistant and your go2rtc server. It loads nothing from the Internet: fonts and the video player are bundled, and album art is only shown when Home Assistant serves it itself.
- Everything Home Assistant sends is escaped before it is put in the page.
- Serve the dashboard on your local network only. It is not meant to be exposed to the Internet.
