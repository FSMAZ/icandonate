# icandonate - Project Summary (End to End)

**Product:** Verified Social Assistance Platform (Karachi-first)  
**Was:** Book marketplace → **Now:** scalable assistance platform (Books is one module)  
**Live modules:** Book donation & selling · Education fee assistance · Medical assistance · Volunteer · Messaging  
**Tagline:** Sharing is Caring. Verified. Trusted. Local.  
**Hero:** Help that is verified first.  
**Live:** https://icandonate.com · https://www.icandonate.com  
**Repo:** https://github.com/LoopVerses/icandonate  

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma + Supabase Postgres · next-auth (Credentials + Google) · Zod + React Hook Form · Resend (optional email) · Google Analytics (`G-VTHPNT52J4`) · deploy on Vercel  

**Design system:** Warm wall/moss/sand tokens with light + dark modes (`html.dark`), AA focus/contrast, skip link, motion (respects `prefers-reduced-motion`), loading skeletons, empty/error/success state panels.

**No AI/LLM** in this product (by design).

---

## 0. Platform architecture (why this design)

Books are **one module**. Education and Medical are **new modules**. Future types (Scholarship, Food, Disaster Relief, Uniform, Wheelchair, …) plug into the same core - **no engine rewrite**.

```
Core Platform
│
├── Book Donation          ← module (legacy Listing; BOOK plugin)
├── Book Selling           ← module (same)
├── Education Fee Assistance
├── Medical Assistance
├── Future: Scholarship / Food / Disaster / Uniform / Wheelchair …
├── Volunteer
├── Messaging
├── Verification Engine    ← shared (type-agnostic)
├── Campaign Engine        ← shared
├── Donation Engine        ← shared
├── Payment Engine         ← shared
├── Notification Engine    ← shared
└── Admin Platform         ← shared
```

**Invariant:** business logic in shared engines must **not** depend on `CampaignType`. Type-specific behaviour lives only in an `AssistanceTypeDefinition` plugin (`src/modules/shared/domain/plugin.ts`), registered in `src/modules/shared/registry.ts`.

**Adding a new type (e.g. Uniform Assistance):**

1. Prisma `CampaignType` enum + migration  
2. `CampaignCategory` seed  
3. Plugin (`createSchema`, `toCreateInput`, docs, FAQ, checklist, disbursement hooks)  
4. One line in the registry  
5. Thin UI pages under `/assist/...`  

Documented in [`ADDING_ASSISTANCE_TYPE.md`](ADDING_ASSISTANCE_TYPE.md).

**Why this is best**

| Benefit | Meaning |
|---------|---------|
| **No duplicate engines** | Auth, verification, campaign, donation, payment, notifications, messaging, admin stay once |
| **Unlimited future types** | New `CampaignType` + plugin - not a fork of the product |
| **Configuration-driven** | Forms, checklists, FAQ, payee copy, disbursement UI come from the plugin |
| **Enterprise-ready** | Clear module boundaries; engines stay stable as product surface grows |
| **Client-speed** | “Add Scholarship” = days of form/config work, not months of rewrite |

---

## 1. What the product does

**Assistance hub** (`/assist`): choose Books, Fee, or Medical (more types via plugins later).

- **Books:** Marketplace module - buy/sell/donate used books scoped to verified institutions; listings, share links, messaging (`usesCampaignEngine: false` until migrated).
- **Fee / Medical:** Campaign modules - request → verify → publish → donate → disburse to institution → receipt closes campaign. Same engines; different plugins.
- **Volunteer / Institutions:** Intake + school approve queue; linked from the unified admin hub.

Core promise: **verify first, then help** - one trusted process across all assistance types.

---

## 2. Brand & design

| Token | Hex | Role |
|-------|-----|------|
| Wall | `#654321` | Brand, primary CTA |
| Brown | `#6B492B` | Secondary / hover |
| Moss | `#6E5E2C` | Accents / success CTAs (classic brand) |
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

**UI language:** Product copy is **English** (even when ops chat is Urdu/Roman).

---

## 3. User journeys (end to end)

### A. Sign up → verified account

1. `/signup` - name, email, Pakistan phone, password (`?next=` preserved for deep links).  
2. Email verification token (Resend if `RESEND_API_KEY` set).  
3. Credentials login blocked until verified; Google users are auto-verified.  
4. After auth, redirect to `?next=` or app home.

### B. Create a book listing (`/books`)

Multi-step form:

1. **Buy / Sell**  
2. **Place** - institution cascade (see §5)  
3. **Books** - subjects, detail, condition (sell), price  
4. **Meetup** - school / pickup / deliver + notes  
5. **Contact** - phone prefilled from profile  

Listing is stored with `city = Karachi`, optional `schoolId` → `School`, and `grade` when type is School.

