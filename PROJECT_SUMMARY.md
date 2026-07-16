# icandonate — Project Summary

**Product:** Verified local used-book sharing (Pakistan · Malir / APSACS network)  
**Tagline:** Sharing is Caring. Verified. Trusted. Local.  
**Hero:** Give books a second life.  
**Live:** https://icandonate-3v6k-lime.vercel.app/  
**Repo:** https://github.com/LoopVerses/icandonate  
**Domain intent:** icandonate.com  

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma + Supabase Postgres · next-auth (Credentials + Google) · Zod + React Hook Form · Resend (optional email) · Google Analytics (`G-VTHPNT52J4`)

**No AI/LLM** in this product (by design).

---

## Brand & design

| Token | Hex | Role |
|-------|-----|------|
| Wall | `#654321` | Brand, primary CTA |
| Brown | `#6B492B` | Secondary / hover |
| Moss | `#6E5E2C` | Accents / success CTAs |
| Sand | `#F3EBE0` | Page atmosphere |
| Surface | `#FFF9F1` | Cards / panels |
| Danger | `#A33B2B` | Errors + handover tip |

**Fonts (Google via `next/font`):**
- Body / UI: **Hanken Grotesk** (`--font-sans`)
- Headings: **Bricolage Grotesque** (`--font-display`)
- Type scale mirrors TalentGrow-style clamps (`text-display-xl` → `text-display-sm`)

**Assets:**
- Logo: `public/images/Logo_icandonate_main.png` (+ light `logo_light.png` on dark panels)
- Favicon: `public/favicon.png` (brand logo)
- No `.com` suffix on logo / headlines

---

## Public site (marketing)

| Route | Purpose |
|-------|---------|
| `/` | Landing: hero → listings portal → FAQ → CTA (mid Problem→Trust sections gated off) |
| `/login` | Sign in — title: *Continue Making a Difference* |
| `/signup` | Register — *Join a Community That Cares* |
| `/request-school` | Request school addition (session preserved after submit) |
| `/future-plans` | Roadmap (blood donation, NGO tools, more categories) |
| `/support-us` | Support paragraph + bank transfer details |
| `/feedback` | Feedback form → emails `icandonatecom@gmail.com` |
| `/ui-menu-ref` | **Dev-only** interactive menu UI replica — **not linked** from site nav |

**Landing UX:**
- Header: Country → Logo → Social icons → Login / Join → hamburger (right side drawer, overlay, × close, outside click + Escape)
- Visible flow: Hero → Live listings marquee → FAQ → final CTA
- Mid sections (Problem / How it works / Trust) hidden via `SHOW_MID_SECTIONS = false` in `src/app/page.tsx`
- Footer: Explore links (Future plans, Support us, Feedback, Request school) + socials

**Social links** (`src/lib/config.ts` → `SOCIAL_LINKS`):
- Instagram (placeholder URL)
- Facebook: https://www.facebook.com/ICanDonatecom
- X: https://x.com/icandonate_com
- LinkedIn: https://www.linkedin.com/company/icandonate.com/

**Support bank** (`SUPPORT_BANK`):
- Name: MUHAMMAD FAIZAN
- IBAN: PK77FAYS0281006900025808
- Branch: IBB SHAHRAH-E-FAISAL, KARACHI

---

## Auth (end-to-end)

1. **Signup** — name, email, Pakistan phone (`+92` / `3XXXXXXXXX`), password  
2. **Email verify** — token link (Resend if `RESEND_API_KEY` set; else logged / preview)  
3. **Login blocked** until verified (Credentials); Google users auto-verified  
4. **Google OAuth** — Credentials + Google providers in next-auth  
5. Auth shell: bookshelf animation; signup/login copy updated; no “Premium…” footer line  

Default email from: `icandonate <faizan@icandonate.com>` (domain must be verified in Resend for production).

---

## App (after login)

**Layout:** `AppNav` sticky header  
- Primary: Dashboard · Listings · Messages  
- Social icons on top (sm+)  
- Hamburger menu: My listings · Settings · Support us · Feedback · Logout  
- Notification bell (unread messages)

