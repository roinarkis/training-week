# Publish Training Week (Windows)

No email address is stored in the app's code. Who is the admin is decided by one document in your own
Firebase database (step 6), so nobody can read it from the website.

1. Check Node.js: open a terminal and run `node -v`. If it shows nothing, install the LTS version from https://nodejs.org and reopen the terminal.
2. Unzip the project. Open the folder, click the address bar, type `cmd` and press Enter. A terminal opens in that folder.
3. Sign in to Firebase (a browser window opens, use your own Google account):  `npx firebase-tools login`
4. Publish:  `npx firebase-tools deploy --only firestore:rules,hosting`
5. The last lines show **Hosting URL: https://training-week-c5760.web.app**. Open it, sign in with Google, then open the 👤 tab and copy **Your user ID**.
6. Make yourself admin: Firebase console -> Firestore Database -> **Start collection** -> Collection ID `admins` -> Document ID = your user ID (paste it) -> add three fields, all type **boolean**, value **true**: `admin`, `owner`, `pullups` -> Save.
7. Reload the app. The 👤 tab now has **Load my full owner plan** (press it once), and you get the admin editor and the pull-up counter.
8. Import your history once: Log tab -> Import -> choose my-data/training-backup-2026-11-24.json.

To publish a later update, repeat step 4 only.

If step 4 says the Hosting site is not found: in the Firebase console open Hosting -> Get started and click through the screens, then run step 4 again.
If Google sign-in says the domain is not authorized: Firebase console -> Authentication -> Settings -> Authorized domains -> add the address from step 5.
