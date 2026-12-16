# سجل النيل (Segel El-Nile)

Arabic (RTL) web app about Egyptian heritage and tourism. Phase 1: database, authentication and backend. The UI is not built yet.

## Run

```powershell
npm install
npm run setup   # creates .env, migrates and seeds the SQLite database
npm test
npm run dev
```

Accounts: `admin@hekayet.eg` and `user@hekayet.eg`. Their passwords are in your local `.env`
(`SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD`). After changing them, run `npm run db:seed`.

For judging demos set `DEMO_CHECKIN="true"` and restart the server: stamps can then be earned
from anywhere and are saved with `verifiedByGps = false`.

## Layout

| Path | Contents |
|---|---|
| `prisma/` | schema, migrations, seed data |
| `src/actions/` | Server Actions: sign-up/in/out, submit and review landmarks, check-in |
| `src/server/` | permission checks and read queries |
| `src/lib/` | session, validation, geography helpers |
| `tests/` | backend tests (use their own `test.db`) |

## Known limits

- Browser GPS can be faked; the server only checks the coordinates it receives.
- Sign-in rate limiting is in memory (single server); sign-up is not rate limited.
- Signing out removes the cookie; a copied session token stays valid until it expires (7 days).
- Landmark images are placeholders.
- Stories and coordinates should be fact-checked before the competition.
