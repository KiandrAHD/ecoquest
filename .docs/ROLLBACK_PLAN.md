# ECOQUEST — Rollback Plan

Scope: static Vite build (`dist/`) served over HTTPS. There is no backend and no server-side data. All player progress lives in the browser (`ecoquest.save.v1`).

## 1. Preconditions

- The previous known-good `dist/` artefact is archived and its commit SHA recorded.
- The rollback owner is named before the deploy window opens.
- The current save schema is recorded (currently **v6**). Never ship a rollback that lowers the schema below a version a player has already written.

## 2. Triggers

Roll back when any of the following is confirmed on production:

- Landing page or world map fails to load, or the console shows a fatal error.
- Save load fails, progress is lost, or rewards duplicate.
- A mission cannot be completed, or the ending/report never appears.
- LocalStorage write failures are widespread (`saveStatus: "unavailable"`).

## 3. Procedure

1. Stop further deploys; announce the incident.
2. Redeploy the archived previous `dist/` (or re-deploy the previous tag).
3. Invalidate the CDN/edge cache for `index.html` only; hashed assets can stay cached.
4. Run the post-deploy smoke test in `.docs/PRODUCTION_DEPLOYMENT.md` §6.
5. Confirm in a fresh incognito window that a new game saves and reloads.

## 4. Save data rules

- **Never** ask players to clear LocalStorage as a rollback step.
- A v6 save opened by a v6 build survives a rollback unchanged.
- Rolling back across a schema bump (e.g. v7 → v6) is **not** guaranteed. Prevent it by taking a schema snapshot and testing migrations before promotion.
- If a corrupt save is suspected, capture the raw payload first (with the player's consent), then reproduce in an isolated profile — do not delete real data.

## 5. Post-rollback

1. Record the incident, root cause, affected commits and findings in `.docs/KNOWN_ISSUES.md`.
2. Add a regression test for the failure before the fix is re-promoted.
3. Re-run lint, typecheck, the full test suite and the production build on the fix commit.
4. Require a green CI run on the fix commit before re-deploy.
