# Developing SalonFlow into a Modern Luxury Website

This document analyzes the current SalonFlow codebase and describes how to grow it into a finished modern luxury website: editorial, quiet, and built around booking. It is written against the code as it exists today, not a generic salon template.

---

## 1. What the project already is

SalonFlow is a full-stack salon product, not only a marketing page.

| Layer | Stack | Role |
|---|---|---|
| Public site | Next.js 14 App Router, TypeScript, Tailwind CSS, Framer Motion | Brand website and booking flow |
| Admin | Same Next.js app, JWT cookie + `middleware.ts` | Operations: appointments, staff, services, settings |
| API | Java 21, Spring Boot 3, Spring Security | Catalog, availability, bookings, auth |
| Data | PostgreSQL 16, Flyway | Schema, seed data, double-booking protection |

Public routes already exist:

- `/` editorial homepage
- `/about` experience story
- `/services` filterable menu
- `/journal` care notes
- `/contact` visit details
- `/book` five-step reservation
- `/booking/[reference]` status and cancellation
- `/admin` operations portal

The booking engine is the product. Luxury is the presentation layer on top of live catalog, staff, hours, and real-time slots.

---

## 2. What already feels luxury

The visual system is already an editorial salon, not a generic dashboard theme. Keep it and refine it. Do not replace it with a brighter “spa template.”

### Palette

Defined in `frontend/tailwind.config.ts` and `frontend/src/app/globals.css`:

| Token | Hex | Use |
|---|---|---|
| Ivory | `#F5F0E8` | Page ground |
| Surface | `#FFFCF7` | Cards, header after scroll |
| Beige / Sand | `#ECE4D8` / `#DED4C6` | Frames, hairlines |
| Espresso | `#241A19` | Type and dark bands |
| Burgundy | `#632C36` | Primary action |
| Gold | `#B59A6A` | Labels, rules, accents |
| Rose | `#C6A29A` | Soft secondary type |
| Warm grey | `#82766F` | Body secondary copy |

Luxury here comes from restraint: one strong button color, gold used as a line or label, large empty space, and almost no drop shadows (`shadow-subtle`, `shadow-card` only).

### Type

Loaded in `frontend/src/app/layout.tsx`:

- **Cormorant Garamond** for headlines (`font-serif`, light weight, tight leading).
- **Manrope** for UI and body (`font-sans`, weights 300–600).

Utility classes in `globals.css` set the editorial voice:

- `.editorial-label` — 11px, uppercase, `0.22em` tracking, warm grey.
- `.display-hero` — `clamp(2.75rem, 6vw, 5.25rem)`, line-height `1.02`.
- `.display-section` — `clamp(2rem, 4vw, 3.5rem)`.
- `.editorial-underline` — hairline that draws in from the right on hover.

Buttons are rectangular, uppercase, widely tracked. Rounded pills appear only in `RitualFinder`. That contrast is intentional: the finder is a tool, the rest of the site is a magazine.

### Motion system

Two component files carry the entire luxury motion language. Reuse them. Do not add a second animation library.

`frontend/src/components/motion/EditorialMotion.tsx`

| Component | Effect | When to use |
|---|---|---|
| `ScrollProgressBar` | 2px gold bar | Every public page via `PublicShell` |
| `HairlineReveal` | Scale-X hairline | Section dividers |
| `EditorialReveal` | Fade + 20px rise | Paragraphs, CTAs |
| `EditorialLineReveal` | Clip-up line | Headlines |
| `WordReveal` | Word-by-word rise | One hero headline only |
| `ImageMaskReveal` | Vertical clip-path open | Photographs |
| `ScrollScaleFrame` | Image scale 1.08 → 1 | Large stills |
| `ParallaxFrame` | ±offset on scroll | Full-bleed heroes |

`frontend/src/components/motion/Luxe.tsx`

| Component | Effect |
|---|---|
| `IntroCurtain` | Once-per-session burgundy curtain with the salon name |
| `CursorHalo` | Fine-pointer gold ring, larger over links |
| `KineticType` | Oversized opposing scroll lines |
| `VisitJourney` | Horizontal pinned story on desktop, stacked cards on mobile |
| `RitualFinder` | Category and duration chips that filter live services |

Every motion component checks `prefers-reduced-motion` and falls back to static content. That rule stays mandatory.

