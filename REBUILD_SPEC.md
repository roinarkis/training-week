# Training Week — rebuild spec

**For Claude on the owner's home computer.** A first version of this app was built and tested on a
locked-down work laptop, but its files couldn't be moved off that laptop. This document replaces
them: rebuild the app from it, connect it to Firebase, publish it, and test it on real phones.

Everything needed is in this file:
- what the product does, and the decisions the owner already made
- every screen and behavior
- the visual design
- the data model, the storage interface and the security rules
- the bugs and pitfalls found while building the first version
- the full exercise library, the starter template and the owner's own plan, as data

Rebuild it faithfully; don't redesign. When something here is unclear, ask the owner instead of guessing.

---

## 1. Requirements for this computer

The owner doesn't know what's installed. Check each item with the command shown, and install what's
missing first. The computer may be macOS or Windows.

| Need | Why | Check | Install if missing |
|---|---|---|---|
| **Chrome** (or any current browser) | run and test the app | - | google.com/chrome |
| **Node.js 20 LTS or newer** (`npm`, `npx`) | **required**: Firebase CLI; `npx http-server` for local preview | `node -v`, `npm -v` | nodejs.org → LTS installer, then open a **new** terminal |
| **Firebase CLI** | deploy hosting + Firestore rules | `firebase --version` | `npm install -g firebase-tools` (if npm's global folder needs admin rights, use `npx firebase-tools …` instead of `sudo`) |
| **Python 3** | not needed | - | - |
| **Git** | optional, for version history | `git --version` | git-scm.com |
| The owner's personal **Google account** | Firebase project owner + admin login | - | - |
| An **iPhone** and/or **Android** phone | real-device testing | - | - |

Firebase's free **Spark** plan covers Auth, Firestore and Hosting at this scale, with no billing
account. Don't upgrade the plan without asking the owner.

---

## 2. Product

A web app for **Android and iPhone** that's installable to the home screen, so it opens full-screen
like an app. It's also usable in any desktop browser.

**Why a web app:** native store apps would need Apple and Google developer accounts, app review, and
an iOS build-and-signing setup. If store apps are ever needed, the same web app can be wrapped later
with Capacitor.

### Users and roles
- **Sign in with Google** is the only way in. Each user has their **own plan** and their **own log**.
- **Admins** are a fixed list of emails in config, which must match the security rules. An admin can:
  - pick **any user** and edit that user's plan
  - **add, edit and delete exercises in the shared exercise library ("the pool")**. Users then drag
    those exercises into their own plans.
- **Normal users** can edit **their own plan**: drag from the pool, reorder, add titles, sub-titles
  and one-off custom exercises. They can't change the pool or anyone else's plan.
- **No one, admins included, can read another user's log.** The owner decided this.

### First sign-in
- A **new user** gets a copy of the **starter template** (section 10.2). It contains only the leg,
  plyometrics, jump and stretching work, with no shoulder rehab, no upper body and no "Practice with
  Noy". Tuesday and Thursday are Rest.
- The **owner** (emails in `OWNER_EMAILS`, normally the same as the admins) gets a copy of their
  **full personal plan** instead (section 10.3).
- The owner then imports their existing history (`training-data.json`, which they send separately)
  through ✓ Log → **Import**.

### Plan structure
- A **week** has **7 days**, Sunday first.
- Each day has a **Morning** session and an **Evening** session.
- A session holds **titles**, also called sections (e.g. "Warm-up", "Strengthening").
- A title holds an ordered list of **sub-titles** (e.g. "Hip Flexors", a muscle group) and **exercises**.
- An exercise in a plan has these fields:
  - name, sets, reps/time, load, rest, note
  - **weighted:** whether it shows a kg box in the Log
  - **logSets:** how many per-set reps boxes it shows in the Log (0 means none). Pull-ups use 4.
- Plan exercises are **copies** of pool exercises. Editing or deleting a pool exercise never changes
  existing plans.

---

## 3. Tech stack (decided)

- **Plain HTML + CSS + JavaScript ES modules, no build step and no framework.** ES modules don't load
  from `file://`, so serve locally with `npx http-server -p 8770 -c-1`.
- **Firebase:**
  - Authentication with the Google provider
  - **Cloud Firestore** for data
  - **Firebase Hosting**: use it rather than another host. It avoids Safari's sign-in problems when
    the auth domain and the site domain differ.
- **Firebase SDK:** the modular v10 SDK, imported from `https://www.gstatic.com/firebasejs/10.12.2/…`.
  Using npm with a bundler is fine too, but not needed.
- **Drag-and-drop:** **SortableJS 1.15.x** (MIT). Save a copy in the project (`vendor/Sortable.min.js`)
  and use `forceFallback: true`, so mouse and touch behave the same. Without it, the browser's
  built-in drag-and-drop doesn't respond to touch.
- **Storage layer with two backends behind one interface** (section 6):
  - `local` saves to localStorage and fakes sign-in with an email prompt, for development and tests.
  - `firebase` is the real one.

  Switch between them with one constant in `js/config.js`.
- **PWA:**
  - `manifest.json`: name "Training Week", `display: standalone`, background and theme colour
    `#0a0d18`, 192 and 512 px icons with a 🏋️ on a dark background
  - iOS meta tags: `apple-mobile-web-app-capable` and `apple-touch-icon`
  - A service worker is optional. If you add one, new deploys must not be served stale.

Suggested files: `index.html`, `css/app.css`, `js/app.js`, `js/config.js`, `js/store/{index,local,firebase}.js`,
`js/plan.js`, `js/render.js`, `js/editor.js`, `js/tracker.js`, `js/seed.js`, `vendor/Sortable.min.js`,
`firestore.rules`, `firebase.json`, `manifest.json`, `icons/`.

---

## 4. Data model

```
plan    = {version: 1, days: [Day × 7]}                    // days[0] = Sunday
Day     = {title, subtitle, tip, accent, morning: [Section], evening: [Section]}
Section = {title, color, entries: [Entry]}
Entry   = {type: 'subtitle', text, color}
        | {type: 'exercise', exerciseId, name, sets, reps, load, rest, note, weighted, logSets}
library = [{id, name, sets, reps, load, rest, note, weighted, logSets, category}]   // the pool
log     = {
  done:    {"2026-11-03": true, ...},                                   // ✓ training days
  jumps:   [{id: <ms timestamp>, date: "YYYY-MM-DD", standing: cm|null, approach: cm|null, max: cm|null}],
  weights: {"YYYY-MM-DD": {"<exercise name>": kg, ...}},
  reps:    {"YYYY-MM-DD": {"<exercise name>": [r1, r2, null, r4]}},      // per-set reps, null = not done
  body:    {"YYYY-MM-DD": kg}
}
```

- All fields are strings except `weighted` (boolean), `logSets` (integer) and the numbers in the log.
- "-" or an empty string means "nothing to show". Load "BW" means bodyweight and isn't shown on the day view.
- **The log is keyed by exercise name.** Renaming an exercise in a plan starts a new history line for it.
- **The owner's `training-data.json` uses exactly the `log` shape**, plus an `updated_at` field to
  ignore. The Import button must accept it as is.

**Firestore layout:** each document stores **one JSON string** in a field `data`, plus `updatedAt`.
That sidesteps Firestore's ban on directly nested arrays and its rules about special characters in
map keys. Exercise names contain "/" and "(".

```
users/{uid}       {email, name, lastSignIn}        (plain fields)
plans/{uid}       {data: JSON(plan)}
logs/{uid}        {data: JSON(log)}
config/library    {data: JSON(library)}
```

The first time an admin signs in and `config/library` is missing, save the seed library (section
10.1). Non-admins fall back to the seed in memory.

---

## 5. Security rules (firestore.rules)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isAdmin() {
      return signedIn()
        && request.auth.token.email_verified == true
        && request.auth.token.email in ['OWNER_EMAIL_HERE'];   // keep in sync with ADMIN_EMAILS
    }
    function isSelf(uid) { return signedIn() && request.auth.uid == uid; }

    match /users/{uid}      { allow read: if isSelf(uid) || isAdmin(); allow write: if isSelf(uid); }
    match /plans/{uid}      { allow read, write: if isSelf(uid) || isAdmin(); }
    match /logs/{uid}       { allow read, write: if isSelf(uid); }
    match /config/library   { allow read: if signedIn(); allow write: if isAdmin(); }
  }
}
```

Emails must be lower-case in both `js/config.js` and the rules.

---

## 6. Storage interface (both backends)

All functions are async except `onAuthChange`. Nothing else in the app knows which backend is in use.

```
name                          // 'local' | 'firebase'
onAuthChange(cb)              // cb(user | null); user = {uid, email (lower-case), name, photo}
signIn()  /  signOut()
saveProfile(user)             // upsert users/{uid}
listProfiles()                // admin: all users, sorted by email
getPlan(uid) / savePlan(uid, plan)
getLog(uid)  / saveLog(uid, log)
getLibrary() / saveLibrary(library)
```

- **Firebase sign-in:** call `signInWithPopup(GoogleAuthProvider)`. Fall back to
  `signInWithRedirect` only on `auth/popup-blocked` or `auth/operation-not-supported-in-this-environment`.
- If sign-in fails on iPhone, set `authDomain` to the Hosting domain and add
  `https://<domain>/__/auth/handler` as an authorized redirect URI on the OAuth client in Google Cloud
  console → APIs & Services → Credentials.
