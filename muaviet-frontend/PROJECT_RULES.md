# MÙA VIỆT — PROJECT RULES & AI INSTRUCTIONS
# Slogan: "chọn mùa ngon • giữ vị Việt"
# Version: 1.0 (July 2026 Brand Guideline Edition)

## 1. PROJECT OVERVIEW
This is a modern, high-performance, mobile-first e-commerce web application for **MÙA VIỆT** — a premium Vietnamese artisanal tea, coffee, and boba brand celebrating native seasonal agricultural produce.

- **Brand Name**: MÙA VIỆT (or Mùa Việt)
- **Official Slogan**: "chọn mùa ngon • giữ vị Việt"
- **App Directory**: `boba-brand/`
- **Tech Stack**:
  - React 19 (functional components, hooks)
  - Vite 8 (bundler & dev server)
  - Tailwind CSS v4 (`@tailwindcss/vite`, `@import "tailwindcss";`, `@theme` tokens)
  - Framer Motion 13+ (declarative spring animations, gestures, layout transitions)

---

## 2. BRAND GUIDELINES & DESIGN SYSTEM (STRICT ENFORCEMENT)

### 2.1. Color Palette & Ratios
Adhere strictly to the 50-30-20 color ratio defined in the official Brand Guideline:
- **50% CAM (Orange) — Primary Brand Color**:
  - Pantone 1505 C
  - HEX: `#FF9011` (Hover: `#E07A00`, Light tint: `#FFF4E5`)
  - Usage: Primary CTAs (`mv-btn-primary`), brand badges, price accents, logo primary fill, active tab highlights.
- **30% NÂU (Brown) — Secondary Color**:
  - Pantone 471 C
  - HEX: `#AA6423` (Dark espresso: `#6E3B0F`, Light tint: `#F7EFE5`)
  - Usage: Secondary buttons (`mv-btn-secondary`), borders, coffee accents, artisanal icons.
- **20% XANH LÁ (Green) — Accent Color**:
  - Pantone P 159-8 C
  - HEX: `#516537` (Dark: `#374623`, Light tint: `#EDF3E8`)
  - Usage: Fresh farm badges, green dot on logo letter `ệ`, announcement bar, organic ingredients.
- **Surfaces & Typography Colors**:
  - **Warm Cream Background**: `#FAF5ED` (Base page background, warm cafe aesthetic)
  - **Pure Surface**: `#FFFFFF` (Card background with subtle border)
  - **Text Dark (Espresso)**: `#241810` (Primary high-contrast readable text)
  - **Text Muted**: `#726257` (Descriptions, subtitles, secondary metadata)
  - **Border**: `#EADBCC` (Clean 1px natural border)

### 2.2. Typography Rules
- **Headline / Title Font**: `Baloo 2` (`font-family: 'Baloo 2', cursive, sans-serif`)
  - Used for: Brand name, Hero titles, Section headers (`h1`, `h2`, `h3`), Product titles, Price headings, Callout numbers.
  - Weights: 600, 700, 800 (bold, organic, rounded, friendly).
- **Body / Content / Price Font**: `Be Vietnam Pro` (`font-family: 'Be Vietnam Pro', sans-serif`)
  - Used for: Slogan, body copy, descriptions, ingredient lists, nutrition info, technical tables, buttons, inputs.
  - Weights: 400 (regular), 500 (medium), 600 (semi-bold), 700 (bold).

### 2.3. Logo Specifications
- Component: `src/components/MuaVietLogo.jsx`
- Emblem: Circle with `#FF9011` background, white wave hills (`M` shape), roasted coffee bean (`#AA6423`), and tea leaf sprout (`#516537`).
- Text: "Mùa Việt" with the green dot under the `ệ` (`#516537`).
- Slogan: "chọn mùa ngon • giữ vị Việt" in `Be Vietnam Pro`.
- Never use generic emojis as the brand logo. Always use `<MuaVietLogo />`.

---

## 3. ASSETS & IMAGE DIRECTORY RULES
- Campaign posters and studio photography are located in `public/brand/` and `public/assets/`.
- Accessible via root-relative URLs:
  - `/brand/banner-chon-mua-ngon.png` (Hero All 5 Seasonal Drinks)
  - `/brand/banner-mua-tra-ngon.png` (Mùa Trà Ngon poster)
  - `/brand/banner-mua-trai-chin.png` (Mùa Trái Chín poster)
  - `/brand/banner-mua-xanh.png` (Mùa Xanh poster)
  - `/brand/banner-mua-pheee.png` (Mùa Phêee poster)
  - `/brand/banner-tra-thanh-nhan.png` (Trà Thanh Nhãn poster)
  - `/brand/hong-tra-sua-duo.jpg` (Hồng Trà Sữa)
  - `/brand/tra-sua-khoai-bi.jpg` (Trà Sữa Lài Khoai Bi)
  - `/brand/tra-trai-cay-trio.jpg` (Trà Trái Cây)
  - `/brand/tra-nho.jpg` (Trà Nho Tươi)
  - `/brand/matcha-trio.jpg` (Matcha Uji Trio)
  - `/brand/phin-bo-dua-non.jpg` (Phin Bơ Dừa Non)
  - `/brand/brand-story.jpg` (Farm & Brand Story)

---

## 4. CODE ARCHITECTURE & BEST PRACTICES

