# GameForLife Cloudflare Portal

Starter portal for GameForLife, adapted from the supplied KovoKids layout and branded for GameForLife.

## Stack
- Cloudflare Workers serves the frontend and JSON API.
- Cloudflare D1 stores game metadata.
- Thumbnails and covers remain at their external source URLs; this project does not use R2.
- Admin API writes require the `ADMIN_TOKEN` Worker secret.

## Included
- Responsive gaming portal with search and category filters.
- Standalone game pages at `/game/:slug`, with fullscreen, source link, instructions, and responsive game frame.
- Central ad controls for banner, native, anchor, rewarded, sidebar, interstitial, and in-article slots. Ad delivery depends on the chosen network's supported formats.
- Admin dashboard for listing, adding, editing, deleting, and importing games.
- D1 schema and Wrangler configuration.

## Before production
1. Confirm permission to embed and display all external game and image URLs.
2. Configure Cloudflare Access for the admin interface and retain the API token as a second layer.
3. Do not publish games whose embed or distribution rights are unclear.
4. Ads, user accounts, analytics, articles/news, and parental controls are not included in this starter.

## Setup
Install Node.js and Wrangler, then from the repository root:

```bash
npm install -g wrangler
wrangler login
wrangler d1 create gameforlife-db
```

Copy the returned database ID into `wrangler.toml`, replacing `PASTE_D1_DATABASE_ID_HERE`.

```bash
wrangler d1 execute gameforlife-db --remote --file=./schema.sql
wrangler secret put ADMIN_TOKEN
wrangler deploy
```

When prompted, enter a long random admin token. The dashboard's Import JSON tab accepts either a JSON array or an object containing a `games` array. Import the existing game catalog there after deployment.

For local preview:

```bash
wrangler dev
```

## API
- `GET /api/health`
- `GET /api/games`
- `GET /api/games/:slug`
- `GET /api/admin/games` (Bearer token)
- `POST /api/admin/games` (Bearer token)
- `PUT /api/admin/games/:id` (Bearer token)
- `DELETE /api/admin/games/:id` (Bearer token)
- `POST /api/admin/import` (Bearer token)
- `GET /api/ads-config`
- `GET/PUT /api/admin/ads` (Bearer token)

## Domain
Test the Worker preview first. Then attach `gameforlife.web.id` in Cloudflare Workers > Settings > Domains & Routes. Review existing DNS records first and preserve unrelated mail/DNS records.
