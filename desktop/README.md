# Snappo desktop (Electron)

Desktop app for staff: **moderator, organization, akimat, admin**. It opens the same web panels as the browser (one code base, `web/`), in its own window:

- starts at `/moderator`; the web app sends each role to its own panel, or to the login page («Демо ретінде кіру» buttons included);
- citizen pages (landing, map, report, my issues) are closed: any navigation there goes back to the staff panel;
- links to other sites open in the system browser;
- the session cookie and window size/position are kept between launches; one instance only;
- Kazakh menu: home panel (Ctrl+Shift+H), reload (Ctrl+R), print / PDF (Ctrl+P), zoom, full screen, back/forward (Alt+←/→);
- if the server can't be reached, an offline screen with «Қайталау» is shown.

## Server address

The first value found wins:

1. `SNAPPO_URL` environment variable;
2. `config.json` in the app data folder: `{"url": "https://…"}` (Linux `~/.config/Snappo/`, Windows `%APPDATA%\Snappo\`, macOS `~/Library/Application Support/Snappo/`);
3. `snappo.url` in `package.json` (set it to the production URL before building installers).

## Run

```bash
cd desktop
npm install
SNAPPO_URL=http://localhost:8000 npm start
```

## Build installers

```bash
npm run dist:linux   # release/Snappo-1.0.0.AppImage
npm run dist:win     # release/Snappo Setup 1.0.0.exe (on Windows, or Linux with wine)
npm run dist:mac     # release/Snappo-1.0.0.dmg (macOS only)
```