- **Local backend:**
  - `signIn` prompts "Local test mode - Google sign-in is faked. Sign in as (email):"
  - uid = `'local-' + email with non-alphanumerics → '-'`
  - keys `wpa.session`, `wpa.profiles`, `wpa.plan.<uid>`, `wpa.log.<uid>`, `wpa.library`

**Saving:** plan edits and log changes autosave about 500-600 ms after the last change. They show a
status: "Saving…", then "✅ Saved to your account HH:MM", or "⚠️ Not saved - <error>".

---

## 7. Screens

### 7.1 Global layout
- `<meta name="viewport" content="width=1080">`: the whole UI is designed at **1080 px wide**, and
  phones scale it down. Font: `-apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif`.
  Page background `#05070d`.
- **Tab bar:** sticky at the top, one row, equal-width columns. Tabs: **Week, Sun, Mon, Tue, Wed, Thu,
  Fri, Sat, ✓ Log, Lifts, Jumps, ✏️ Plan, 👤**.
  - Each tab's text is its colour: the day tabs use the day's accent; Week `#38bdf8`, Log `#34d399`,
    Lifts `#fb923c`, Jumps `#f472b6`, Plan `#fde68a`, 👤 `#cbd5e1`.
  - The active tab is filled with its colour and has dark text `#0b0f1a`.
  - The tab bar background is `rgba(5,7,13,0.94)` with blur.
- **URL hash = current tab** (e.g. `#sunday`). On load, open that tab, or Week if none.
  Anything with `data-go="<tab>"`, like the Week view's day cells, switches tabs when clicked.
- **Fit-to-screen:** every panel is a "card".
  - The `wide` class goes on `<body>` when `innerWidth > innerHeight × 1.1`. In wide mode, cards are
    1900 px instead of 1080 px.
  - Day cards and the week card are zoomed (CSS `zoom`) to fit the screen's width **and** height:
    `min(widthScale, heightScale, 1.6) × 0.99`.
  - Scrollable cards (Log, Lifts, Jumps, Account) are zoomed to fit the width only.
  - The plan editor is **never zoomed** (it uses its own layout) and is full width.
  - Recompute on resize and on every tab change.