### 4.1. File Structure
```
boba-brand/
├── index.html                    # Fonts, meta tags, title, custom scrollbar
├── vite.config.js                # Vite config with React & Tailwind plugins
├── PROJECT_RULES.md              # Machine-readable instructions for AIs
├── .cursorrules                  # Cursor IDE AI rules
├── public/
│   ├── brand/                    # Clean semantic brand assets
│   └── assets/                   # Original high-res photography
└── src/
    ├── index.css                 # Tailwind v4 theme tokens & utility classes
    ├── main.jsx                  # React 19 entrypoint
    ├── App.jsx                   # Central state & multi-page router
    ├── data/
    │   ├── products.js           # Products, collections, toppings, stores
    │   └── policies.js           # Full text for shipping, guide, terms, privacy, franchise, faq
    └── components/
        ├── MuaVietLogo.jsx       # Official SVG Brand Logo
        ├── Header.jsx            # Sticky navigation with view state & cart trigger
        ├── HeroSection.jsx       # Parallax Hero with brand imagery
        ├── SeasonalBanners.jsx   # 5 Campaign posters carousel
        ├── MenuSection.jsx       # Filterable catalog with search & sorting
        ├── ProductDetailModal.jsx# Customizer (size, sugar, ice, toppings)
        ├── CraftSection.jsx      # 4 Pillars of craftsmanship
        ├── AboutView.jsx         # Full brand story & farming partners page
        ├── StoresView.jsx        # Store locator & franchise contact page
        ├── PolicyView.jsx        # Policy & Legal pages (Shipping, Ordering, Terms, Privacy, FAQ)
        ├── CartDrawer.jsx        # Slide-over cart with voucher & freeship progress
        ├── CheckoutModal.jsx     # Checkout form & live order tracking simulation
        ├── Footer.jsx            # Brand footer with links & newsletter
        └── FloatingParticles.jsx # Organic floating leaves & beans
```

### 4.2. Component Conventions
1. **Vietnamese Language First**: All user-facing strings must be in natural, culturally authentic Vietnamese.
   - Example prices: `52.000đ`, `10.000đ` (Vietnamese dong with dot separator and đ).
   - Terms: `Size M (500ml)`, `Trân châu làng nghề`, `Khoai bi ngũ sắc`, `Mía thô tự nhiên`.
2. **State Management**:
   - Active view state in `App.jsx`: `'home' | 'menu' | 'about' | 'stores' | 'policy-shipping' | 'policy-guide' | 'policy-terms' | 'policy-privacy' | 'policy-franchise' | 'policy-faq'`.
   - Modals (ProductDetail, CartDrawer, CheckoutModal) controlled via top-level state.
3. **Animations**:
   - Hardware-accelerated properties (`transform`, `opacity`).
   - Gentle spring configs (`stiffness: 300, damping: 25`).
   - Never block user interactions with endless animation delays.
4. **Touch & Accessibility**:
   - Minimum tap target: 44px x 44px.
   - Semantic buttons and links with aria labels.
   - Screen-reader friendly Vietnamese content.

---

## 5. VOUCHER & PROMO ENGINE
Vouchers live in localStorage (`muaviet_vouchers`, seeded from `PROMO_VOUCHERS`) and are shared by the
admin "Mã Khuyến Mãi" tab and the customer cart. All pricing goes through `src/data/vouchers.js`
(`evaluateVoucher`, `calcCartTotals`) — never hard-code voucher logic in components. Types: `percent`,
`fixed`, `freeship`. Vouchers are re-validated whenever the cart changes and again in `placeOrder`.
Default seeded codes:
- `MUAVIET15`: 15% discount on subtotal
- `MUAVIET20`: 20% VIP discount on subtotal
- `FREESHIP`: Free shipping + 10% discount
- Automatic Free Shipping: Triggered when `subtotal >= 99.000đ`.

---

## 5b. LOYALTY, BRANCHES, STAFF, REVIEWS (Phase 3)
All shared state lives in `App.jsx` (localStorage, synced across tabs) and is passed down as `shared`:
`muaviet_stores`, `muaviet_staff`, `muaviet_reviews`, `muaviet_feedbacks`, `muaviet_redemptions`, `muaviet_announcements`.
- **Points** are never stored — `computeLoyalty()` in `src/data/loyalty.js` derives them from completed orders
  (1 point / 10.000đ, minus refunds) + 5 per review − redemptions. Redeeming creates a personal one-time voucher (`ownerId`).
- **Birthday & holiday vouchers** are generated by `getAutoVouchers()` in `src/data/promotions.js` and merged into the
  voucher list in `App.jsx`. `evaluateVoucher(v, subtotal, { user, orders })` enforces owner / dates / per-user limits.
- **Branch hours**: `openTime`/`closeTime`/`closedDays` on each store; use `isStoreOpen()` / `storeStatus()` from `src/data/stores.js`.
- **Admin tabs** for these features live in `src/components/admin/` — keep `AdminPortal.jsx` from growing further.
- **Revenue** everywhere = completed orders' total − completed refunds (`ReportsTab` and Overview agree).

## 6. MAINTENANCE FOR FUTURE AIs
When editing or adding new features:
1. Always maintain the `#FF9011` / `#AA6423` / `#516537` / `#FAF5ED` color system.
2. Use `Baloo 2` for headlines and `Be Vietnam Pro` for body text.
3. Test builds with `npm run build` inside `boba-brand/` to ensure zero compilation errors.
4. Do not re-introduce dark mode or neon glassmorphism unless explicitly requested by the user.
