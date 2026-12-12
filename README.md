# Training Week

Installable web app (PWA) for Android + iPhone: weekly plan, plan editor with drag-and-drop, and a tracker
(training days, lifts, per-set reps, body weight, jumps). Plain HTML/CSS/JS ES modules, no build step.
Rebuilt from `REBUILD_SPEC.md`.

## Run it locally (works right now, no Firebase needed)

```
npx http-server -p 8770 -c-1
```
Open http://localhost:8770. `js/config.js` has `BACKEND = 'local'`: sign-in is faked with an email prompt and data
lives in this browser's localStorage. Sign in as the email in `OWNER_EMAILS` to get the full personal plan and
admin powers; any other email gets the starter template.

## Going live
Follow `DEPLOY-STEPS.md`. Roles (admin, owner, pull-up counter) are set by a document `admins/<user id>` in Firestore,
so no email address is stored in the app's public code. `js/config.js` already holds the Firebase web config.

## Import your history
Sign in, open **✓ Log -> Import**, choose `training-data.json`. (Tested: 15 days, 3 jumps, 9 weight sessions,
3 weigh-ins import correctly.)
