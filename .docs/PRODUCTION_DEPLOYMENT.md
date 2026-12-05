# ECOQUEST — Production Deployment

> **Status: NOT EXECUTED.** No deployment has been performed in this project session, and no hosting target has been confirmed or authorized. This document describes the required procedure and gates so the owner can run it deliberately.

## 1. Authorization gate

Do not deploy until all of the following are true:

- [ ] Project owner explicitly authorizes the deployment.
- [ ] `.docs/RELEASE_CHECKLIST.md` shows GO (or a written waiver for each unmet item).
- [ ] Remote CI is green on the commit to be deployed.
- [ ] Rollback owner and the previous known-good artifact are identified.

## 2. Build artifact

```bash
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
```

`npm run build` emits a static site in `dist/` (Vite). Expected current sizes: `index` ≈ 465 kB, `GameCanvas` ≈ 1.45 MB (lazy-loaded on first mission entry), CSS ≈ 70 kB. Serve over HTTPS; the game uses only static assets and LocalStorage — no backend, no API keys, no server secrets.

## 3. Hosting requirements

| Requirement | Value |
|---|---|
| Static hosting | Any HTTPS static host (GitHub Pages, Netlify, Vercel, Nginx, object storage + CDN) |
| SPA fallback | All unknown routes must serve `index.html` (200, not 404) |
| MIME types | `.js` → `text/javascript`, `.css` → `text/css`, `.svg` → `image/svg+xml`, `.png` → `image/png` |
| Compression | Brotli or gzip enabled; expect roughly 4× reduction on the Phaser chunk |
| Cache | Hashed assets under `/assets/*` → `Cache-Control: public, max-age=31536000, immutable`; `index.html` → `no-cache` |
| HTTPS | Required (Fullscreen API, pointer events, and clipboard fallbacks behave better on secure origins) |
| LocalStorage | Must not be blocked. If the host uses a strict cookie/partition policy, progress may not persist — verify before announcing the link |

Nginx example:

```nginx
server {
  listen 443 ssl;
  server_name ecoquest.example.org;
  root /var/www/ecoquest/dist;
  index index.html;

  location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
  }

  location / {
    add_header Cache-Control "no-cache";
    try_files $uri $uri/ /index.html;
  }

  gzip on;
  gzip_types text/css application/javascript image/svg+xml;
}
```

## 4. Save-compatibility rules

- Save key: `ecoquest.save.v1`. **Never** change or namespace this key for a routine release — every player save depends on it.
- Current schema: **v6**. A release that changes the schema must bump `GAME_SAVE_VERSION` and extend `normalizeGameSave` with a migration plus a migration test.
- Deploying a new build must never clear LocalStorage. Corrupt or newer-version saves are already handled defensively (safe defaults, not loaded blindly).
- Do not ship a build that lowers the version number for existing saves.

## 5. Deploy procedure

1. Tag the commit: `git tag -a vX.Y.Z -m "EcoQuest vX.Y.Z"`.
2. Push the tag; confirm CI is green on that commit.
3. Archive the current production `dist/` as the rollback artifact.
4. Upload the new `dist/`.
5. Invalidate the CDN/edge cache for `index.html` only.
6. Run the smoke test below in a fresh incognito window.

## 6. Post-deploy smoke test

- [ ] Landing page loads over HTTPS, fonts load, no mixed-content warnings.
- [ ] Console shows no errors.
- [ ] New game: pre-test renders and can be submitted.
- [ ] World map shows six districts with correct lock states.
- [ ] Mission 01 loads the Phaser canvas and the player can move.
- [ ] Refresh mid-mission restores progress (no lost save, no duplicate reward).
- [ ] Locked mission cannot be entered.
- [ ] Mobile 390 px portrait: controls visible, reachable, and not clipped.
- [ ] Save survives a full browser restart.

## 7. Rollback

1. Restore the archived previous `dist/` (or redeploy the previous tag).
2. Invalidate `index.html` cache.
3. Confirm the smoke test on the restored build.
4. Record the incident, cause, and follow-up in `.docs/KNOWN_ISSUES.md`.

Player saves are forward-compatible within v6, so a rollback to a v6 build preserves progress. Rolling back across a schema bump is **not** guaranteed — avoid it by verifying migrations before promotion.

## 8. What this session did not do

- No hosting provider configured, no DNS change, no certificate issued.
- No production URL exists.
- No deploy command was executed.
