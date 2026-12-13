# One-time setup: automatic deploy (do this on the computer, about 10 minutes)

After this, every change Claude saves to GitHub goes live by itself within about a minute.

## 1. Connect GitHub to Claude
claude.ai -> Settings -> Connectors -> GitHub -> Connect. Give the Claude GitHub App access to the repository from step 2.

## 2. Create a private repository
github.com -> New repository -> name `training-week` -> **Private** -> Create (leave it empty).

## 3. Upload the project once (Windows, in the extracted training-week folder, open cmd there)
```
git init -b main
git add .
git commit -m "first version"
git remote add origin https://github.com/YOUR-NAME/training-week.git
git push -u origin main
```
(If git is not installed: https://git-scm.com/download/win, or use GitHub Desktop.)
The `.gitignore` keeps your personal data folder `my-data` off GitHub.

## 4. Give GitHub permission to deploy
The easiest way (uses your Firebase login on the computer):
```
npx firebase-tools init hosting:github
```
Answer: the repository `YOUR-NAME/training-week`; "Set up the workflow to run a build script?" -> **No**; "Set up automatic deployment on merge?" -> **Yes**, branch `main`. If it offers to overwrite `.github/workflows/...` files, answer **No** to keep the workflow already in the project (named deploy.yml). It creates the secret `FIREBASE_SERVICE_ACCOUNT_TRAINING_WEEK_C5760` in GitHub.
Then, if the secret name it created differs from `FIREBASE_SERVICE_ACCOUNT`, open `.github/workflows/deploy.yml` and change `secrets.FIREBASE_SERVICE_ACCOUNT` to the exact name it created (or tell Claude the name).

## 5. Test
GitHub -> repository -> Actions -> "Deploy to Firebase Hosting" -> Run workflow. A green check means it works.

Never paste the key file into a chat. Security rules are not deployed automatically; for a rules change run `npx firebase-tools deploy --only firestore:rules` yourself.

Deploy test: 2026-12-13