### C. Browse & match (`/listings`)

1. Same cascade filters: Town → Area → Type → (College: Gov/Private) → Institution → Class (schools).  
2. Optional price filter.  
3. Card actions: **View** (detail modal), **Share** (`/share/<id>`), **Contact** / Message.  
4. Owner contact reveal respects `contactPriority` (message only / show email / show phone).

### D. Share link (guest → member)

1. Guest opens `https://icandonate.com/share/<id>`.  
2. Signup/login gate with `?next=` back to listings View.  
3. Returns to `/listings?view=<id>` with the listing open.

### E. Messages

Listing-scoped threads (`/messages`): sender/receiver, read flags, poll-based refresh (no websockets yet).

### F. Volunteer

Public `/volunteer` form (area via dropdown) → `VolunteerInterest` → admin `/admin/volunteers`.

### G. Admin

- `/admin/schools` - approve/reject user-submitted institutions  
- `/admin/volunteers` - triage volunteer leads  

---

## 4. Public site (marketing)

| Route | Purpose |
|-------|---------|
| `/` | Landing: hero → listings portal → FAQ → CTA |
| `/login` · `/signup` | Auth; honor `?next=` |
| `/share/[id]` | Public share entry + OG image |
| `/volunteer` | Volunteer interest form |
| `/request-school` | Legacy school-add request |
| `/future-plans` | Interactive roadmap |
| `/support-us` | Support + bank transfer |
| `/feedback` | Feedback → `icandonatecom@gmail.com` |

---

## 5. Institution cascade (core feature)

**Component:** `src/components/InstitutionCascade.tsx`  
**Used on:** `/books` (form) and `/listings` (filters)

### Flow

```
City = Karachi (fixed, read-only)
    → Town / zone (Korangi, Gulshan, Orangi, …)   ← "Karachi" is NOT a town
        → Area (locality inside that town)
            → Type: School | College | University | Institute | Other/Home
                → [College only] Ownership: Government | Private
                    → Institution dropdown
                        → [School only] Class / grade
                        → Readonly code when present (BSEK / GCOL / PCOL / HEC)
```

### Behaviour by type

| Type | Area required? | Extra filter | Institution source |
|------|----------------|--------------|--------------------|
| **School** | Yes | - | BSEK-coded schools in that area (deduped) |
| **College** | Yes | **Government / Private** | Affiliated college lists (gov + private) |
| **University** | Optional for list | - | **City-wide** HEC Karachi list |
| **Institute** | Yes | - | Seeded / user-submitted |
| **Other / Home** | - | - | No institution / grade |

### Deduping (schools)

`src/lib/school-dedupe.ts` collapses Boys/Girls dual codes and fuzzy near-duplicates (typos, word order, locality suffix) so the dropdown stays clean. Brand branches (e.g. Beaconhouse per area) stay separate.

### User-submitted institutions

If missing: “Can’t find yours? Add it” → `POST /api/schools` as `PENDING` → admin approve. Colleges can carry `ownership`. Daily cap on pending submissions.

---

## 6. Institution data (seeded registries)

Approximate **seed file** sizes (source of truth under `prisma/data/`):

| Dataset | File | Count | Codes | Notes |
|---------|------|------:|-------|-------|
| Areas | `karachi-areas.json` | ~900+ | - | `name` + `district` + `town`; town ≠ city |
| Schools (BSEK) | `bsek-schools.json` | ~6,700+ | BSEK / board codes | Built from Excel via Python |
| Gov colleges | `gov-colleges.json` | **181** | `GCOL-###` | Area-mapped, ownership `GOVERNMENT` |
| Private colleges | `private-colleges.json` | **173** | `PCOL-###` | Area-mapped, ownership `PRIVATE` (1 duplicate skipped) |
| Universities (Karachi) | `hec-universities.json` | **59** | `HEC-###` | From HEC recognised list, `City=Karachi` |
| HEC full (reference) | `hec-universities-all.json` | **279** | - | National list; not all seeded (app is Karachi-only) |
| Brand branches | `karachi-institutions.json` | ~110 branches | - | Legacy/brand campuses |

**Live DB** (after migrate + seed) is on the order of **~10k+** approved institutions across types (schools dominate). Exact counts change with remaps/dedupes.

### Build / seed commands

```bash
# Rebuild JSON from raw sources
npm run db:build-schools        # BSEK Excel → bsek-schools.json
npm run db:build-colleges       # gov + private raw → JSON
npm run db:build-universities   # HEC HTML scrape → hec-universities.json

# Apply schema + seed
npx prisma migrate deploy
npm run db:seed

# Colleges + universities only (skip full BSEK re-seed)
# PowerShell:
$env:SEED_COLLEGES_ONLY='1'; npx tsx prisma/seed.ts
```

