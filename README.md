# Ayaan Ahmad — portfolio

Next.js (App Router) portfolio at ayaanahmad.org.

The design is a black stage with four corner labels and a curved 3D project
gallery (plain CSS 3D, no graphics library), a typographic "Full" index, an
"Experience" view, and a profile sheet. Each project has its own page.

## Quick start

```bash
npm i
npm run dev
# open http://localhost:3000
```

## Where things live

- `app/data.ts` — projects and work experience (edit text here)
- `app/case-studies.ts` — the long-form story for each project page
- `components/Stage.tsx` — the home page (gallery, index, experience, profile)
- `components/ProjectFace.tsx` — project artwork and per-project accent colours
- `app/globals.css` — all styling, tokens at the top

## Deploy

Push to GitHub (main) with Vercel connected, or import this repo in Vercel.