### Homepage structure (the pattern to copy)

`frontend/src/app/page.tsx` is already a luxury page architecture:

1. Cinematic hero with live salon name, address, and phone from settings.
2. Marquee of brand phrases.
3. Kinetic type band.
4. Sticky split philosophy (copy sticks, images scroll).
5. Signature menu: numbered index on the left, sticky preview on the right.
6. Ritual finder tied to real services.
7. Artist dossier from staff records.
8. Horizontal “how a visit unfolds.”
9. Full-bleed sanctuary.
10. Beauty archive lightbox.
11. Burgundy reservation close.

New marketing pages should follow this rhythm: numbered editorial label, one serif headline, short warm-grey paragraph, one image, one action.

### Shell

`PublicShell` wraps every public page with the gold progress bar, cursor halo, fixed header, and footer. The header is transparent over the homepage hero and becomes ivory with blur after 36px of scroll. The book action is always visible, including on mobile as a short “Book” button. That is the correct luxury conversion pattern: the reservation is never buried.

---

## 3. What is still a prototype, not a finished luxury site

These are the gaps that keep the site from feeling like a house brand such as Aesop, Oribe, or a private atelier.

### Content is split between the database and the source code

Live from the API (`salon_settings`, `services`, `staff_members`):

- Salon name, tagline, description, phone, email, address, social links, currency, hours, holidays.
- Service name, price, duration, image, featured flag, category.
- Staff name, specialty, bio, avatar, linked services.

Hardcoded in React:

- Homepage hero, philosophy, and sanctuary photographs (`HERO_IMAGE`, `PHILOSOPHY_IMAGE`, `SANCTUARY_IMAGE`).
- The beauty archive (`ARCHIVE_IMAGES`).
- Journal articles (`EDITORIAL_GUIDES` in `journal/page.tsx`).
- Visit-journey steps inside `Luxe.tsx`.
- Navigation labels in `SiteHeader.tsx`.
- Page metadata title in `layout.tsx` (“SalonFlow — The Art of Feeling Beautiful”), which does not follow `salonName`.

A modern luxury site lets the salon change words and pictures without a deploy. The operational data already can. The brand imagery cannot.

### The homepage is a client component

`page.tsx` starts with `"use client"` and fetches services, staff, and settings in `useEffect`. Consequences:

- The first paint is a skeleton, then content pops in.
- Search engines and link previews do not see the menu, artists, or address in the initial HTML.
- The hero photograph cannot use server `priority` loading as effectively as a server-rendered page.

Luxury sites should feel immediate. The editorial shell (hero copy, images, journal) belongs on the server. Only the interactive pieces (menu hover preview, ritual finder, booking calendar, mobile drawer) need the client.

### Images are locked to Unsplash

`frontend/next.config.mjs` allows only `images.unsplash.com`. Staff and service `imageUrl` values from the database will fail Next/Image optimization if they point anywhere else (a salon’s own CDN, S3, Cloudinary). Stock photography also breaks the “private atelier” feeling the moment two salons share the same frames.

### One visual identity, one salon

Colors, fonts, and section order are compiled into Tailwind and components. `salon_settings` can rename the business but cannot retheme it. That is correct for a single flagship. It is not yet a platform for many luxury brands.

### Journal has no article pages

The journal renders three static cards. There is no `/journal/[slug]`, no author, no publish date, and no admin editor. Luxury brands use the journal as proof of taste. A list with no destination reads as filler.

### Booking is strong; the path into it is generic

`/book` is a guided flow (service → specialist and date → time → guest → review) with idempotency keys and database exclusion constraints so two guests cannot take the same stylist at once. The public links into it are still blunt: most artist cards go to `/book` without `staffId`, and the homepage hero does not carry a preselected ritual.

### Admin does not match the public brand

The public site is editorial. The admin is an operations console. That split is right. What is missing is a place inside admin to manage the brand surface: hero, archive, journal, and philosophy copy. Today those changes require a developer.

---

## 4. Design principles for the next stage

Use these as review criteria for every new page.