- **Card look:**
  - padding 56/52 px (30 px top inside panels)
  - background: two soft radial glows (top-right uses the card's accent at 22% alpha), over
    `linear-gradient(160deg, #0f1424, #0a0d18)`
  - **eyebrow:** 22 px, letter-spacing 6 px, uppercase, accent colour, bold
  - **h1:** 52 px (64 px in exported images), weight 800, white
  - **subtitle:** 26 px `#9ca3af`
  - under the subtitle, a 6 px × 120 px accent **bar**
  - footer: small uppercase letter-spaced grey text

### 7.2 Sign-in screen
- A centred card on a dark radial background with:
  - 🏋️ (90 px)
  - "Training Week" (64 px)
  - "Your plan · your lifts · your jumps"
  - a white **"Sign in with Google"** button: the multicolour Google "G" SVG, 28 px bold dark text,
    radius 18 px
- An error line in red under the button.
- In local mode, a yellow line: "🧪 Local test mode - Google sign-in is faked with an email prompt".
- While data loads, show a "⏳ Loading your plan…" card.

### 7.3 Week tab (overview)
- Card titled `"<name>'s Training Week"`, with subtitle "Sunday → Saturday · tap a day to open it".
- A calendar grid: a narrow label column (62 px) plus 7 day columns, gap 8 px.
  - **Header cell per day:** the 3-letter day name (24 px, accent colour), and the day title under it
    (15 px). 5 px accent top border.
  - **Morning row** (label ☀️ "MORNING", vertical text, colour `#fde68a`) and **Evening row** (🌙,
    colour `#c4b5fd`).
  - Each cell lists **chips**: one per unique section title in that session. Use the part of the
    title before " - ", so "Easy Plyometrics - 1 set before the jumps" becomes "Easy Plyometrics".
    Chip background is the section colour, text dark.
  - An empty session shows "Free morning 😴" or "Free evening 😴" in grey.
  - Clicking any header or cell opens that day.

### 7.4 Day tabs (Sun…Sat), read-only
- **Card:**
  - eyebrow = day name
  - h1 = day title
  - subtitle
  - accent bar
  - **sessions area**
  - **Coach tip** box: left border in the accent colour, with "Coach tip · " in the accent colour.
    Only shown if there's a tip.
- **Sessions area:**
  - Morning and Evening side by side when the day has both.
  - A session box has a 2 px border: Morning `#fde68a`, Evening `#c4b5fd`. Radius 24 px.
  - The session heading is "☀️ Morning" or "🌙 Evening": uppercase, letter-spaced, in the session
    colour.
  - A day with only an evening gets a single full-width evening box. A day with only a morning gets
    a single morning box.
- **Wide-screen column rule:** this was a fix for long days becoming tiny. The longer session gets
  more CSS columns:
  - size = Σ(1 + entries) over its sections
  - the longer one gets **3 columns** if size ≥ 24 and ≥ 3× the shorter one's size, otherwise **2**
  - the shorter one gets 1
  - the grid uses `Nfr Mfr` with those numbers
  - a single-session day uses 2 columns
  - blocks use `break-inside: avoid`
- **Section block:** radius 16 px, faint background.
  - Head: a 11 px colour dot plus the title, 21 px, weight 800, in the section colour.
  - **Sub-title row:** 15 px, weight 800, letter-spacing 2 px, uppercase, in its own colour, on a
    slightly lighter band.
  - **Exercise row:**
    - top line: the name (19 px, weight 700, white) on the left, and the dose (18 px, weight 800) on
      the right. The dose is "sets × reps", or just reps when there are no sets.
    - below it, a detail line (15 px `#94a3b8`) joining with " · ": the load (unless "-" or "BW"),
      "rest <rest>" (unless "-"), and the note.
    - An exercise whose name starts with "↳ " is a between-sets drill. It renders like any other row.

### 7.5 ✓ Log tab
Card titled "My Tracker". Top: three stat tiles, 🔥 **day streak**, ✅ **this month** and 🏆 **total
days**, all counted from `done`. The streak counts consecutive ✓ days ending today, or yesterday if
today isn't ✓ yet. Then these cards, which sit two per row in wide mode; the first two cards span the
full width:

1. **⚖️ Body weight**
   - Form: date (defaults to today), kg input (step 0.1, placeholder = last weight), **Save weight**.
     One value per date: saving the same date replaces it.
   - Stat tiles:
     - "Today", or "Latest · <date>"
     - **7 days**, **30 days** and **since start** change. Each compares with the latest weigh-in on
       or before that many days ago, and shows "-" if there isn't one.
     - Changes show ▼ in green `#34d399` when going down and ▲ in orange `#fb923c` when going up.
   - A line chart of the last 30 weigh-ins.
   - History: last 14 entries, two columns in wide mode, each with ✕ delete (after confirm).
2. **🏋️ Weights**
   - Date picker (defaults to today) and the weekday name in that weekday's accent colour.
   - One row per exercise of **that weekday's plan** with `weighted: true`, unique by name, in plan
     order:
     - name, plus a detail line: "dose · plan <load> · last <kg> kg" and, for per-set exercises,
       " · last 8 / 7 / 6 / - = 21 reps"
     - a **kg** input whose placeholder is the last weight logged before this date
     - if `logSets > 0`, a second line with that many boxes, "Set 1…N", in "reps" (integers). Each
       box's placeholder is last time's reps.
   - **Save weights:**
     - stores the filled kg values in `weights[date]`, and the reps arrays in `reps[date]` (only if
       at least one set is filled)
     - an empty form deletes that date
     - toast "New PB! 🏆 <names>" if a kg beats every earlier value of that exercise, or a reps total
       beats every earlier total ("<name> reps"); otherwise "Weights saved! 🏋️"
   - A day with no weighted exercises shows "No weighted exercises on this day 🧘".
   - History: the last 14 logged dates (weights or reps), as "date · weekday", and a list like "Bench
     press 70 kg · Supinated pull-ups (chin-ups) 8 / 7 / 6 / - = 21 reps". Tap a row to open that
     date in the form; ✕ deletes the whole date (weights and reps).
3. **Month calendar**
   - ‹ month › navigation and S M T W T F S headers in each weekday's accent colour.
   - Day cells: square, radius 18 px.
     - **today** has an accent border
     - **future** days are dimmed and disabled
     - **✓ days** are filled with the weekday accent gradient and show a big ✓
   - Tapping a cell toggles ✓ with a pop animation. Marking a day also opens the Weights form for that
     date and scrolls to it, if that weekday has weighted exercises. The toast is a random cheer:
     "Nice work! 💪", "Another one done! 🔥", "Beast mode! 🦾", "Keep stacking days! 🧱",
     "Proud of you! ⭐". Unmarking shows "Removed ✓ from <date>".
   - Hint under the calendar: "Tap a day to mark it ✓ · tap again to remove it".
4. **📏 Jump results**
   - Form: date, **Standing jump**, **Two-leg approach**, **Full effort - best**, all in cm (step 0.5),
     and **Save results**. Needs a date and at least one value.
   - The toast is "New personal best! 🏆 <metrics>" when a value beats every earlier one.
   - Three metric tiles: Standing `#38bdf8`, Approach `#a78bfa`, Full effort `#f472b6`. Each shows
     **best (cm PB)**, "Latest X cm · ▲/▼ diff vs the previous", and a sparkline.
   - History rows, newest first: date and the 3 values, with ✕ delete.

- Bottom: a 💾 **Export** button, which downloads the log JSON as
  `training-backup-YYYY-MM-DD.json`, and an **Import** button. Import accepts the same JSON, needs
  `done` to be an object and `jumps` an array, asks for confirmation, then replaces the log.
- Then a save-status line.
- Toasts: a pill at the bottom centre, gradient `#34d399 → #38bdf8`, dark text, about 1.8 s.

### 7.6 Lifts tab
Card titled "My Lifts", subtitle "Every weight you logged · per exercise and per session".
- **By exercise**, two columns in wide mode:
  - **One card per exercise with kg history.** Order: plan order first, then any others.
    - border-top in the accent of the weekday of the latest entry
    - name, and "N sessions"
    - three stats: **Best**, **Latest**, and **Since start**, which is latest minus first (▲ green /
      ▼ red)
    - a line chart with value labels
    - rows of "date · Day" → "X kg", with 🏆 on the best
  - **One card per per-set exercise**, titled "<name> · reps": Best total, Latest total, Since start,
    a chart of the totals, and rows like "9 / 8 / 7 / 6 = 30 reps 🏆".
- **All sessions:** newest first. Each shows "date · weekday" in the weekday accent, a two-column list
  of exercise → "70 kg" or "8 / 7 / 6 / - = 21 reps" (or both), and ✕ to delete that whole session
  after a confirm.
- Empty: "No weights logged yet - log them in the ✓ Log tab 🏋️".

### 7.7 Jumps tab
Card titled "My Jumps".
- One card per metric that has data: **Best**, **Best on** (date), **Latest**, and a line chart.
- **All results** table: Date | Standing | Approach | Full effort, newest first, with 🏆 on each
  metric's best value.
- Empty: "No jumps logged yet - log them in the ✓ Log tab 🚀".

**Line chart** (used by Body weight, Lifts and Jumps): an SVG 600 × 180 drawn with
`preserveAspectRatio="none"`. A polyline (4 px, round joins) through the points, a 7 px dot per
point, and the value printed above each dot. A single point sits centred.

### 7.8 ✏️ Plan tab (editor)
- Header: eyebrow "Plan editor", h1 "Build the week", subtitle "Drag exercises from the library into
  a section · ⠿ to move · ✎ to edit".
- **Top row:**
  - (admin only) "👑 Admin · editing" followed by a dropdown of all users by email, with "(me)" on
    the admin's own. Switching users first saves the current plan, then loads the chosen user's plan.
  - Day buttons **Sun…Sat** in day accents, with the active one filled. It opens on **today's**
    weekday.
  - Save status on the right.
- **Day fields:** Day title, Subtitle, Coach tip (the wide one), and Color (colour picker). All
  autosave.
- **Three panels:**
  - **📚 Exercise library:** sticky, on the right in wide mode, and **on top** on narrow or phone
    screens so drags go downward. It's a list of the pool with a search box (matches name or
    category).
  - **☀️ Morning** and **🌙 Evening.**
- **Library items:** ⠿ handle, name, and "category · sets × reps".
  - Dragging one into a title **inserts a copy** at the drop position and toasts "Added <name> ✅".
    Library items are cloned, never moved, and the library itself can't be sorted.
  - **Admins** also get ✎ (opens an inline form for all fields + Category) and ✕ (delete after a
    confirm: "Plans that use it keep their copy.").
  - **Admins** get "+ New exercise" at the top: it creates "New exercise", 3 × 10, BW, 60s, category
    Custom, with its form open. Pool changes autosave.
- **Session panel:**
  - Heading with a "**+ Title**" button. It adds a section "New title" with the next colour from
    `#38bdf8 #facc15 #fb923c #4ade80 #f472b6 #a78bfa #22d3ee #f87171 #2dd4bf #c4b5fd`.
  - Sections can be dragged by their ⠿, to reorder or move them between Morning and Evening.
  - An empty session shows 'No titles yet - tap "+ Title"'.
- **Section card:**
  - Left border in the section colour.
  - Head: ⠿, the title as an inline text input, a colour picker, and ✕ (delete after a confirm that
    shows the item count).
  - Entry list: drop target; when empty it shows a dashed "Drag exercises here".
  - Footer buttons: **+ Sub-title**, which adds "Muscle group" in the section's colour, and
    **+ Custom exercise**, which adds "New exercise" 3 × 10 with its form open.
