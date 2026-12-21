# Ramen Dealers South

## Original request and approval
User (Russian): «ты можешь написать сайт по макету из фигма?» Approved «Ramen Dealers South — сайт по макету». Continue approved MVP as requested «продолжим».
Visual source: private image artifact d0ba9f0f-c47b-43b9-bf0e-016073584267, desktop/mobile Japanese noodle manufacturer concept.

## MVP scope
- Russian responsive landing, black/red/white, serif headings, Japanese motifs, ramen photography, section navigation.
- Product catalog: ramen, udon, soba, egg noodles; business request per product.
- Lead form: name, company, phone, email, business type, comment. Consent required. Mongo persistence.
- Managed owner email notifications, sender Ramen Dealers. OWNER_EMAIL defaults to approved admin address (already configured).
- Clerk managed email + Google authentication. Admin self-registers with verified ADMIN_EMAIL. No owner password seeded.
- Private admin lead list/statuses: new, in_progress, closed. Backend authorization; Users role management per managed auth recipe.
- Animations, mobile hamburger, mobile 2x2 catalog, red partnership panel.
- Illustrative stock visuals and draft descriptive copy; do not invent real prices, specs, partner counts, shipping promises or contact details.

## Architecture
React 19 + React Router, Shadcn dialog, lucide, Sonner, Clerk. FastAPI + Motor MongoDB.
All APIs /api and frontend REACT_APP_BACKEND_URL. DB via MONGO_URL + DB_NAME.
Backend: server.py; clerk_auth.py; models.py; catalog.py; emailer.py; email_guard.py; authorization.py planned.
Stock image assets downloaded by design agent to frontend/public/images; these are replaceable, not photos of the actual business.
Design guidelines contain invented commercial metrics / changed statuses; DO NOT use those. Approved scope above is authoritative.

## Implementation progress — 2026-12-21
- Restored context, confirmed saved managed auth/mail configuration and admin/owner configuration.
- Loaded auth, email, backend-authorization recipes. Integration tooling now available.
- Design guidelines + 8 local imagery files prepared by design agent.
- Backend implemented: catalog, validated/idempotent lead creation, Mongo persistence + rate limits, owner notification with acceptance/failure status; admin list/filter/search/pagination and status patch; roles Users endpoints.
- Frontend implemented: complete responsive landing, catalog category filters, product-aware lead modal/success/error flows, private admin lead management, Users tab, Clerk Russian dark login/signup, draft data-information page.
- Production frontend build passed; backend health and Clerk runtime config passed. One desktop smoke screenshot shows landing. Comprehensive testing_agent validation pending.
- Stock photos are labeled illustrative; no business-specific price/spec/turnaround claims. Original source assets could not be recovered; replacement stock assets used instead of claiming generated assets.

## Test plan
1. Public API catalog and lead validation, persistence, duplicate submission, rate limits; real managed notification acceptance.
2. Clerk anonymous 401 / member 403 / admin allowed; role downgrade and last-admin protection.
3. Status edit persisted, list filtering/search/pagination, no private data accessible publicly.
4. Desktop/mobile navigation, catalog filters, lead success/errors, auth UI and private dashboard.
5. Frontend production build and testing_agent mandatory.

## Prioritized backlog
P0: finish/test approved MVP.
P1 phase 2: separate company, production, contact pages; editable site content.
P2 phase 3: store, cart, online payment, customer accounts. Deferred, do not implement in MVP.
Future suggestion (not approved): chef tasting/sample request workflow.

