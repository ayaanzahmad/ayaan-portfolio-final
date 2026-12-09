# Ayaan Ahmad — portfolio

Next.js (App Router) portfolio at ayaanahmad.org.

The site opens on the work: a full-screen, curved gallery of project cards
on a dark stage with four corner labels. Cards bend as they move, keep gliding
after a drag, and open into a panel. Profile, experience and contact sit
on a separate About page (/about). Card art lives in `public/cards` and `public/brands`.

## Quick start

```bash
npm i
npm run dev
# open http://localhost:3000
```

## Where things live

- `app/data.ts` — projects and work experience (edit text here)
- `app/case-studies.ts` — the long-form story for each project page
- `app/page.tsx` — the home page: gallery first, then profile, experience, contact
- `components/WorkGallery.tsx` — the gallery, its physics, and the project panel
- `components/galleryRenderer.ts` — the WebGL cards: the ribbon, speed, cursor field
- `components/cardMotion.ts` — the live card faces (Cisco lab, AI evaluation, Jarvis, this site)
- `components/starfield.ts` — stars and floor grid, warped by the cursor
- `components/About.tsx` — the About page (profile, experience, contact)
- `public/resume.pdf` — the résumé linked and downloadable from every page
- `components/Experience.tsx` — the expandable experience list
- `components/MotionRoot.tsx` — smooth scrolling, reveals, header behaviour
- `app/globals.css` — all styling, tokens at the top

## Deploy

Push to GitHub (main) with Vercel connected, or import this repo in Vercel.