- **Sub-title entry:** ⠿, inline text (uppercase look), colour picker, ✕.
- **Exercise entry:**
  - ⠿, the name, and a summary "sets × reps · load · rest X", plus " · 🏋️ kg" if weighted and
    " · reps per set" if logSets.
  - ✎ toggles an inline form: Name (wide), Sets, Reps / time, Load, Rest, Note (wide), a **Log weight
    (kg)** checkbox, and **Log reps for sets** (a number from 0 to 10).
  - ✕ removes it, with no confirm.
- Entries can be dragged within a section and **between sections and sessions**.
- Every change autosaves the plan being edited. If it's the signed-in user's own plan, the Week and
  day tabs and the Log's weighted list refresh straight away.

### 7.9 👤 Account tab
- The user's name and email.
- For an admin, a yellow badge: "👑 Admin - can edit every user's plan and the exercise library".
- In local mode, a blue badge: "🧪 Local test mode - data is saved in this browser only".
- A full-width **Sign out** button.

---

## 8. Colours used throughout

Day accents (Sun→Sat) in the owner's plan: `#fb923c #a78bfa #f87171 #facc15 #60a5fa #2dd4bf #f472b6`.

Section colours:

| Section | Colour |
|---|---|
| Warm-up | `#38bdf8` |
| Easy Plyometrics | `#4ade80` |
| Jump Testing | `#f472b6` |
| Explosive Power | `#facc15` |
| Strengthening / Strength / Quads | `#fb923c` |
| Hamstrings & Glutes | `#22d3ee` |
| Adductors | `#4ade80` |
| Hip Stability | `#facc15` |
| Hip Flexors | `#f472b6` |
| Calves | `#f87171` |
| Shoulder Rehab | `#a78bfa` |
| Upper Body | `#f87171` |
| Stretching | `#2dd4bf` |
| Morning Routine | `#fde68a` |
| Abs | `#c4b5fd` |
| Practice with Noy | `#f472b6` |

The exact colours also appear in the seed data in section 10.

Text colours: white `#f9fafb`, body `#e5e7eb`, muted `#94a3b8`/`#9ca3af`, faint `#6b7280`. Danger
buttons use `rgba(248,113,113,0.12)` with `#f87171` text.

---

## 9. Pitfalls found while building v1 (avoid them)

1. **`hidden` attribute vs CSS `display`:** a class with `display:flex` overrides the `hidden`
   attribute, so the sign-in screen stayed on top of the app. Add `[hidden]{display:none!important}`.
2. **Redraw during a focus change:** redrawing the editor (`innerHTML`) inside a `change` handler
   throws "The node to be removed is no longer a child of this node", because `change` fires as focus
   leaves the input. Defer the redraw with `setTimeout(render, 0)`. Text inputs should update the
   model on `input` **without** redrawing, so focus and caret survive.
3. **SortableJS:** keep the model as the source of truth.
   - On `onEnd`, splice the model using `from`/`to`/`oldIndex`/`newIndex`, then redraw the whole
     editor. For library drops, read the dropped element's library index and insert a fresh copy.
   - Destroy old Sortable instances before each redraw.
   - Use `handle: '.drag'`, `forceFallback: true`, `fallbackOnBody: true`, and `touch-action: none`
     on the handles.
4. **Firestore:** store JSON strings (section 4). Also lower-case emails everywhere, since the admin
   check compares them.
5. **iOS sign-in:** see section 6. Test sign-in in Safari **and** from the home-screen icon.
6. **CSS `zoom` with dragging:** don't zoom the editor, or pointer positions go wrong.

---

## 10. Seed data

### 10.1 Exercise library (the pool, 48 exercises)

The pool is shared by every user, so it must not contain the owner's personal items: "Practice with Noy" lives only in the owner's plan.

`id` = name lower-cased with non-alphanumerics collapsed to "-" (e.g. "Bench press" → `bench-press`).
"Log kg" = `weighted: true`. "Log reps for sets" = `logSets`.

| Name | Sets | Reps / time | Load | Rest | Note | Log kg | Log reps for sets | Category |
|---|---|---|---|---|---|---|---|---|
| 10 min abs workout | 1 | 10 min | BW | - |  |  |  | Abs |
| 50cm step-to-jump technique | 3 | 3 / leg | 50cm box | 45s | Step off, push into the jump from low |  |  | Easy Plyometrics |
| Back-to-rig red band protraction | 3 | 6 | Red band | - |  |  |  | Shoulder Rehab |
| Band side walk side to side | 3 | 45 sec | Strong band | 30s | Band above knee, can move to ankle |  |  | Strengthening |
| Bench press | 4 | 6-8 | Heavy | 2 min | Warm up the shoulders with a few light sets first | yes |  | Upper Body |
| Biceps curls | 3 | 10-12 | Dumbbells | 60s | No swinging | yes |  | Upper Body |
| Box 12" scap pull up | 3 | 6 | BW | - |  |  |  | Shoulder Rehab |
| Copenhagen hold | 2 | 20 sec / side | Bench | 1 min | Top leg on the bench, body in a straight line, hips up |  |  | Strengthening |
| Cossack squat on rowing machine | 3 | 8 / side | Light band | 1 min | Start from the center, controlled |  |  | Strengthening |
| Deep squat hip opener | 3 | 60 sec | BW | 30s | Elbows push knees out, shift side to side |  |  | Morning Routine |
| Depth jump from 50cm box | 3 | 6 | 50cm box | 45s | Absorb the landing low, then jump |  |  | Easy Plyometrics |
| Full kneeling purple band scap depression | 3 | 6 | Purple band | - |  |  |  | Shoulder Rehab |
| Half squat explosive | 3 | 5-6 | 40-45-50 kg | 2 min | Controlled down, explode up to toes | yes |  | Explosive Power |
| Hamstring curls | 2 | 10-15 | Wall ball | 1 min | Feet on a high ball |  |  | Strengthening |
| Hamstrings |  |  | - | - |  |  |  | Stretching |
| Hanging abs on the bar | 3 | 1 min | Pull-up bar | 60s | Hang from the bar and raise the knees / legs |  |  | Upper Body |
| Hip flexors |  |  | - | - |  |  |  | Stretching |
| Hurdle jumps over KB | 3 | 6 | KBs as hurdles | 45s | Jump over the kettlebells in a row, short ground contact |  |  | Easy Plyometrics |
| KB swing | 3 | 8 | 16-18-20 kg | 1 min | Explosive hip - NOT lower back or knees! | yes |  | Explosive Power |
| Knee to hip on a box | 2 | 8 / leg | Box | - | Bring the knee up to hip height onto the box, slow and controlled |  |  | Morning Routine |
| Lacrosse ball trap release | 3 | 1 min | Lacrosse ball | - |  |  |  | Shoulder Rehab |
| Lat pulldown | 3 | 8-10 | Moderate-heavy | 90s | Pull elbows to the hips | yes |  | Upper Body |
| Leg reach | 2 | 15 | Step | - |  |  |  | Warm-up |
| Light deadlift | 2 | 10 | 10-20 kg | - | Warm the posterior chain | yes |  | Warm-up |
| Lying band knee-to-chest | 3 | 8 / leg + 10 sec hold | Band on foot | 30s | Lying on the floor, pull the knee to the chest, hold the last rep |  |  | Strengthening |
| Max approach jumps - full effort |  |  | - | - |  |  |  | Jump Testing |
| Pec deck / machine fly | 3 | 10-12 | Moderate | 60s | Squeeze at the middle | yes |  | Upper Body |
| Pissing dog (fire hydrant) | 2 | 12 / side | BW | 30s | On all fours, lift the bent knee out to the side, keep the hips level |  |  | Strengthening |
| Pogo jump | 3 | 20-30 | BW | 30s | First 3 exercises as a super-set |  |  | Easy Plyometrics |
| Quads |  |  | - | - |  |  |  | Stretching |
| Rear delt fly (reverse pec deck) | 3 | 12-15 | Light-moderate | 60s | Face the pad, open arms wide, squeeze shoulder blades | yes |  | Upper Body |
| Seated calf raise | 2 | 8-10 | Heavy | 1 min | Slow controlled lowering | yes |  | Strengthening |
| Seated row | 3 | 8-10 | Moderate-heavy | 90s | Chest up, squeeze shoulder blades | yes |  | Upper Body |
| Seated straight-leg over dumbbells | 3 | 8 / leg + 10 sec hold | 2 dumbbells | 30s | Legs open, leg straight, lift it back and forth over the dumbbells |  |  | Strengthening |
| Side walk back & forth | 3 | 10 m each way | Strong band | 30s | Wide diagonal steps |  |  | Strengthening |
| Side-standing red band ABD eccentric | 3 | 6 | Red band | - | Slow lowering |  |  | Shoulder Rehab |
| Side-standing red band ABD hold | 3 | 2 x 15 sec | Red band | - |  |  |  | Shoulder Rehab |
| Side-standing red band protraction hold | 3 | 2 x 15 sec | Red band | - |  |  |  | Shoulder Rehab |
| Single leg deadlift hold | 2 | 30 sec / side | BW | - | Activate the glute |  |  | Warm-up |
| Stair jumps | 3 | 6 | Stairs | 30s | Jump up the stairs, land soft and quiet |  |  | Easy Plyometrics |
| Standing close black band lateral + iso taps | 3 | 5 + 5 | Black band | - |  |  |  | Shoulder Rehab |
| Standing close black band lateral open | 3 | 8 | Black band | - |  |  |  | Shoulder Rehab |
| Standing KB trap stretch | 3 | 1 min | 24 kg KB | - |  |  |  | Shoulder Rehab |
| Supinated pull-ups (chin-ups) | 4 | 6-8 | BW | 90s | Bicep grip, full hang to chin over bar - log reps per set | yes | 4 | Upper Body |
| Wall sit | 3 | 60 sec | BW | 40s |  | yes |  | Strengthening |
| World's greatest stretch | 2 | 8 / side | BW | - |  |  |  | Warm-up |
| ↳ Deep squat between bench sets | 4 | 1 min | BW | - | Hold the deep squat in the rest between each bench set |  |  | Upper Body |
| ↳ Hip opener between pull-up sets | 4 | 60 sec | BW | - | Deep squat hip opener in the rest between each pull-up set |  |  | Upper Body |