1. **One idea per screen.** A section gets one headline, one photograph, one action. If a section needs a second button, it is two sections.
2. **Numbers as navigation.** `01 · Brand Philosophy` already teaches the eye where it is. Continue the sequence on About, Services, and Journal.
3. **Gold is a whisper.** Use it for labels, 1px rules, and the scroll bar. Never for large fills. Burgundy remains the only filled action.
4. **Photography is the luxury.** Full-bleed, warm, slightly dark, people in motion or empty rooms. Avoid icons as decoration. Lucide icons stay at 14–16px and only next to time, arrows, or menu.
5. **Type does the spacing.** Large serif headlines, 11px tracked labels, 16px warm-grey body. Do not add a third font.
6. **Motion is slow and once.** Ease `[0.22, 1, 0.36, 1]`, durations around 0.6–0.85s, `viewport.once`. No looping attention-grabbers except the marquee, and that marquee stops under reduced motion.
7. **The book button is sacred.** Every public template keeps a visible path to `/book`, and deep links pass `serviceId` or `staffId` when the context is known.
8. **Empty states stay quiet.** The homepage already says “Our service menu is currently being curated.” Match that tone. No illustration mascots, no red error banners on the public site.
9. **Real data over stock copy.** If settings, services, or staff are empty, show the quiet empty state. Do not invent a second fake menu beside the database.

---

## 5. Target information architecture

```text
Public (luxury)
├── /                      Flagship editorial home (server-rendered shell)
├── /about                 The house: story, rooms, principles
├── /services              Menu index, filter by category
├── /services/[slug]       One ritual: story, duration, price, artists, reserve
├── /artists/[id]          One specialist: portrait, bio, rituals, reserve
├── /journal               Index
├── /journal/[slug]        Long-form note
├── /contact               Hours, map, arrival notes
├── /book                  Guided reservation (already built)
└── /booking/[reference]   Status and cancellation (already built)

Private (operations, stays utilitarian)
├── /admin                 Metrics
├── /admin/appointments
├── /admin/services
├── /admin/staff
├── /admin/customers
├── /admin/journal         New: editorial posts
├── /admin/brand           New: hero, archive, philosophy, SEO
└── /admin/settings        Hours, holidays, contact (already built)
```

Service and artist detail pages are the highest-value missing surfaces. Luxury guests decide on a person and a ritual, then book that exact pair.

---

## 6. Development plan

Work in this order. Each phase is shippable on its own.

### Phase 1 — Make the flagship feel instant

**Goal:** the homepage and journal render real content in the first HTML response.

1. Split `app/page.tsx`.
   - A server component loads `getServices`, `getStaff`, and `getSettings` (move the fetchers in `lib/api.ts` so they can run on the server, not only in the browser).
   - Pass the data into small client islands: signature-menu preview, `RitualFinder`, mobile header, intro curtain.
2. Set `generateMetadata` from `salonName` and `tagline` so the browser tab and social cards match the salon.
3. Add Open Graph images per route. A single warm crop of the hero is enough.
4. Keep skeletons only for client islands. The hero headline and address should be in the HTML.

**Done when:** view-source on `/` contains the salon name, featured service names, and artist names before any JavaScript runs.

### Phase 2 — Put brand media in the database

**Goal:** a salon can change photographs and journal stories from admin.

Add a Flyway migration (next number after `V7__currency_setting.sql`):

```text
brand_assets
  id, slot (HERO, PHILOSOPHY, PHILOSOPHY_DETAIL, SANCTUARY),
  image_url, alt_text, caption, display_order

journal_posts
  id, slug unique, category, title, excerpt, body,
  image_url, alt_text, published, published_at

optional columns on salon_settings
  hero_kicker, hero_headline, hero_subcopy
  philosophy_headline, philosophy_points_json
```

Backend:

- Public read endpoints next to the existing catalog endpoints in `PublicController`.
- Admin write endpoints behind the existing JWT filter, same pattern as services.
- Validate image URLs and alt text. Alt text is part of the luxury standard, not an afterthought.

Frontend:

- Replace `HERO_IMAGE` and `ARCHIVE_IMAGES` constants with API data.
- Fall back to the current Unsplash URLs only when the table is empty, so local development still looks complete.
- Expand `images.remotePatterns` to the salon’s media host (or proxy uploads through the backend).

Admin:

- A “Brand” screen: four image slots, headlines, three philosophy lines.
- A “Journal” screen: draft / publish, slug, image, excerpt. Public `/journal` reads published posts only.
- Add `/journal/[slug]` using the same grid as the current journal cards: image mask, editorial label, serif title, long body in a narrow measure (`max-w-2xl`).

