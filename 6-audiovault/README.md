# 🎵 AudioVault - Bezpieczna platforma dystrybucji assetów dźwiękowych

Full-stack aplikacja do sprzedaży i dystrybucji paczek dźwiękowych (soundpacków).

## Tech Stack
- **Frontend**: Next.js 16, TypeScript, Tailwind CSS, Wavesurfer.js
- **Backend**: Next.js API Routes
- **Baza danych**: Supabase (PostgreSQL + Auth)
- **Płatności**: Stripe Checkout
- **AI**: OpenAI API (generowanie opisu)
- **Deploy**: Vercel + Supabase

## Funkcjonalności
- Wizualizacja fal dźwiękowych (Wavesurfer.js)
- System logowania JWT (Supabase Auth)
- Koszyk zakupowy
- Stripe Checkout
- Signed URLs (linki do pobrania wygasające po 24h)
- Rate Limiting na logowaniu
- Ochrona CSRF
- Dashboard sprzedawcy

## Jak uruchomić

```bash
# Instalacja
npm install

# Konfiguracja
cp .env.example .env.local
# Uzupełnij klucze w .env.local

# Uruchom
npm run dev
```

## Struktura

```
src/
  app/
    page.tsx              # Landing page
    auth/login/page.tsx   # Logowanie
    auth/register/page.tsx # Rejestracja
    dashboard/page.tsx    # Panel użytkownika
    soundpacks/           # Lista i szczegóły soundpacków
    cart/page.tsx         # Koszyk
    api/
      auth/              # Autoryzacja
      checkout/          # Stripe
      webhook/           # Webhook Stripe
      sounds/            # Zarządzanie plikami
  lib/
    supabase/            # Klient Supabase
    stripe.ts            # Stripe config
    rate-limit.ts        # Rate limiting
    csrf.ts              # Ochrona CSRF