### 10.2 Starter template (every new user)

#### Sunday — Legs - Strength + Power
Accent `#fb923c`. Coach tip: Give the explosive block full intent - rest the full 2 min.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
  - **Abs** (`#c4b5fd`)
    - 10 min abs workout — 1 × 10 min · BW
- **Evening:**
  - **Warm-up** (`#38bdf8`)
    - Leg reach — 2 × 15 · Step
    - Light deadlift — 2 × 10 · 10-20 kg · Warm the posterior chain [log kg]
    - World's greatest stretch — 2 × 8 / side · BW
    - Single leg deadlift hold — 2 × 30 sec / side · BW · Activate the glute
  - **Explosive Power** (`#facc15`)
    - Half squat explosive — 3 × 5-6 · 40-45-50 kg · rest 2 min · Controlled down, explode up to toes [log kg]
    - KB swing — 3 × 8 · 16-18-20 kg · rest 1 min · Explosive hip - NOT lower back or knees! [log kg]
  - **Strengthening** (`#fb923c`)
    - _sub-title:_ **Hamstrings & Glutes** (`#22d3ee`)
    - Single leg deadlift hold — 3 × 45 sec / side · BW · rest 1 min · Hold & activate the glute
    - Hamstring curls — 2 × 10-15 · Wall ball · rest 1 min · Feet on a high ball
    - _sub-title:_ **Adductors** (`#4ade80`)
    - Cossack squat on rowing machine — 3 × 8 / side · Light band · rest 1 min · Start from the center, controlled
    - Copenhagen hold — 2 × 20 sec / side · Bench · rest 1 min · Top leg on the bench, body in a straight line, hips up
    - _sub-title:_ **Hip Stability** (`#facc15`)
    - Side walk back & forth — 3 × 10 m each way · Strong band · rest 30s · Wide diagonal steps
    - Band side walk side to side — 3 × 45 sec · Strong band · rest 30s · Band above knee, can move to ankle
    - Pissing dog (fire hydrant) — 2 × 12 / side · BW · rest 30s · On all fours, lift the bent knee out to the side, keep the hips level
    - _sub-title:_ **Hip Flexors** (`#f472b6`)
    - Lying band knee-to-chest — 3 × 8 / leg + 10 sec hold · Band on foot · rest 30s · Lying on the floor, pull the knee to the chest, hold the last rep
    - Seated straight-leg over dumbbells — 3 × 8 / leg + 10 sec hold · 2 dumbbells · rest 30s · Legs open, leg straight, lift it back and forth over the dumbbells
    - _sub-title:_ **Calves** (`#f87171`)
    - Seated calf raise — 2 × 8-10 · Heavy · rest 1 min · Slow controlled lowering [log kg]
    - _sub-title:_ **Quads** (`#fb923c`)
    - Wall sit — 3 × 60 sec · BW · rest 40s [log kg]

#### Monday — Easy Plyometrics
Accent `#a78bfa`. Coach tip: Keep the plyo light and quick - quality over quantity.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
  - **Warm-up** (`#38bdf8`)
    - Band side walk side to side — 1 × 45 sec · Strong band · rest 30s
    - World's greatest stretch — 1 × 8 / side · BW
    - Leg reach — 1 × 15 · Step
    - Single leg deadlift hold — 1 × 30 sec / side · BW · Activate the glute
  - **Easy Plyometrics** (`#4ade80`)
    - Pogo jump — 3 × 20-30 · BW · rest 30s · First 3 exercises as a super-set
    - Stair jumps — 3 × 6 · Stairs · rest 30s · Jump up the stairs, land soft and quiet
    - Depth jump from 50cm box — 3 × 6 · 50cm box · rest 45s · Absorb the landing low, then jump
    - 50cm step-to-jump technique — 3 × 3 / leg · 50cm box · rest 45s · Step off, push into the jump from low
    - Hurdle jumps over KB — 3 × 6 · KBs as hurdles · rest 45s · Jump over the kettlebells in a row, short ground contact
  - **Abs** (`#c4b5fd`)
    - 10 min abs workout — 1 × 10 min · BW
- **Evening:** nothing planned

#### Tuesday — Rest
Accent `#f87171`. Coach tip: Recover - an easy walk is great.

- **Morning:** nothing planned
- **Evening:** nothing planned