### Python builders

| Script | Input → Output |
|--------|----------------|
| `scripts/build-all-schools.py` | Excel → `bsek-schools.json` |
| `scripts/build-gov-colleges.py` | `gov-colleges-raw.txt` → `gov-colleges.json` |
| `scripts/build-private-colleges.py` | `private-colleges-raw.txt` → `private-colleges.json` |
| `scripts/build-hec-universities.py` | HEC page HTML (`hec-recognised.html`) → `hec-universities.json` |
| `scripts/dedupe-campus-schools.ts` | DB cleanup for campus duplicates |

**HEC source:** https://www.hec.gov.pk/english/universities/Pages/recognised.aspx  
Parser reads SharePoint cards (`City='Karachi'`, Province, Sector, Discipline).

---

## 7. Data model (Prisma → Supabase)

| Model | Role |
|-------|------|
| **User** | Auth, `isAdmin`, soft delete (`deletedAt`), contact priority, primary area |
| **Area** | Karachi localities: `name`, `district`, `town`, `isActive` |
| **School** | Any institution branch: `type`, `ownership?`, `externalCode?`, `address`, `areaId`, PENDING/APPROVED/REJECTED |
| **Listing** | Buy/sell post; `city` default Karachi; `schoolId` → School; `grade` for schools |
| **ListingView** | Unique viewer per listing |
| **Message** | Listing-scoped chat |
| **SchoolRequest** | Legacy add-school form |
| **VolunteerInterest** | Volunteer applications |
| **Campaign** | Aggregate root: type/status enums, goal/raised, zakat/sadaqah, partial/anonymous/recurring, expiry |
| **CampaignCategory** | Enum-linked category catalog (`BOOK`, `EDUCATION_FEES`, `MEDICAL`, …) |
| **Beneficiary** · **Hospital** | Campaign parties (School institution reused for fees) |
| **Verification** · stages · attachments · activity logs | Universal verification engine (all campaign types) |
| **Donation** · **Payment** · **Receipt** | Partial/anonymous/recurring gifts; multi-gateway payments |
| **CampaignTimeline** · **CampaignUpdate** · **CampaignMedia** | History, public updates, media |
| **AuditLog** · **NotificationOutbox** | Audit trail + async notifications |

**CampaignType:** `BOOK` \| `EDUCATION_FEES` \| `MEDICAL` (Prisma enum - never hardcode).  
**CampaignStatus:** Draft → Pending Verification → Under Review → Approved/Rejected → Published → Funded/Completed/Cancelled/Expired.  
**Listing** remains the books marketplace model (`BOOK` plugin uses `usesCampaignEngine: false`).  
**School.ownership:** `GOVERNMENT` \| `PRIVATE` (colleges; universities may mirror HEC sector).  

**RLS:** All public tables have Row Level Security enabled with no anon/authenticated policies; PostgREST Data API is locked. App uses Prisma via `DATABASE_URL` / `DIRECT_URL` (bypasses RLS).

---

## 8. API map

| Endpoint | Role |
|----------|------|
| `/api/areas` | Towns + areas; `withSchools`; filters `town`, `type`, `ownership`; **excludes town “Karachi”** |
| `/api/schools` | GET approved institutions (`type`, `areaId`, `ownership`, `q`) · POST pending submit |
| `/api/listings` | Feed filters + create; `institutionType`, `ownership`, `schoolId`, `grade`, `price` |
| `/api/listings/[id]` | GET single · PATCH/DELETE owner |
| `/api/listings/[id]/view` | Record view |
| `/api/messages` · `/api/messages/[threadId]` | Threads / chat |
| `/api/me` · `/api/settings` | Profile |
| `/api/volunteer` | Volunteer submit |
| `/api/admin/schools` · `[id]` | Admin institution queue |
| `/api/admin/volunteers` · `[id]` | Admin volunteers |
| `/api/signup` · `/api/auth/*` | Auth + verify |
| `/api/feedback` | Feedback email |
| `/api/assist/cases` | Create/list campaigns (**plugin-driven**, no type switches) |
| `/api/assist/campaigns` | Public published campaigns |
| `/api/assist/campaigns/[id]/donate` · payments · share | Donation + payment + share |
| `/api/admin/assist/*` | Verification, checklist, disbursements, receipts, requests |
| `/api/webhooks/payments/[gateway]` | Provider webhooks → donation engine |

---

## 9. App routes (after login)

**Nav:** Dashboard · Assist · Books · Messages · Volunteer · Plans  

