# icandonate — Project Summary

**Product:** Verified local used-book sharing (Pakistan · Karachi-wide institutions)  
**Tagline:** Sharing is Caring. Verified. Trusted. Local.  
**Hero:** Give books a second life.  
**Live:** https://icandonate.com  
**Repo:** https://github.com/LoopVerses/icandonate  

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

**Assets:**
- Logo: `public/images/Logo_icandonate_main.png` (+ light `logo_light.png` on dark panels)
- Favicon: white logo `public/images/logo_light.png`
- No `.com` suffix on logo / headlines

---

## Public site (marketing)

| Route | Purpose |
|-------|---------|
| `/` | Landing: hero → listings portal → FAQ → CTA (mid sections gated off) |
| `/login` | Sign in — honors `?next=` deep link after auth |
| `/signup` | Register — honors `?next=` (e.g. share links) |
| `/share/[id]` | Public share entry → login/signup gate → listings View |
| `/request-school` | Legacy school-add request form |
| `/future-plans` | Interactive roadmap menu |
| `/support-us` | Support copy + bank transfer |
| `/feedback` | Feedback → `icandonatecom@gmail.com` |

---

## Auth (end-to-end)

1. **Signup** — name, email, Pakistan phone, password  
2. **Email verify** — token link (Resend if key set)  
3. **Login blocked** until verified (Credentials); Google auto-verified  
4. **`?next=`** preserved through signup/login/Google so share deep links resume  

---

## App (after login)

**Layout:** `AppNav` — Dashboard · Listings · Messages · Support · Feedback · Future Plans  

| Route | Purpose |
|-------|---------|
| `/dashboard` | Stats + your listings |
| `/listings` | Feed + **institution filters** + **View / Share** on cards |
| `/books` | Create listing — same institution cascade |
| `/messages` | Threads + chat |
| `/settings` | Profile + contact priority |
| `/admin/schools` | Admin approve/reject pending institutions |

### Institution cascade (filters + new listing)

City = **Karachi** (fixed) → **Type** (School / College / University / Institute / Other·Home) → **Institution** (label `Name — Area`, from DB) → **Class** only when Type = School.

- **Other / Home:** no institution, no class  
- Component: `InstitutionCascade`  
- Data: `School.type` = `SCHOOL | COLLEGE | UNIVERSITY | INSTITUTE` + `areaId`  
- Seed: `prisma/data/karachi-institutions.json` + areas JSON · `npm run db:seed`  
- User can still submit missing institutions (with area) for admin approval  

### View & Share

- **View** — full-detail popup on listing card  
- **Share** — copies `https://icandonate.com/share/<id>`  
- Guest opens share → signup/login → returns to `/listings?view=<id>` with View open  

### Contact reveal

Owner settings control email/phone reveal; Message always available.

---

## Data model (Prisma → Supabase)

| Model | Role |
|-------|------|
| **User** | Auth, `isAdmin`, soft delete |
| **Area** | Karachi localities (~500+ seeded) |
| **School** | Institution branch: `type`, `areaId`, status PENDING/APPROVED/REJECTED |
| **Listing** | `city` default Karachi; `school` display string; optional `schoolId`; `grade` for schools |
| **ListingView** / **Message** / **SchoolRequest** | As before |

**RLS:** Area + School locked for anon/authenticated; app uses Prisma URL.

---

## API map (key)

| Endpoint | Role |
|----------|------|
| `/api/areas` | Active areas |
| `/api/schools?type=` | Approved institutions by type (+ area in label) |
| `/api/listings` | Filter: `institutionType`, `schoolId`, `grade`, `price` · create with city Karachi |
| `/api/listings/[id]` | GET single (View deep link) · PATCH/DELETE owner |
| `/api/admin/schools` | Admin queue |

---

## Run locally

```bash
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

---

## Still open / next

1. Final Instagram URL  
2. Verify icandonate.com on Resend  
3. Soft-delete policy  
4. Message polling → websockets if needed  
5. Expand institution seed list as more campuses confirmed  

---

*Updated 17 Jul 2026 — Karachi institution cascade (type → branch+area → school class), View/Share deep links, white logo favicon, institutions seed (~110 branches).*