## 2026-12-21 — Landing redesign to match mockup 1:1
- Rebuilt home (Home.jsx, Site.jsx, src/Landing.css) to mirror the uploaded mockup: round badge logo, transparent→solid header, brush "RAMEN DEALERS south" title, red sun/pagoda ramen hero, Production band with 3 red icon features, Catalog band with 4 bowls (from /api/products), About band with castle + 品質 kanji + hanko, Partnership band with hands photo, compact footer with socials.
- Mobile follows mockup: burger, circle-arrow production toggle, 2x2 bowls, red brush partnership banner.
- New assets: public/images/rd_logo.webp, rd_title.webp, rd_bowl_*.webp; src/assets/rd_hero/factory/castle/hands/sakura.webp (AI-recreated from mockup).
- Inner pages recoloured to neutral black/red, font sizes raised. Fonts: PT Serif + Roboto Condensed + Noto Serif JP.
- Tested: iteration_1 — backend 21/21, frontend 100% functional.
- Pending from user: real social links (Telegram/VK/YouTube currently generic platform URLs), real contacts.

## 2026-12-21 — User logo + prices
- User's own logo (public asset URL, LOGO_URL in Site.jsx) placed left of hero "Ramen Dealers south" lettering; header shows logo + "RAMEN DEALERS / SOUTH" (hidden at top of home, appears on scroll); footer shows "RAMEN DEALERS SOUTH".
- Clicking bowls (home) and catalog images no longer opens lead form; toggles price badge "350 ₽ / 1 кг" (price/unit in backend/catalog.py). "Запросить условия" on catalog page still opens form.

## 2026-12-21 — Hover/hold prices, wholesale, order, socials
- Price overlay shows only while hovering (desktop) or holding finger (mobile): 350 ₽ за 1 кг + "от 50 кг: 300 ₽/кг" (300 is a placeholder default — confirm with user). "Заказать" opens form with noodle preselected (inside overlay on desktop, under bowl name on touch). Hint "Наведите/Зажмите тарелку…" + pulsing ₽ badges.
- Footer socials: Telegram, Max, WhatsApp (links are PLACEHOLDERS t.me/, max.ru/, wa.me/). VK & YouTube removed.
- Tested: iteration_2 — backend 22/22, frontend 100%.

## 2026-12-21 — GitHub Pages fix
- Cause: GitHub Pages served repo root (source code, no index.html) → 404.
- Fix: static build in /app/docs (PUBLIC_URL=/ramen-dealers-south, 404.html SPA fallback, .nojekyll). BrowserRouter basename, PUBLIC_URL-prefixed images, products bundled in frontend (src/data/products.js — keep in sync with backend/catalog.py), Clerk only wraps /admin,/sign-in,/sign-up. Admin link hidden in static build (admin only on Emergent).
- Rebuild command: cd frontend && PUBLIC_URL=/ramen-dealers-south BUILD_PATH=/tmp/ghbuild GENERATE_SOURCEMAP=false yarn build, copy to /app/docs + 404.html + .nojekyll.
- TODO: after Emergent deploy, rebuild docs with REACT_APP_BACKEND_URL=<production URL> (currently preview URL baked in).
- Tested: iteration_3 passed.

## 2026-12-21 — Mobile fixes
- Mobile header always shows logo + RAMEN DEALERS/SOUTH (was hidden at top). Red brush partnership banner removed; mobile partnership = hands photo + text + "Стать партнёром". docs/ rebuilt. Tested iteration_4/5.

## 2026-12-21 — Yandex logo + touch price bubble
- Logo self-hosted: public/images/brand_logo.png (+webp), LOGO_URL uses PUBLIC_URL (external CDN URL didn't show in Yandex Browser).
- Touch: price bubble pops ABOVE the held bowl with arrow; if bowl near top (<220px) it docks fixed under header, centred on the bowl (--cx). Tested iteration_6 (62/62). docs/ rebuilt.

## 2026-12-21 — Hero photo
- Hero now uses user's ramen photo (src/assets/rd_hero_photo.webp) + CSS red sun (screen blend) + sakura branches. docs/ rebuilt.

## 2026-12-21 — Steam + Japanese house
- Hero photo composited onto blurred Japanese house interior (shoji, red lantern); CSS red sun removed. 4 animated steam wisps (.rd-steam-wrap). docs/ rebuilt.
