# MINHAJ AI Google Cloud Memory Setup

The Google sign-in and D1 memory API code is in this branch. Cloud sync will not work until the Cloudflare and Google settings below are completed.

## 1. Create the Cloudflare D1 database

From the repository root, run:

```bash
npx wrangler d1 create minhaj-ai-memory
```

Copy the returned database ID. In `workers/gemini-api/wrangler.toml`, add:

```toml
[[d1_databases]]
binding = "DB"
database_name = "minhaj-ai-memory"
database_id = "PASTE_THE_REAL_DATABASE_ID_HERE"
```

Do not use a made-up ID. Then apply the migration:

```bash
npx wrangler d1 migrations apply minhaj-ai-memory --remote
```

## 2. Configure Worker variables

In Cloudflare Dashboard → Workers & Pages → minhaj-ai-gemini-api → Settings → Variables, set:

- `GOOGLE_CLIENT_ID`: the OAuth Web Client ID created in Google Cloud.
- `ALLOWED_ORIGINS`: the exact published website origin, for example `https://your-site.pages.dev` (no trailing slash).

Keep `GEMINI_API_KEY` as a Worker secret. Never put it in frontend code or GitHub.

## 3. Create the Google OAuth Web Client

In Google Cloud Console, configure the OAuth consent screen, then create an OAuth Client ID of type **Web application**. Add the exact published MINHAJ AI website origin under **Authorized JavaScript origins**. The website URL is not needed while preparing the code, but it is required before Google sign-in can work.

The OAuth Client ID is public and belongs in MINHAJ AI Settings. Do not share any client secret or API key.

## 4. Finish the website setup

After the site is published:
1. Add its exact origin to the Worker `ALLOWED_ORIGINS` variable.
2. Add the same origin to the Google OAuth client's Authorized JavaScript origins.
3. Enter the OAuth Client ID and Worker URL in MINHAJ AI → Settings.
4. Press **Save Client ID**, then use the Google sign-in button.

## Notes

- Cloud memories are separated by Google's stable account subject ID, not by a client-supplied user ID.
- The Worker verifies the Google ID token before reading or writing a user's D1 row.
- Existing local memories are merged with the cloud copy on first sign-in; the merged snapshot is then saved to D1.
- Local memory remains on the device after Google logout.
- This feature is for the web app. The Electron desktop app still needs a separate authenticated sync integration before desktop cross-device sync is available.