**Done when:** changing the hero image in admin changes `/` after refresh, with no frontend deploy.

### Phase 3 — Ritual and artist pages

**Goal:** every menu row and every portrait is a destination, not only a link to `/book`.

`/services/[slug]`

- Server-rendered.
- Category label, name, price, duration, description, image.
- Artists whose `serviceIds` include this service.
- Primary action: `/book?serviceId=`.
- Related rituals in the same category, three at most.

`/artists/[id]`

- Portrait, specialty, bio, linked rituals.
- Primary action: `/book?staffId=` (and `serviceId` when the guest arrived from a ritual).
- Update homepage artist cards. They currently link to `/book` for everyone. Point the name to the profile and keep “Reserve with …” as the booking link with the staff id.

Services index (`/services/page.tsx`) stays the filterable menu. Add the same hover-preview pattern from the homepage if the list is long. Do not invent a new card style. `ServiceCard` should match the numbered index: number, category in gold, serif name, duration, price, reserve.

**Done when:** a guest can land on a ritual from search, see who performs it, and arrive in the booking flow with that ritual already selected.

### Phase 4 — Finish the visit story

These are smaller, high-feel upgrades. Do them after Phases 1–3.

| Surface | Change |
|---|---|
| Contact | Render `openingHours` and `holidays` from settings as a quiet weekly table. Add a static map link from `address`. Keep the form if one exists; if messages are not stored, do not pretend they are. |
| About | Pull philosophy points from settings. One room photograph, three principles, one reserve link. |
| Header | Drive labels from a small nav config so “The Experience / Services / Our Artists / Journal / Contact” can be renamed per salon without editing `SiteHeader.tsx`. |
| Intro curtain | Keep it once per session (`sessionStorage` key `intro`). Do not show it on `/book`. Booking should open directly. |
| Cursor halo | Keep it behind `(pointer: fine)` and reduced-motion checks. Do not show a custom cursor on touch devices. |
| Footer | Hours, address, Instagram, and a repeated book link. Match the header wordmark: serif, tracked, gold period. |
| Booking | Style steps with the same editorial label (`01 · Ritual`) so the flow feels like the homepage, not a separate app. Keep the calendar logic in `BookingCalendar.tsx`. |
| Confirmation | `/booking/[reference]` should read like a printed card: reference in mono, service, artist, date, status via `StatusBadge`, cancel only inside the existing two-hour rule. |

### Phase 5 — Performance and craft

Luxury sites are fast. Slow motion feels cheap.

- Serve images through `next/image` with explicit `sizes`. Hero: `priority`. Below-fold archive: default lazy.
- Limit Framer Motion on the homepage. `WordReveal` on one headline. `ImageMaskReveal` on photographs. Do not wrap every paragraph.
- Self-host or keep `next/font` (already used). Do not add Adobe Fonts render-blocking CSS.
- Add `app/sitemap.ts` and `app/robots.ts` listing `/`, `/about`, `/services`, service slugs, `/journal`, post slugs, `/contact`. Exclude `/admin` and `/book`.
- Add JSON-LD `BeautySalon` (name, address, telephone, opening hours) and `Service` offers from the catalog. This is how a luxury local business shows up in search.
- Lighthouse targets for `/`: LCP under 2.5s on a mid-range phone, CLS under 0.1. The intro curtain must not shift layout; it is `fixed` and already is. Do not make it block the hero’s image request.

### Phase 6 — Only if this becomes more than one salon

Do not start here. The current schema is one `salon_settings` row and one admin role. Multi-brand work means:

- `salon_id` on services, staff, appointments, journal, and brand assets.
- Theme tokens stored as data (burgundy, gold, ivory) and applied as CSS variables on `:root`, with Tailwind reading those variables.
- A subdomain or path per salon (`atelier.example.com`).
- Separate admin users per salon. `ROLE_ADMIN` is global today.

Until a second salon is a real requirement, hardcoded tokens in `tailwind.config.ts` are an advantage: the brand cannot drift by accident.

---

## 7. Page recipe (copy this when adding a screen)

