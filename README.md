# Hearthline

The warm heart of your care home, connected. A senior care home operations app (React + Vite).

## Pages
Landing · Login · Dashboard · Residents · Tasks (create, start, done, reassign) · Incidents (AI review) · Claims (AI review) · Compliance · Reports (AI, admin only). Every page has an English / தமிழ் switch; AI replies follow the chosen language.

## Run it on your computer
```
npm install
npm run dev
```
Then open the link it prints (usually http://localhost:5173).

## Backend
The app talks to two SNS Agent Workbench webhooks, set in `src/lib/config.js` (or with `VITE_MAIN_URL` / `VITE_LOGIN_URL`). No Supabase key is ever stored in this app.

Demo logins: admin@carehub.com / admin123 (Admin), anita@carehub.com / anita123 (Caregiver).

_Live preview: deployed on Vercel from this branch._
