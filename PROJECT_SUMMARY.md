# icandonate - Project Summary

**Product:** Local school-book sharing (Pakistan · Malir / APSACS network)  
**Tagline:** Sharing is Caring in Real  
**Live:** https://icandonate-3v6k-lime.vercel.app/  
**Repo:** https://github.com/LoopVerses/icandonate  

**Stack:** Next.js 14 App Router · TypeScript · Tailwind · Prisma + Supabase Postgres · next-auth (Credentials + Google) · Zod + React Hook Form · Resend (optional email)

**No AI/LLM** in this product (by design).

---

## Theme

| Token | Hex | Role |
|-------|-----|------|
| Wall | `#654321` | Brand, primary CTA / surfaces |
| Brown | `#6B492B` | Secondary wood / hover |
| Moss | `#6E5E2C` | Accents / success CTAs |
| Sand | warm parchment | Page atmosphere |

Fonts: **Arial** (UI). Logo: `public/images/Logo_icandonate_main.png` via `BrandLogo` (+ `.com` suffix). Light logo: `logo_light.png` on dark panels. Favicon: `public/favicon.png`.

---

## What shipped

### Public
- Landing with sticky header, country selector (default Pakistan), Login / Sign up
- Hero line: **Sharing is Caring in Real**
- Premium hamburger menu with social icons
- Sliding **Live listings** portal (4 columns)
- Footer: explore links, **Request a school**, social icons
- **`/request-school`**: request to add a school (name, address, map, board, classes)

### Auth
- Credentials + **Google** OAuth
- Signup: 🇵🇰 **+92** phone field; welcome popup → **verify email** link
- Unverified email accounts cannot log in until they click the link
- Google users auto-marked verified
- Soft-deleted accounts (`deletedAt`) cannot log in
- Email: `RESEND_API_KEY` + `EMAIL_FROM` (default `faizan@icandonate.com`; domain must be verified on Resend)

### App (post-login)
- Nav: **Dashboard · Listings · Messages · Settings**
- **`/dashboard`**: Welcome greeting; listing stats; **Mark sold / Mark donated**; delete listing
- **`/listings`**: OLX-style feed + filters; Contact respects owner **contact priority**; Message after contact
- **`/books`**: Buy/Sell wizard; school list; respect / donate message; listings **expire after 30 days**
- **`/messages`**: Threads + polling
- **`/settings`**: name, +92 phone, **email frequency** (daily/weekly), **contact priority** (message only / show email / show phone), soft-delete account

### Schools (config)
APSACS South / North / Cambridge / West / Gul Mohar / Degree College · Fazaia · F.G Public · Foundation Public (Malir) · Beaconhouse (Malir) · The Next School (Malir)

### Data (Prisma · Postgres)
`User` (verify + prefs) · `Listing` (`expiresAt`, status: active/sold/donated/expired/removed) · `ListingView` · `Message` · `SchoolRequest`

---

## Core user flow

1. `/` → Sign up → welcome popup → verify email → Login  
2. Dashboard → New listing → appears on Listings (30-day life)  
3. Contact → details by owner preference → Message  
4. Owner marks **Sold** or **Donated**, or listing auto-expires  

---

## Env (local + Vercel)

```
DATABASE_URL=…          # Supabase pooler :6543
DIRECT_URL=…            # Session/migrations :5432
NEXTAUTH_URL=…          # Production URL on Vercel
NEXTAUTH_SECRET=…
GOOGLE_CLIENT_ID=…      # optional but recommended
GOOGLE_CLIENT_SECRET=…
RESEND_API_KEY=…        # optional; needed for real verify emails
EMAIL_FROM=icandonate <faizan@icandonate.com>
```

Google redirect: `{NEXTAUTH_URL}/api/auth/callback/google`  
See `.env.example`. **Never commit `.env`.**

---

## Run locally

```bash
npm install
npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Still open / next

1. Paste final **social profile URLs** into `SOCIAL_LINKS`
2. Production: verify `icandonate.com` on Resend for reliable signup emails
3. Soft-delete policy review before hard-delete
4. Message polling → websockets/Pusher if scale needs it

---

*Updated Jul 2026: premium hamburger + listings portal, brand .com, email from, tagline copy.*
