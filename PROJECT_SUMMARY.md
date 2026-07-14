# icandonate - Project Summary (Final)

**Product:** Neighbourhood help platform for **Pakistan → Malir Cantt**  
**First vertical:** School book buy/sell (Blood Donation & NGO - Coming Soon)  
**Stack:** Next.js 14 App Router · TypeScript · Tailwind · Prisma (SQLite, Postgres-ready) · next-auth (Credentials + bcrypt) · Zod + React Hook Form  

---

## Theme

| Token | Hex | Role |
|-------|-----|------|
| Wall | `#654321` | Brand, primary surfaces, hero wood |
| Dark Brown | `#6B492B` | Hover / secondary wood |
| Moss | `#6E5E2C` | Live accents, primary CTAs |
| Sand | warm parchment | Page atmosphere |

Fonts: **Fraunces** (display) + **Karla** (UI)

---

## What shipped

### Public
- Premium **landing** with sticky header, Login / Sign up CTAs
- **Animated wooden bookshelf** (two shelves, falling books with bounce, gloss, dust, stacked accents)
- Sections: Browse · Promo · How it works · About / privacy · Final CTA · Footer

### Auth
- Elite **split-panel Login & Signup** (bookshelf visual + form)
- Credentials auth, bcrypt hashing, session includes `id` / name / email
- Soft-deleted accounts (`deletedAt`) cannot log in

### App (post-login)
- **App nav:** Dashboard · Messages · Books · Hub · Settings · Logout + **notification bell**
- **`/home`** - Blood / NGO / Book Selling hub cards
- **`/books`** - Buy/Sell wizard (schools from config, address private)
- **`/books/feed`** - Active listings; **Contact** opens chat after view log
- **`/dashboard`** - Premium hero + stats (views/contacts) + people list + Message
- **`/messages`** - Thread list + bubbles; **5s polling** (swap to websockets later)
- **`/settings`** - Edit name/phone/address; soft-delete account
- Privacy flag: `REVEAL_CONTACT_IN_LIST = false` in `src/lib/config.ts`

### Data (Prisma)
`User` · `Listing` · `ListingView` · `Message`  
SQLite file: `prisma/dev.db` - swap `DATABASE_URL` for Postgres later.

---

## Core user flow

1. Land on `/` → Sign up / Login  
2. Dashboard → create book listing → appear on feed  
3. Another user **Contact** → chat thread + owner gets **unread badge**  
4. Owner sees accurate **views / contacts** on dashboard  

---

## Run locally

```bash
npm install
npx prisma migrate dev
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)  
Env: `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET` (see `.env`)

---

## Pre-launch notes

1. Replace placeholder **school names** in `MALIR_CANTT_SCHOOLS`
2. Decide **hard-delete** vs keep soft-delete before real users
3. Keep `REVEAL_CONTACT_IN_LIST` false unless legal/UX sign-off
4. Replace message polling with websockets/Pusher if usage grows
5. No AI/LLM calls in this codebase (by design)

---

*Finalized as the Phase 1-2 foundation: landing, auth, books, chat, dashboard, notifications.*
