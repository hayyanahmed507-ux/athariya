# Hosting on Vercel

The site uses a local file (`dev.db`) and the `uploads` folder on your computer.
On Vercel it uses Turso for the database and Vercel Blob for files. You change
only settings, not code.

## 1. Put the code on GitHub
Create a **private** repository and push this project to it. `.env`, `.env.cloud`,
`dev.db` and `uploads` are ignored by git and must stay that way.

## 2. Create the database (turso.tech)
1. Create a database. Choose a US East location, close to Vercel's default region.
2. Copy its URL (`libsql://...`) and create an access token.

## 3. Create the Vercel project (vercel.com)
1. **Add New > Project**, then import the GitHub repository.
2. In **Storage**, create a **Blob** store with **Private** access and connect it.
3. In **Settings > Environment Variables**, add:

| Name | Value |
|---|---|
| `DATABASE_URL` | the Turso URL |
| `DATABASE_AUTH_TOKEN` | the Turso token |
| `SESSION_SECRET` | a new random text, 32 characters or more |
| `ELEVENLABS_API_KEY` | your key |
| `GEMINI_API_KEY` | your key |
| `DEMO_CHECKIN` | `false` (`true` lets anyone collect stamps from anywhere) |

To make a `SESSION_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## 4. Copy your data, once
Create a file named `.env.cloud` in the project folder:

```
CLOUD_DATABASE_URL="libsql://..."
CLOUD_DATABASE_TOKEN="..."
BLOB_READ_WRITE_TOKEN="..."
```

The Blob token is shown in the Blob store's settings. Without it only the
database is copied. Then run:

```powershell
npm run cloud:copy
```

This copies every place, account (with its hashed password), stamp and badge.
Use a strong admin password before copying. It never overwrites a database that
already has tables.

## 5. Deploy
Press **Deploy** (or **Redeploy** if the first build ran before the variables were
set). Then check: sign in, open the map, play a story, upload a photo in the
admin panel.

## Later changes to the database structure
`prisma migrate deploy` does not connect to Turso. When a new folder appears in
`prisma/migrations`, run its `migration.sql` in the Turso SQL console before
deploying the code that needs it.