```tsx
// Server component. No "use client" unless the section is interactive.
<PublicShell>
  <section className="border-b border-sand bg-surface">
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <span className="editorial-label">01 · Section name</span>
      <h1 className="display-section mt-3 font-serif text-espresso">{title}</h1>
      <p className="mt-4 max-w-2xl text-base text-warmgrey">{dek}</p>
    </div>
  </section>

  <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
    {/* image in ImageMaskReveal + ScrollScaleFrame, border border-sand */}
    {/* one burgundy or editorial-underline action */}
  </section>
</PublicShell>
```

Rules inside that recipe:

- Page width is `max-w-7xl`. Reading width is `max-w-2xl` or `max-w-lg`.
- Vertical rhythm is `py-16` on small screens and `lg:py-24` or `lg:py-28` on large screens.
- Dividers are `border-sand`, 1px. Do not use cards with heavy shadows on the public site.
- Interactive islands import from `EditorialMotion` and `Luxe`. New motion, if truly needed, goes in those files and includes a reduced-motion branch.
- Links to booking always include the ids you already know.

---

## 8. What not to add

These changes would make the site look more “modern” and less luxury:

- Gradient meshes, glassmorphism, neon, or a second accent color.
- Carousels that autoplay testimonials.
- Stock icon grids (“why choose us” with eight identical tiles).
- A chatbot on the homepage. The ritual finder already helps guests choose.
- Rounded-everything. The square editorial frame is the brand. Pills stay inside the finder.
- Replacing Cormorant or Manrope with a trendy display font.
- Client-side fetching for content that does not change per click.
- A page builder with arbitrary layouts. Fixed section types (hero, split story, menu index, artist grid, archive, burgundy close) keep every salon looking considered.

---

## 9. Suggested first sprint (about one week)

| Day | Work | Files |
|---|---|---|
| 1 | Server-render home data and metadata | `app/page.tsx`, `lib/api.ts`, `app/layout.tsx` |
| 2 | Brand asset + journal tables and public/admin APIs | `db/migration/V8__*.sql`, `PublicController`, `AdminController` |
| 3 | Admin brand and journal screens, same shell as services admin | `app/admin/brand`, `app/admin/journal` |
| 4 | `/journal/[slug]` and homepage wired to brand assets | `app/journal/[slug]/page.tsx`, `page.tsx` |
| 5 | `/services/[slug]` and staff deep links | `app/services/[slug]/page.tsx`, artist links on home |
| 6 | Sitemap, JSON-LD, image host config, pass typecheck and the existing Maven tests | `app/sitemap.ts`, `next.config.mjs` |

Do not restyle the booking engine in this sprint. It already protects concurrency with a PostgreSQL exclusion constraint and idempotency keys. Visual alignment can follow once the marketing pages are real destinations.

---

## 10. Definition of done for “modern luxury”

The public site is finished when all of the following are true:

- The salon name, headlines, hours, and photography come from data, with a quiet fallback.
- Home, about, services, a ritual page, an artist page, journal, and a journal article share one type system, one palette, and one motion system.
- Every ritual and artist can be reserved without the guest re-selecting them.
- The first HTML response contains the words a guest and a search engine should see.
- Reduced motion, keyboard focus (`outline` burgundy in `globals.css`), and alt text still work.
- Admin can publish a journal note and swap the hero without a code change.
- `/book` and `/booking/[reference]` still enforce the existing security rules: rate limits, no public PII on lookup, two-hour cancellation cutoff, no double booking.

The backend does not need to become a different product. The luxury website is the public face of the catalog and calendar that are already there.

---

## Design Reference Library & Motion Restraint

- **Scroll effects (`scrolltide.co`):** Cinematic transitions, scroll-triggered reveals, subtle parallax, and section-to-section storytelling.
- **Navbar (`navbar.gallery`):** Premium navigation layouts, transparent-to-solid header transitions, and an elegant mobile menu.
- **Footer (`footer.design`):** Rich editorial footer with multiple columns, salon details, live hours, oversized wordmark, and booking CTA.
- **CTA (`cta.gallery`):** Distinctive booking calls to action, oversized typography, and strong visual composition.
- **Hero (`supahero.io`):** Full-screen campaign imagery, dramatic typography, and layered compositions.
- **3D accents (`3dicons.co`):** One or two tasteful, carefully placed 3D decorative elements—never random icons scattered across the page.
- **Guiding Principle:** Make the homepage memorable through photography, typography, scroll storytelling, and one or two carefully selected 3D moments. Do not make every section move; luxury design needs restraint as much as visual impact.