#### Wednesday — Legs - Strength + Power
Accent `#facc15`. Coach tip: Give the explosive block full intent - rest the full 2 min.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
    - 10 min abs workout — 1 × 10 min · BW
  - **Warm-up** (`#38bdf8`)
    - Leg reach — 2 × 15 · Step
    - Light deadlift — 2 × 10 · 10-20 kg · Warm the posterior chain [log kg]
    - World's greatest stretch — 2 × 8 / side · BW
    - Single leg deadlift hold — 2 × 30 sec / side · BW · Activate the glute
  - **Explosive Power** (`#facc15`)
    - Half squat explosive — 3 × 5-6 · 40-45-50 kg · rest 2 min · Controlled down, explode up to toes [log kg]
    - KB swing — 3 × 8 · 16-18-20 kg · rest 1 min · Explosive hip - NOT lower back or knees! [log kg]
  - **Strengthening** (`#fb923c`)
    - _sub-title:_ **Hamstrings & Glutes** (`#22d3ee`)
    - Single leg deadlift hold — 3 × 45 sec / side · BW · rest 1 min · Hold & activate the glute
    - Hamstring curls — 2 × 10-15 · Wall ball · rest 1 min · Feet on a high ball
    - _sub-title:_ **Adductors** (`#4ade80`)
    - Cossack squat on rowing machine — 3 × 8 / side · Light band · rest 1 min · Start from the center, controlled
    - Copenhagen hold — 2 × 20 sec / side · Bench · rest 1 min · Top leg on the bench, body in a straight line, hips up
    - _sub-title:_ **Hip Stability** (`#facc15`)
    - Side walk back & forth — 3 × 10 m each way · Strong band · rest 30s · Wide diagonal steps
    - Band side walk side to side — 3 × 45 sec · Strong band · rest 30s · Band above knee, can move to ankle
    - Pissing dog (fire hydrant) — 2 × 12 / side · BW · rest 30s · On all fours, lift the bent knee out to the side, keep the hips level
    - _sub-title:_ **Hip Flexors** (`#f472b6`)
    - Lying band knee-to-chest — 3 × 8 / leg + 10 sec hold · Band on foot · rest 30s · Lying on the floor, pull the knee to the chest, hold the last rep
    - Seated straight-leg over dumbbells — 3 × 8 / leg + 10 sec hold · 2 dumbbells · rest 30s · Legs open, leg straight, lift it back and forth over the dumbbells
    - _sub-title:_ **Calves** (`#f87171`)
    - Seated calf raise — 2 × 8-10 · Heavy · rest 1 min · Slow controlled lowering [log kg]
    - _sub-title:_ **Quads** (`#fb923c`)
    - Wall sit — 3 × 60 sec · BW · rest 40s [log kg]
- **Evening:** nothing planned

#### Thursday — Rest
Accent `#60a5fa`. Coach tip: Recover - an easy walk is great.

- **Morning:** nothing planned
- **Evening:** nothing planned

#### Friday — Rest + Stretching
Accent `#2dd4bf`. Coach tip: Easy stretching only - let the body recover.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
    - 10 min abs workout — 1 × 10 min · BW
- **Evening:**
  - **Stretching** (`#2dd4bf`)
    - Hamstrings — 
    - Quads — 
    - Hip flexors — 

#### Saturday — Jump Testing (+ Easy Plyometrics)
Accent `#f472b6`. Coach tip: 1 set of each plyo as the primer, then the full effort jumps, then the other 2 plyo sets.

- **Morning:** nothing planned
- **Evening:**
  - **Warm-up** (`#38bdf8`)
    - Band side walk side to side — 1 × 45 sec · Strong band · rest 30s
    - World's greatest stretch — 1 × 8 / side · BW
    - Leg reach — 1 × 15 · Step
    - Single leg deadlift hold — 1 × 30 sec / side · BW · Activate the glute
  - **Easy Plyometrics - 1 set before the jumps** (`#4ade80`)
    - Pogo jump — 1 × 20-30 · BW · rest 30s · First 3 exercises as a super-set
    - Stair jumps — 1 × 6 · Stairs · rest 30s · Jump up the stairs, land soft and quiet
    - Depth jump from 50cm box — 1 × 6 · 50cm box · rest 45s · Absorb the landing low, then jump
    - 50cm step-to-jump technique — 1 × 3 / leg · 50cm box · rest 45s · Step off, push into the jump from low
    - Hurdle jumps over KB — 1 × 6 · KBs as hurdles · rest 45s · Jump over the kettlebells in a row, short ground contact
  - **Jump Testing** (`#f472b6`)
    - Max approach jumps - full effort — 
  - **Easy Plyometrics - last 2 sets after the jumps** (`#4ade80`)
    - Pogo jump — 2 × 20-30 · BW · rest 30s · First 3 exercises as a super-set
    - Stair jumps — 2 × 6 · Stairs · rest 30s · Jump up the stairs, land soft and quiet
    - Depth jump from 50cm box — 2 × 6 · 50cm box · rest 45s · Absorb the landing low, then jump
    - 50cm step-to-jump technique — 2 × 3 / leg · 50cm box · rest 45s · Step off, push into the jump from low
    - Hurdle jumps over KB — 2 × 6 · KBs as hurdles · rest 45s · Jump over the kettlebells in a row, short ground contact

### 10.3 Owner's full plan (OWNER_EMAILS)

#### Sunday — Legs - Strength + Power (+ Shoulder Rehab Day 1)
Accent `#fb923c`. Coach tip: Shoulder rehab: 3 rounds as a circuit. Evening: give the explosive block full intent - rest the full 2 min.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
  - **Shoulder Rehab** (`#a78bfa`)
    - Back-to-rig red band protraction — 3 × 6 · Red band
    - Standing KB trap stretch — 3 × 1 min · 24 kg KB
    - Side-standing red band ABD hold — 3 × 2 x 15 sec · Red band
    - Side-standing red band protraction hold — 3 × 2 x 15 sec · Red band
    - Side-standing red band ABD eccentric — 3 × 6 · Red band · Slow lowering
    - Lacrosse ball trap release — 3 × 1 min · Lacrosse ball
  - **Abs** (`#c4b5fd`)
    - 10 min abs workout — 1 × 10 min · BW
- **Evening:**
  - **Warm-up** (`#38bdf8`)
    - Leg reach — 2 × 15 · Step
    - Light deadlift — 2 × 10 · 10-20 kg · Warm the posterior chain [log kg]
    - World's greatest stretch — 2 × 8 / side · BW
    - Single leg deadlift hold — 2 × 30 sec / side · BW · Activate the glute
  - **Explosive Power** (`#facc15`)
    - Half squat explosive — 3 × 5-6 · 40-45-50 kg · rest 2 min · Controlled down, explode up to toes [log kg]
    - KB swing — 3 × 8 · 16-18-20 kg · rest 1 min · Explosive hip - NOT lower back or knees! [log kg]
  - **Strengthening** (`#fb923c`)
    - _sub-title:_ **Hamstrings & Glutes** (`#22d3ee`)
    - Single leg deadlift hold — 3 × 45 sec / side · BW · rest 1 min · Hold & activate the glute
    - Hamstring curls — 2 × 10-15 · Wall ball · rest 1 min · Feet on a high ball
    - _sub-title:_ **Adductors** (`#4ade80`)
    - Cossack squat on rowing machine — 3 × 8 / side · Light band · rest 1 min · Start from the center, controlled
    - Copenhagen hold — 2 × 20 sec / side · Bench · rest 1 min · Top leg on the bench, body in a straight line, hips up
    - _sub-title:_ **Hip Stability** (`#facc15`)
    - Side walk back & forth — 3 × 10 m each way · Strong band · rest 30s · Wide diagonal steps
    - Band side walk side to side — 3 × 45 sec · Strong band · rest 30s · Band above knee, can move to ankle
    - Pissing dog (fire hydrant) — 2 × 12 / side · BW · rest 30s · On all fours, lift the bent knee out to the side, keep the hips level
    - _sub-title:_ **Hip Flexors** (`#f472b6`)
    - Lying band knee-to-chest — 3 × 8 / leg + 10 sec hold · Band on foot · rest 30s · Lying on the floor, pull the knee to the chest, hold the last rep
    - Seated straight-leg over dumbbells — 3 × 8 / leg + 10 sec hold · 2 dumbbells · rest 30s · Legs open, leg straight, lift it back and forth over the dumbbells
    - _sub-title:_ **Calves** (`#f87171`)
    - Seated calf raise — 2 × 8-10 · Heavy · rest 1 min · Slow controlled lowering [log kg]
    - _sub-title:_ **Quads** (`#fb923c`)
    - Wall sit — 3 × 60 sec · BW · rest 40s [log kg]

