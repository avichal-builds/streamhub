# Live site without a payment card (Vercel + Render + Neon)

| Part     | Where  | Free limits (checked 2026-12-08)                                                             |
| -------- | ------ | -------------------------------------------------------------------------------------------- |
| Website  | Vercel | 100 GB transfer a month                                                                      |
| API      | Render | 512 MB RAM, 0.1 CPU, 5 GB transfer and 750 hours a month, sleeps after 15 minutes of silence |
| Database | Neon   | 1 GB, 100 CU-hours and 5 GB transfer a month                                                 |

Never add a card: at a limit the service then pauses instead of sending a bill. Valkey and object storage are off here (`VALKEY_URL` and `S3_ENDPOINT` empty); rate limits are counted in memory.

## Set up

1. **Neon**: new project, AWS Singapore. Copy the connection string with "Connection pooling" off. Put it in the laptop's `.env` as `LIVE_DATABASE_URL='…'` (with the quotes).
2. **Shared secret**: `openssl rand -hex 24`. Render and Vercel get the same value as `PROXY_SECRET`. Do not put it in the laptop's `.env`: the local API would refuse the local website.
3. **Render**: New → Blueprint → this repo (`render.yaml`). Fill in `DATABASE_URL` (Neon), `PROXY_SECRET`, `YOUTUBE_API_KEY` and `WEB_ORIGINS` (`https://NAME.vercel.app`). If Render asks for a card there, create a Web Service by hand with the values from `render.yaml`. The build also applies the database migrations.
4. **Catalogue**: on the laptop, `bash infra/scripts/live-catalogue.sh`.
5. **Vercel**: import the repo, root directory `apps/web`, variables `API_INTERNAL_URL` (`https://….onrender.com`) and `PROXY_SECRET`. If the address differs from step 3, correct `WEB_ORIGINS` on Render.

Every push to `main` updates both.

## Good to know

- The API's own address answers 403: only the website knows the secret.
- The laptop and the live API share one YouTube quota. Leave `YOUTUBE_API_KEY` empty on the laptop unless you work on YouTube features. A second Google project for more quota is against YouTube's terms.
- The catalogue only renews while the API is awake. Videos not renewed for 29 days are deleted (YouTube's rule) and fetched again on later visits.
- Backup on the laptop: `bash infra/scripts/live-backup.sh` saves accounts, likes, playlists and history to `~/streamhub-backups`.

The [Oracle server](live-server.md) is the alternative that never sleeps; its sign-up needs a card.