| Route | Purpose |
|-------|---------|
| `/dashboard` | Stats + your listings |
| `/assist` | Assistance type hub |
| `/assist/fee` · `/new` | Education fee campaigns + Zadqa-style multi-step request |
| `/assist/medical` · `/new` | Medical campaigns + multi-step patient request |
| `/assist/c/[slug]` | Premium campaign page (hero, story, verification, docs, timeline, gallery, updates, donors, progress, related, FAQ, share, donate) + OG/Twitter/JSON-LD |
| `/admin/disbursements` | Pay school + upload receipt → auto-complete |
| `/listings` | Book feed + filters + View / Share |
| `/books` | Create book listing wizard |
| `/messages` | Inbox / thread |
| `/settings` | Profile + contact priority |
| `/verification` | Public explainer: verification pipeline + Education fee & Medical modules |
| `/ops/login` | **Separate ops console login** (not linked from public site) |
| `/admin` | Ops dashboard (isolated shell, no AppNav) - requires admin session |
| `/admin/pending` · `/approved` · `/medical` · `/education` | Campaign lists |
| `/admin/requests/[id]` | Request workspace: Timeline, Documents, Verification, Payments, Receipts, Comments, History |
| `/admin/verification` | Verification queue → opens request Verification tab |
| `/admin/payments` · `/receipts` | Payment confirmation + receipts |
| `/admin/books` · `/hospitals` · `/schools` · `/donors` · `/beneficiaries` | Directories |
| `/admin/reports` · `/audit` | Reports + audit logs |
| `/admin/volunteers` · `/disbursements` | Volunteers + payouts (Dashboard shortcuts) |

### Shared engines & plugins (`src/modules/`)

| Layer | Path | Role |
|-------|------|------|
| Registry | `shared/registry.ts` | All `AssistanceTypeDefinition` plugins |
| Plugin contract | `shared/domain/plugin.ts` | Config hooks - engines call these only |
| Verification | `verification-engine/` + `verification/` | Universal stages; checklist via plugin |
| Campaign | `campaign/` + `shared/application/campaign-create-service` | Create/publish/public page |
| Donation | `donation-engine/` | Type-agnostic gifts |
| Payment | `payment/` | Bank, JazzCash, EasyPaisa, Stripe, PayFast |
| Notification | `notification/` | Outbox events |
| Admin | `admin/` | Stats, directories, request workspace |
| Modules | `books/adapter`, `fee-assistance/plugin`, `medical-assistance/plugin` | Type config only |

**Donation Engine:** one-time / recurring / anonymous / corporate · share · receipts + tax receipts · history · refunds · pending/failed · payment logs · webhooks.

See [`ADDING_ASSISTANCE_TYPE.md`](ADDING_ASSISTANCE_TYPE.md).

---

## 10. Auth (detail)

1. **Signup** - name, email, Pakistan phone, password  
2. **Email verify** - token link  
3. **Login blocked** until verified (Credentials); Google auto-verified  
4. **`?next=`** preserved through signup/login/Google for share deep links  

---

## 11. Run locally

```bash
npm install
npx prisma migrate deploy
npx prisma generate
npm run db:seed          # full seed (areas + BSEK + colleges + universities + brands)
npm run dev
```

**Env (`.env`):** `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, Google OAuth (optional), `RESEND_API_KEY` (optional).

**Heavy seed tip:** Prefer `DIRECT_URL` / low concurrency against Supabase pooler.

---

## 12. Deploy

- **Vercel** build: `node scripts/build-with-prisma.js` (`prisma generate` + `next build`)  
- Migrations: `prisma migrate deploy` against production DB  
- `scripts/` excluded from app `tsconfig` so seed helpers do not break Vercel typecheck  

---

## 13. Still open / next

1. Final Instagram URL on marketing  
2. Verify domain on Resend for production email  
3. Soft-delete policy polish  
4. Message polling to websockets if volume needs it  
5. Institutes registry (structured list beyond brand seed)  
6. Optional future modules via plugins: Scholarship, Food, Disaster Relief, Uniform, Wheelchair  
7. Optional: migrate Books Listing onto Campaign engine (`usesCampaignEngine: true`)  
8. Optional: unify School/Medical disbursement tables into one generic disbursement model  

---

## 14. Changelog snapshot

| When | What |
|------|------|
| Jul 2026 | Karachi areas + BSEK schools cascade; dedupe; English UI |
| Jul 2026 | School ownership; 181 gov + 173 private colleges; HEC universities |
| Jul 2026 | **Assistance platform:** CampaignType plugins, Fee + Medical modules |
| Jul 2026 | Universal verification engine; donation/payment engines; admin shell |
| Jul 2026 | Premium public campaign pages; design system (light/dark) |
| Jul 2026 | Config-driven architecture - engines type-agnostic; see `ADDING_ASSISTANCE_TYPE.md` |

---

*Updated 26 Jul 2026 - Verified Social Assistance Platform: plugin registry + shared engines; Books / Education / Medical modules; unlimited future CampaignTypes without core rewrite.*