#### Monday — Easy Plyo + Practice with Noy (Evening practice with Noy)
Accent `#a78bfa`. Coach tip: Morning: keep the plyo light. Evening: practice with Noy.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
  - **Warm-up** (`#38bdf8`)
    - Band side walk side to side — 1 × 45 sec · Strong band · rest 30s
    - World's greatest stretch — 1 × 8 / side · BW
    - Leg reach — 1 × 15 · Step
    - Single leg deadlift hold — 1 × 30 sec / side · BW · Activate the glute
  - **Easy Plyometrics** (`#4ade80`)
    - Pogo jump — 3 × 20-30 · BW · rest 30s · First 3 exercises as a super-set
    - Stair jumps — 3 × 6 · Stairs · rest 30s · Jump up the stairs, land soft and quiet
    - Depth jump from 50cm box — 3 × 6 · 50cm box · rest 45s · Absorb the landing low, then jump
    - 50cm step-to-jump technique — 3 × 3 / leg · 50cm box · rest 45s · Step off, push into the jump from low
    - Hurdle jumps over KB — 3 × 6 · KBs as hurdles · rest 45s · Jump over the kettlebells in a row, short ground contact
  - **Abs** (`#c4b5fd`)
    - 10 min abs workout — 1 × 10 min · BW
- **Evening:**
  - **Practice with Noy** (`#f472b6`)
    - Practice with Noy (no sets/reps; this is the whole entry)

#### Tuesday — Upper Body (Push + Pull)
Accent `#f87171`. Coach tip: Warm up the shoulders before the bench press. Use the rest between sets for the deep squat and hip opener.

- **Morning:** nothing planned
- **Evening:**
  - **Upper Body** (`#f87171`)
    - Bench press — 4 × 6-8 · Heavy · rest 2 min · Warm up the shoulders with a few light sets first [log kg]
    - ↳ Deep squat between bench sets — 4 × 1 min · BW · Hold the deep squat in the rest between each bench set
    - Supinated pull-ups (chin-ups) — 4 × 6-8 · BW · rest 90s · Bicep grip, full hang to chin over bar - log reps per set [log kg, log reps × 4 sets]
    - ↳ Hip opener between pull-up sets — 4 × 60 sec · BW · Deep squat hip opener in the rest between each pull-up set
    - Lat pulldown — 3 × 8-10 · Moderate-heavy · rest 90s · Pull elbows to the hips [log kg]
    - Seated row — 3 × 8-10 · Moderate-heavy · rest 90s · Chest up, squeeze shoulder blades [log kg]
    - Pec deck / machine fly — 3 × 10-12 · Moderate · rest 60s · Squeeze at the middle [log kg]
    - Rear delt fly (reverse pec deck) — 3 × 12-15 · Light-moderate · rest 60s · Face the pad, open arms wide, squeeze shoulder blades [log kg]
    - Biceps curls — 3 × 10-12 · Dumbbells · rest 60s · No swinging [log kg]
    - Hanging abs on the bar — 3 × 1 min · Pull-up bar · rest 60s · Hang from the bar and raise the knees / legs

#### Wednesday — Legs - Strength + Power (+ Shoulder Rehab Day 2)
Accent `#facc15`. Coach tip: Morning: give the explosive block full intent - rest the full 2 min. Evening shoulder rehab: 3 rounds as a circuit.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
    - 10 min abs workout — 1 × 10 min · BW
  - **Warm-up** (`#38bdf8`)
    - Leg reach — 2 × 15 · Step
    - Light deadlift — 2 × 10 · 10-20 kg · Warm the posterior chain [log kg]
    - World's greatest stretch — 2 × 8 / side · BW
    - Single leg deadlift hold — 2 × 30 sec / side · BW · Activate the glute
  - **Explosive Power** (`#facc15`)
    - Half squat explosive — 3 × 5-6 · 40-45-50 kg · rest 2 min · Controlled down, explode up to toes [log kg]
    - KB swing — 3 × 8 · 16-18-20 kg · rest 1 min · Explosive hip - NOT lower back or knees! [log kg]
  - **Strengthening** (`#fb923c`)
    - _sub-title:_ **Hamstrings & Glutes** (`#22d3ee`)
    - Single leg deadlift hold — 3 × 45 sec / side · BW · rest 1 min · Hold & activate the glute
    - Hamstring curls — 2 × 10-15 · Wall ball · rest 1 min · Feet on a high ball
    - _sub-title:_ **Adductors** (`#4ade80`)
    - Cossack squat on rowing machine — 3 × 8 / side · Light band · rest 1 min · Start from the center, controlled
    - Copenhagen hold — 2 × 20 sec / side · Bench · rest 1 min · Top leg on the bench, body in a straight line, hips up
    - _sub-title:_ **Hip Stability** (`#facc15`)
    - Side walk back & forth — 3 × 10 m each way · Strong band · rest 30s · Wide diagonal steps
    - Band side walk side to side — 3 × 45 sec · Strong band · rest 30s · Band above knee, can move to ankle
    - Pissing dog (fire hydrant) — 2 × 12 / side · BW · rest 30s · On all fours, lift the bent knee out to the side, keep the hips level
    - _sub-title:_ **Hip Flexors** (`#f472b6`)
    - Lying band knee-to-chest — 3 × 8 / leg + 10 sec hold · Band on foot · rest 30s · Lying on the floor, pull the knee to the chest, hold the last rep
    - Seated straight-leg over dumbbells — 3 × 8 / leg + 10 sec hold · 2 dumbbells · rest 30s · Legs open, leg straight, lift it back and forth over the dumbbells
    - _sub-title:_ **Calves** (`#f87171`)
    - Seated calf raise — 2 × 8-10 · Heavy · rest 1 min · Slow controlled lowering [log kg]
    - _sub-title:_ **Quads** (`#fb923c`)
    - Wall sit — 3 × 60 sec · BW · rest 40s [log kg]
- **Evening:**
  - **Shoulder Rehab** (`#a78bfa`)
    - Full kneeling purple band scap depression — 3 × 6 · Purple band
    - Standing KB trap stretch — 3 × 1 min · 24 kg KB
    - Standing close black band lateral + iso taps — 3 × 5 + 5 · Black band
    - Box 12" scap pull up — 3 × 6 · BW
    - Lacrosse ball trap release — 3 × 1 min · Lacrosse ball
    - Standing close black band lateral open — 3 × 8 · Black band

#### Thursday — Upper Body (Push + Pull)
Accent `#60a5fa`. Coach tip: Warm up the shoulders before the bench press. Use the rest between sets for the deep squat and hip opener.

- **Morning:** nothing planned
- **Evening:**
  - **Upper Body** (`#f87171`)
    - Bench press — 4 × 6-8 · Heavy · rest 2 min · Warm up the shoulders with a few light sets first [log kg]
    - ↳ Deep squat between bench sets — 4 × 1 min · BW · Hold the deep squat in the rest between each bench set
    - Supinated pull-ups (chin-ups) — 4 × 6-8 · BW · rest 90s · Bicep grip, full hang to chin over bar - log reps per set [log kg, log reps × 4 sets]
    - ↳ Hip opener between pull-up sets — 4 × 60 sec · BW · Deep squat hip opener in the rest between each pull-up set
    - Lat pulldown — 3 × 8-10 · Moderate-heavy · rest 90s · Pull elbows to the hips [log kg]
    - Seated row — 3 × 8-10 · Moderate-heavy · rest 90s · Chest up, squeeze shoulder blades [log kg]
    - Pec deck / machine fly — 3 × 10-12 · Moderate · rest 60s · Squeeze at the middle [log kg]
    - Rear delt fly (reverse pec deck) — 3 × 12-15 · Light-moderate · rest 60s · Face the pad, open arms wide, squeeze shoulder blades [log kg]
    - Biceps curls — 3 × 10-12 · Dumbbells · rest 60s · No swinging [log kg]
    - Hanging abs on the bar — 3 × 1 min · Pull-up bar · rest 60s · Hang from the bar and raise the knees / legs