| Route | Purpose |
|-------|---------|
| `/dashboard` | Welcome, stats, **Your listings** (sold/donated/relist/delete). People who viewed/contacted **hidden** (`SHOW_PEOPLE_SECTION = false`) |
| `/listings` | Browse feed. Filters only: **School/Area · Class/Grade · Free/Pricing** |
| `/books` | Create buy/sell listing (multi-step) |
| `/messages` | Threads + chat about listings |
| `/settings` | Profile, email frequency, **contact priority checkboxes** (multi-select) |

### Listing create flow (`/books`)
- Type buy/sell · school · grade · book details · condition · price (free/priced)  
- Meetup: school / pickup / deliver  
- Donate respect message  
- **Red tip under “How to hand over?”:** keep checking Messages and coordinate location/price with buyer  
- Phone (+92)  
- 30-day auto-expiry (`LISTING_ACTIVE_DAYS`)

### Contact reveal
- Owner settings: checkboxes — Message only / Show email / Show phone (stored as CSV in `User.contactPriority`)  
- On Contact: API returns only selected channels  
- In-app Message always available from contact modal

### Listings feed
- Contact → view log + reveal modal  
- Mark sold / donated from dashboard  
- Soft-remove listing / soft-delete account (settings danger zone)

---

## Data model (Prisma → Supabase)

- **User** — auth, phone, email verify, emailFrequency, contactPriority (CSV), soft `deletedAt`  
- **Listing** — buy/sell, school, grade, price, meetup, status, `expiresAt`  
- **ListingView** — who contacted/viewed  
- **Message** — thread per listing + pair of users  
- **SchoolRequest** — pending school add requests  

Build runs `prisma generate` + migrate via `scripts/build-with-prisma.js`.

---

## API map

| Endpoint | Role |
|----------|------|
| `/api/auth/[...nextauth]` | next-auth |
| `/api/auth/verify-email` | Confirm token |
| `/api/auth/verify-status` | Check verification |
| `/api/signup` | Create user + send verify email |
| `/api/me` | Current user |
| `/api/settings` | GET/PATCH profile; DELETE soft-delete |
| `/api/listings` | List / create |
| `/api/listings/[id]` | Update status / delete |
| `/api/listings/[id]/view` | Contact + reveal by settings |
| `/api/dashboard` | Owner stats + listings (+ people payload unused in UI) |
| `/api/messages` · `/api/messages/[threadId]` | Threads & chat |
| `/api/notifications` | Unread |
| `/api/school-requests` | Submit school request |
| `/api/feedback` | Email feedback to ops inbox |

---

## Config flags / copy (`src/lib/config.ts`)

- `MALIR_CANTT_SCHOOLS`, `SCHOOL_GRADES`, `SCHOOL_BOARDS`, `MEETUP_METHODS`  
- `CONTACT_PRIORITIES` + parse/serialize helpers  
- `DONATION_RESPECT_MESSAGE`, `HANDOVER_COORDINATE_MESSAGE`  
- `SOCIAL_LINKS`, `SUPPORT_BANK`, `FEEDBACK_TO_EMAIL`  
- `LISTING_ACTIVE_DAYS = 30`  
- `REVEAL_CONTACT_IN_LIST` (dashboard people section still UI-gated off)

---

## Environment

Required for production (Vercel):
- `DATABASE_URL`, `DIRECT_URL`  
- `NEXTAUTH_URL`, `NEXTAUTH_SECRET`  
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`  

Optional:
- `RESEND_API_KEY`, `EMAIL_FROM`  

Google redirect: `{NEXTAUTH_URL}/api/auth/callback/google`  
See `.env.example`. **Never commit `.env`.**

---

## Run locally

```bash
npm install
npx prisma migrate deploy
npm run dev
```

Open http://localhost:3000  

Menu UI experiment (unlisted): http://localhost:3000/ui-menu-ref  

---

## Still open / next

1. Final **Instagram** URL in `SOCIAL_LINKS`  
2. Production: verify **icandonate.com** on Resend for reliable signup + feedback email  
3. Soft-delete policy review before hard-delete  
4. Message polling → websockets/Pusher if scale needs it  
5. Re-enable dashboard “People who viewed/contacted” when product-ready (`SHOW_PEOPLE_SECTION`)  
6. Optional: restore landing mid-sections (`SHOW_MID_SECTIONS`)  

---

*Updated 16 Jul 2026 — end-to-end: fonts, GA, public pages (Support / Feedback / Future plans), contact checkboxes, app hamburger + socials, listings filters, handover tip, menu UI ref, social URLs.*
