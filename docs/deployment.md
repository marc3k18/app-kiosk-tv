# Deployment

The dashboard is a folder of static files (`public/`). Any web server can serve it. The only sensitive file is the Home Assistant token, which must stay out of Git and should only be served to the TV.

## Files that are not in the repository

| File | Content | Where |
|---|---|---|
| `config.js` | Your configuration (copy of `config.example.js`) | `public/config.js`, or outside the web root and served at `/config.js` |
| `token.js` | `window.KIOSK_TOKEN = '...';` | Outside the web root, served at `/token.js` to the TV only |
| `.env` | `KIOSK_URL=http://...:8091/` for `scripts/check-live.sh` | Root of the deployed folder |

Keeping `config.js` outside the web root (and outside the Git checkout) means a deployment can never overwrite or publish it.

## Apache example

```apache
<VirtualHost 192.168.1.10:8091>
    DocumentRoot /var/www/app-kiosk-tv/public
    <Directory /var/www/app-kiosk-tv/public>
        Options -Indexes -FollowSymLinks
        AllowOverride None
        # Your local network only.
        Require ip 192.168.1.0/24
        DirectoryIndex index.html
        # The TV asks again for every file (304 when unchanged): a new version shows at the next reload.
        Header always set Cache-Control "no-cache"
    </Directory>

    # Configuration, kept outside of Git.
    Alias /config.js /etc/app-kiosk-tv/config.js
    <Location /config.js>
        Require ip 192.168.1.0/24
        Header always set Cache-Control "no-cache"
    </Location>

    # The Home Assistant token: only the TV may load it.
    Alias /token.js /etc/app-kiosk-tv/token.js
    <Location /token.js>
        Require ip 192.168.1.50
        Header always set Cache-Control "no-store"
    </Location>
</VirtualHost>
```

Make the two files readable by the web server only (for example `root:www-data`, mode `640`).

An IP address check is only as strong as your network: put the TV and the web server on a trusted network segment, and use a dedicated non-admin Home Assistant user for the token (see [home-assistant.md](home-assistant.md)).

## Cameras

The TV reads the video directly from go2rtc (`ws://<host>:1984/api/ws?src=<stream>`), not through Home Assistant. go2rtc's API has no authentication by default: restrict port 1984 (and 8555 for WebRTC) to the TV and your trusted hosts with a firewall.

## The TV computer

Any small computer that runs a recent Chromium works. Suggestions for a reliable kiosk:

- Start Chromium in kiosk mode on boot, on the dashboard address only, for example `chromium --kiosk --noerrdialogs --disable-session-crashed-bubble --disable-infobars http://192.168.1.10:8091/`.
- Clear the previous session and the cache at each start, so only the dashboard opens and a new version is always picked up.
- Use [Chromium policies](https://chromeenterprise.google/policies/) to block pop-ups, notifications, downloads and developer tools.
- Turn off the TV's overscan if it can; otherwise adjust `overscanMargin` in `config.js`.

## Updating

Pull the new version, then reload the page. The page also reloads itself within a minute when `version.js` changes on the server. After a deployment, `bash scripts/check-live.sh` checks that the files are served and the version is online.
