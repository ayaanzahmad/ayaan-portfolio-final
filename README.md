# Ayaan Ahmad — portfolio

Next.js (App Router) portfolio at ayaanahmad.org.

The design keeps the original cream, ink, gold, and deep-green identity and
section order (hero, profile, expertise, selected work, experience, contact),
with smooth scrolling (Lenis), line-by-line reveals, and a curved 3D project
gallery whose cards bend as they move and open into a panel.

## Quick start

```bash
npm i
npm run dev
# open http://localhost:3000
```

## Where things live

- `app/data.ts` — projects and work experience (edit text here)
- `app/case-studies.ts` — the long-form story for each project page
- `app/page.tsx` — the home page and its section order
- `components/WorkGallery.tsx` — the bending gallery and the project panel
- `components/Experience.tsx` — the expandable experience list
- `components/MotionRoot.tsx` — smooth scrolling, reveals, header behaviour
- `app/globals.css` — all styling, tokens at the top

## Deploy

Push to GitHub (main) with Vercel connected, or import this repo in Vercel.