#### Friday — Rest (Shoulder Rehab Day 1 + stretching)
Accent `#2dd4bf`. Coach tip: Shoulder rehab Day 1: 3 rounds as a circuit. Evening: easy stretching only - let the body recover.

- **Morning:**
  - **Morning Routine** (`#fde68a`)
    - Deep squat hip opener — 3 × 60 sec · BW · rest 30s · Elbows push knees out, shift side to side
    - Knee to hip on a box — 2 × 8 / leg · Box · Bring the knee up to hip height onto the box, slow and controlled
    - 10 min abs workout — 1 × 10 min · BW
  - **Shoulder Rehab** (`#a78bfa`)
    - Back-to-rig red band protraction — 3 × 6 · Red band
    - Standing KB trap stretch — 3 × 1 min · 24 kg KB
    - Side-standing red band ABD hold — 3 × 2 x 15 sec · Red band
    - Side-standing red band protraction hold — 3 × 2 x 15 sec · Red band
    - Side-standing red band ABD eccentric — 3 × 6 · Red band · Slow lowering
    - Lacrosse ball trap release — 3 × 1 min · Lacrosse ball
- **Evening:**
  - **Stretching** (`#2dd4bf`)
    - Hamstrings — 
    - Quads — 
    - Hip flexors — 

#### Saturday — Jump Testing + Upper Body (+ Easy Plyometrics)
Accent `#f472b6`. Coach tip: 1 set of each easy plyo as the primer, then the full effort jumps with full rest, then the other 2 plyo sets, then the upper body.

- **Morning:** nothing planned
- **Evening:**
  - **Warm-up** (`#38bdf8`)
    - Band side walk side to side — 1 × 45 sec · Strong band · rest 30s
    - World's greatest stretch — 1 × 8 / side · BW
    - Leg reach — 1 × 15 · Step
    - Single leg deadlift hold — 1 × 30 sec / side · BW · Activate the glute
  - **Easy Plyometrics - 1 set before the jumps** (`#4ade80`)
    - Pogo jump — 1 × 20-30 · BW · rest 30s · First 3 exercises as a super-set
    - Stair jumps — 1 × 6 · Stairs · rest 30s · Jump up the stairs, land soft and quiet
    - Depth jump from 50cm box — 1 × 6 · 50cm box · rest 45s · Absorb the landing low, then jump
    - 50cm step-to-jump technique — 1 × 3 / leg · 50cm box · rest 45s · Step off, push into the jump from low
    - Hurdle jumps over KB — 1 × 6 · KBs as hurdles · rest 45s · Jump over the kettlebells in a row, short ground contact
  - **Jump Testing** (`#f472b6`)
    - Max approach jumps - full effort — 
  - **Easy Plyometrics - last 2 sets after the jumps** (`#4ade80`)
    - Pogo jump — 2 × 20-30 · BW · rest 30s · First 3 exercises as a super-set
    - Stair jumps — 2 × 6 · Stairs · rest 30s · Jump up the stairs, land soft and quiet
    - Depth jump from 50cm box — 2 × 6 · 50cm box · rest 45s · Absorb the landing low, then jump
    - 50cm step-to-jump technique — 2 × 3 / leg · 50cm box · rest 45s · Step off, push into the jump from low
    - Hurdle jumps over KB — 2 × 6 · KBs as hurdles · rest 45s · Jump over the kettlebells in a row, short ground contact
  - **Upper Body** (`#f87171`)
    - Bench press — 4 × 6-8 · Heavy · rest 2 min · Warm up the shoulders with a few light sets first [log kg]
    - ↳ Deep squat between bench sets — 4 × 1 min · BW · Hold the deep squat in the rest between each bench set
    - Supinated pull-ups (chin-ups) — 4 × 6-8 · BW · rest 90s · Bicep grip, full hang to chin over bar - log reps per set [log kg, log reps × 4 sets]
    - ↳ Hip opener between pull-up sets — 4 × 60 sec · BW · Deep squat hip opener in the rest between each pull-up set
    - Lat pulldown — 3 × 8-10 · Moderate-heavy · rest 90s · Pull elbows to the hips [log kg]
    - Seated row — 3 × 8-10 · Moderate-heavy · rest 90s · Chest up, squeeze shoulder blades [log kg]
    - Pec deck / machine fly — 3 × 10-12 · Moderate · rest 60s · Squeeze at the middle [log kg]
    - Rear delt fly (reverse pec deck) — 3 × 12-15 · Light-moderate · rest 60s · Face the pad, open arms wide, squeeze shoulder blades [log kg]
    - Biceps curls — 3 × 10-12 · Dumbbells · rest 60s · No swinging [log kg]
    - Hanging abs on the bar — 3 × 1 min · Pull-up bar · rest 60s · Hang from the bar and raise the knees / legs

---

## 11. Build order

1. Check the requirements (section 1).
2. Build the static app with the **local** backend: sign-in, tabs and fit, Week and day views, Log,
   Lifts, Jumps, editor, Account. Serve it with `npx http-server -p 8770 -c-1`.
3. Test it locally with two or three fake users. Use the checklist below, desktop and phone size
   (Chrome dev tools device mode, with touch).
4. Create the Firebase project with the owner's personal Google account:
   - Authentication → Google → enable
   - Firestore → create in production mode
   - add a Web app and copy its config into `js/config.js`
5. Put the owner's email in `ADMIN_EMAILS` and `OWNER_EMAILS` **and** in `firestore.rules`.
6. Run `firebase login`, `firebase use --add`, then `firebase deploy --only firestore:rules,hosting`.
   Switch the backend to `firebase` and deploy again.
7. Test on real phones, then have the owner add the site to their home screen.
8. The owner signs in → ✓ Log → **Import** → `training-data.json`.

## 12. Acceptance checklist

- [ ] Google sign-in and sign-out work on desktop Chrome, iPhone Safari (browser and home-screen
      app) and Android Chrome.
- [ ] A new account gets the starter template; the owner gets the full plan.
- [ ] Day views match section 7.4, including the column rule on long days.
- [ ] Editor:
  - [ ] drag pool → title (inserts a copy)
  - [ ] reorder within a title
  - [ ] move between titles and between Morning/Evening
  - [ ] move whole titles
  - [ ] add titles, sub-titles and custom exercises
  - [ ] ✎ editing; the kg / reps-per-set flags change what the Log shows
  - [ ] autosave; touch drag works on both phones
- [ ] Admin: the user picker lists all users; editing another user's plan shows up for them; "+ New
      exercise" in the pool shows up for every user, who can drag it into their plan.
- [ ] Non-admin: no user picker, no pool edit buttons. Writing `config/library` or another user's
      `plans` / `logs` is **rejected by the rules**; test with the rules simulator or a second account.
- [ ] Log: body weight (7/30-day changes), weights + per-set reps with "last" placeholders and PB
      toasts, ✓ calendar and streak, jumps with PBs, export/import. Everything survives a reload and
      shows up on a second device.
- [ ] Lifts and Jumps tabs show the full history; deleting a session or result works.
- [ ] Importing the owner's `training-data.json` brings their whole history in.
