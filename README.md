# Sensational Media

FUTO Gist, As E Hot.

This repo contains:
- `frontend/` - Next.js website (public-facing, frontend-only)
- `server/` - Express + TypeScript API (Neon Postgres pooler, Drizzle ORM, Cloudflare R2 uploads, Firebase push notifications, Resend newsletter)

## Frontend
```bash
cd frontend
npm install
npm run dev
```

## Backend
```bash
cd server
npm install
cp .env.example .env
# fill env values
npm run dev
```

See `server/README.md` and `server/.env.example` for backend setup.
