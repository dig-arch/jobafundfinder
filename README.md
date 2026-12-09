> This is the JOBA Unlimited LLC copy, made from the DIG LIFE Grant Finder v18. It has its own Firebase project (jobafundfinder). Never point it at the DIG LIFE project.

# JOBA Fund Finder (team edition)

One shared place for every grant writer: ranked funders, who owns each grant, who submitted it, who won it, and who follows up.
Plain HTML and JavaScript. No build step. Sign-in with Google, data in Firebase Firestore, hosted on Netlify.

## Before you start: use a NEW Firebase project
Do not reuse the Firebase project behind DIG STEP Academy or Game of Dreamz.
Deploying `firestore.rules` replaces every rule in a project, which would break those apps.
A second project on the free Spark plan costs nothing.

## Setup (about 30 minutes)

### 1. Firebase
1. console.firebase.google.com > Add project > name it `diglife-grant-finder`. Turn off Analytics.
2. Build > Authentication > Get started > Sign-in method > Google > Enable.
3. Build > Firestore Database > Create database > production mode > pick `nam5 (us-central)` or the nearest.
4. Firestore > Rules tab > replace everything with the contents of `firestore.rules` > Publish.
5. Project settings (gear) > Your apps > Web (`</>`) > register app `grant-finder`. Copy the config values.
6. Open `config.js` and paste `apiKey`, `authDomain`, `projectId`, `appId`.
   These values are not secrets. The rules protect the data.

### 2. Create the first admin (once, by hand)
The app only admits emails listed in a `team` collection, so the first entry has to be made in the console.
1. Firestore > Start collection > ID `team`.
2. Document ID: your Google email in lowercase, for example `you@gmail.com`.
3. Fields: `name` (string) = your name, `role` (string) = `admin`.

### 3. GitHub
```bash
cd dig-life-grant-finder
git init
git add .
git commit -m "JOBA Fund Finder"
git branch -M main
git remote add origin https://github.com/YOUR-ORG/dig-life-grant-finder.git
git push -u origin main
```
Create the empty repo on GitHub first. Make it private.

### 4. Netlify
1. Add new site > Import from Git > pick the repo. No build command. Publish directory `.`
2. After the first deploy, copy the site URL.
3. Firebase > Authentication > Settings > Authorized domains > Add domain > paste the Netlify domain (no https://).
   Skip this and the Google sign-in popup will fail with "unauthorized domain".

### 5. First sign-in
1. Open the Netlify URL and sign in with the admin email.
2. Team tab > Load starting funders (the 52 funders from the Grant Command Center).
3. Team tab > add each grant writer by their Google email. They can sign in right away.

## How the team uses it
- **Pipeline:** click a funder. Set the owner, status, deadline, amount requested.
- **Submitted:** setting status to Submitted records who submitted and the date, and sets a follow-up 14 days out, owned by the grant's owner.
- **Awarded:** setting status to Awarded records the winner (defaults to the owner) and the date. Enter the amount awarded.
- **Follow-ups tab:** overdue items, items due in 14 days, and submitted grants with no follow-up set.
- **Scoreboard:** per writer, grants assigned, submitted, awarded, dollars requested and awarded.
- **Activity:** each funder keeps its last 25 changes with who made them.
- **Letters:** four templates filled from the org facts. Student counts are left out until someone verifies one number.

## Weekly search results
The weekly search runs in Claude and cannot write to this database.
It posts a JSON array. Paste it into New finds > Import finds. Duplicates are skipped.

## Try it without Firebase
Leave `config.js` as is. The app opens in demo mode with data in your browser only.
Run `python3 -m http.server` in this folder and open http://localhost:8000.

## Security notes
- Rules: only emails in `team` can read or write. Only admins edit `team` and delete funders.
- Google sign-in must return a verified email. Do not add emails you do not control.
- Remove a writer by deleting them in the Team tab. Their past activity stays in each funder's log.
