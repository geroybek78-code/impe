# IMPERIYA TRAVEL.UZ — Sayohat va Turlar Platformasi

**IMPERIYA TRAVEL.UZ** — **26 ta davlat**, **30 ta yo'nalish**, **110 ta tasdiqlangan mehmonxona** va **364 ta individual tur paket**ga ega uch tilli (`UZ` / `RU` / `EN`) sayohat va bron qilish veb-sayti.

---

## Loyihaning asosiy imkoniyatlari

- **364 ta tayyor tur paketi (`IMP-001` – `IMP-364`)** — Dubay, Abu Dabi, Istanbul, Antaliya, Bodrum, Sharm El-Sheikh, Maldiv, Yevropa, Osiyo va Kavkaz yo'nalishlari bo'yicha.
- **To'liq sahifalar tizimi**: Bosh sahifa (`/`), Turlar katalogi (`/tours`), Tur pasporti (`/tours/:slug`), Davlatlar (`/countries`), Yo'nalishlar (`/destinations`), Mehmonxonalar (`/hotels`), Yangiliklar (`/news`), Biz haqimizda (`/about`), Mijozlar fikri (`/reviews`), Aloqa (`/contact`), Onlayn bron (`/booking`), Tasdiqlangan bron (`/booking/confirmed/:code`), FAQ (`/faq`), Admin panel (`/admin`).
- **Halol narx siyosati**: Administrator tasdiqlamaguncha narxlar `"Narx so'rov asosida"` ko'rinishida turadi — soxta raqamlar chiqarilmaydi.
- **Parolli Admin Panel (`/admin`)**: Gmail yoki email shart emas — oddiy **Login (`impe`)** va **Parol** orqali kirish, tur narxlarini USD/UZS da belgilash, mehmonxona rasmlarini yuklash va tartiblash, yo'nalishlar, yangiliklar, maxsus takliflar va bronlarni boshqarish.
- **Doimiy bulut bazasi va saqlash**: Supabase PostgreSQL (`001`–`005` migratsiyalar + `seed.sql`), Supabase Storage (`images` bucket) va jonli sinxronizatsiya.

---

## GitHub'ga yuklash va jonli ko'rish (Live Preview)

### 1. Loyihani GitHub'ga yuklash

1. `IMPERIYA-TRAVEL-FINAL` papkasini **VS Code** da oching yoki GitHub integration tugmasi orqali to'g'ridan-to'g'ri yangi GitHub repository'ga yuklang.
2. Agar terminal orqali yuklasangiz, `<SIZNING_GITHUB_LOGIN>` va `<REPO_NOMI>` o'rniga o'zingizning haqiqiy GitHub nomlaringizni yozing:

```bash
git init
git add .
git commit -m "IMPERIYA TRAVEL.UZ initial release"
git branch -M main
git remote add origin https://github.com/<SIZNING_GITHUB_LOGIN>/<REPO_NOMI>.git
git push -u origin main
```

### 2. GitHub Pages orqali saytni to'g'ridan-to'g'ri ko'rish (0 ta 404 xato)

Loyihada tayyor `.github/workflows/deploy-pages.yml` fayli mavjud:

1. GitHub repository sahifasida **Settings → Pages** bo'limiga kiring.
2. **Source** qismida **GitHub Actions** ni tanlang.
3. **Actions** bo'limiga kiring (`Deploy Site to GitHub Pages`) — jarayon tugagach (`~1 daqiqa`), o'sha yerda **tayyor ko'k havola** chiqadi:

```text
https://<sizning-github-login>.github.io/<sizning-repo-nomi>/
```

> Muhim: `USERNAME` va `REPO` so'zlarini to'g'ridan-to'g'ri ochmang — **Actions** bo'limidagi tayyor havolani bosing. GitHub Pages rejimida barcha 26 davlat, 30 yo'nalish va 364 tur 404 xatosiz ishlaydi. Admin panelda kiritilgan o'zgarishlar **hamma foydalanuvchiga doimiy saqlanib ko'rinishi** uchun quyidagi **Vercel + Supabase** ulanishini bajaring.

---

## To'liq Production (Vercel + Supabase) sozlash

### 1. Supabase bazasini ishga tushirish

1. [Supabase](https://supabase.com) da yangi loyiha yarating.
2. **SQL Editor** ga kirib, quyidagi fayllarni tartib bilan ishga tushiring:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_news_and_images_bucket.sql`
   - `supabase/migrations/003_security_booking_tokens.sql`
   - `supabase/migrations/004_rate_limits_and_token_expiry.sql`
   - `supabase/migrations/005_admin_passcode_config.sql`
   - `supabase/seed.sql`
3. **Storage** bo'limida `images` nomli public bucket yaratilganini tekshiring.

### 2. Vercel'ga joylash

1. [Vercel](https://vercel.com) da **Add New Project → Import Git Repository** orqali GitHub repository'ni tanlang.
2. **Environment Variables** ga `.env.example` asosida qiymatlarni kiriting:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_STORAGE_BUCKET=images`
   - `ADMIN_SESSION_SECRET` (kamida 32 belgili tasodifiy satr)
   - `ADMIN_USERNAME=impe`
   - `ADMIN_PASSCODE` (siz tanlagan admin paroli)
3. **Deploy** tugmasini bosing — tayyor!

---

## Loyiha tuzilmasi

- `src/pages/` — Barcha ommaviy sahifalar va `AdminPage.tsx`
- `src/components/` — `Navbar.tsx`, `Footer.tsx`, `TourCard.tsx`, `BookingForm.tsx`, `HotelMediaFrame.tsx`
- `src/admin/` — Admin panel bo'limlari (`AdminHotelsTab.tsx`, `AdminOffersTab.tsx`, `AdminNewsTab.tsx`, `AdminMediaTab.tsx`)
- `src/shared/` — 364 ta tur va 30 ta yo'nalish katalogi (`catalog.ts`), Zod tekshiruvlari (`validation.ts`), umumiy tiplar (`types.ts`), mapperlar (`mappers.ts`)
- `api/` — Vercel Serverless API endpointlari (`tours`, `destinations`, `hotels`, `offers`, `news`, `bookings`, `reviews`, `site-settings`, `admin/*`)
- `supabase/` — PostgreSQL migratsiyalari (`001`–`005`) va boshlang'ich baza (`seed.sql`)
- `server.ts` — Express API va lokal server
- `.github/workflows/deploy-pages.yml` — GitHub Pages avtomatik deploy

---

## Lokal ishga tushirish

```bash
npm install
cp .env.example .env
npm run dev
```

Tekshiruv va build buyruqlari:

```bash
npm run lint
npx tsx --test src/shared/validation.test.ts
npm run build
```

Qo'shimcha ma'lumotlar uchun [`DEPLOYMENT.md`](./DEPLOYMENT.md) va [`SEO_AND_GOOGLE_SETUP.md`](./SEO_AND_GOOGLE_SETUP.md) fayllariga qarang.
