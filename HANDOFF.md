# HANDOFF — what's done, what's left

Written for the next Claude session (or you). Read `REBUILD_SPEC.md` for the full product spec.

## State
The whole app is built and runs with the **local** backend. It was tested in headless Chrome (desktop
1440 wide and a 390 px phone emulation with touch): sign-in, Week/day views, Log (body weight, weights,
per-set reps, PB toasts, calendar/streak, jumps, export/import), Lifts, Jumps, editor (drag pool -> title,
reorder, move between titles and Morning/Evening, move whole titles, add title/sub-title/custom exercise,
edit forms, autosave), admin-only controls, second user gets the starter template.
Importing the real `training-data.json` works as is.

## NOT done yet (needs the owner's Google account)
1. (Done) Firebase project `training-week-c5760` exists and its web config is in `js/config.js`, `BACKEND = 'firebase'`.
   Admin/owner/pull-up-counter roles come from the Firestore document `admins/<user id>` (created by hand in the
   Firebase console, see DEPLOY-STEPS.md), so no email is stored in code. `firestore.rules` checks that same document.
2. (Done in the console) Google auth + Firestore are enabled. `js/store/firebase.js` has never run against real Firebase yet.
3. `firebase deploy --only firestore:rules,hosting`.
4. Test on real iPhone (Safari AND home-screen icon) and Android. If iPhone sign-in fails, see spec section 6
   (authDomain + OAuth redirect URI).
5. Verify the security rules with the simulator / a second account (spec section 12).
6. Import `training-data.json` through ✓ Log -> Import.

## Requirements on the home computer
Chrome, Node.js 20+ LTS (`node -v`), Firebase CLI (`npm i -g firebase-tools`, or `npx firebase-tools`),
the owner's personal Google account, an iPhone/Android phone. Python is not needed.

## Deviations from the spec (decide if they matter)
- **No SortableJS**: it couldn't be downloaded in the build sandbox, so `js/dnd.js` is a small pointer-event
  drag-and-drop (mouse + touch, edge auto-scroll, drop indicator). `vendor/` is empty. It was tested with
  emulated mouse and touch; real-device touch dragging still needs a check. Swapping in SortableJS is possible
  (editor.js only needs `onDrop({group, fromList, toList, oldIndex, newIndex})`).
- Day "subtitle": the spec only gave headings like "Legs - Strength + Power (+ Shoulder Rehab Day 1)". I used
  the text before the parenthesis as the title and the parenthesis content as the subtitle.
- Saving the Weights form keeps logged exercises that aren't in that weekday's plan (e.g. "Face pulls",
  "Machine chest press" from the imported data) instead of dropping them.
- A first-ever value of an exercise/jump is not announced as a "PB" (needs an earlier value to beat).
- On charts with many points, value labels are thinned out so they don't overlap.
- In portrait/phone mode the library list is height-limited and scrolls inside its box.
- No service worker (optional in the spec).
- Icons are a 🏋️ emoji on a dark background (PNG, 192 and 512).

## Files
`index.html`, `css/app.css`, `js/{app,config,plan,seed,render,tracker,editor,dnd}.js`,
`js/store/{index,local,firebase}.js`, `firestore.rules`, `firebase.json`, `manifest.json`, `icons/`.
