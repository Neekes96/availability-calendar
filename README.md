@ -0,0 +1,29 @@
# 📅 Kalendarz Dyspozycyjności

Aplikacja webowa do zarządzania dyspozycyjnością zespołu. Responsywna, działa na komputerze i telefonie.

## Funkcje
- 📆 Widok miesięczny kalendarza
- ✅ Statusy: Praca / Urlop
- 👥 Widok całego zespołu w jednym miejscu
- 🔄 Aktualizacje w czasie rzeczywistym
- 🔒 Role: Administrator / Użytkownik
- 🔗 Publiczny link do podglądu (bez logowania)
- 📱 Responsywny design (mobile + desktop)

## Konfiguracja

### Zmienne środowiskowe
```
VITE_SUPABASE_URL=https://twoj-projekt.supabase.co
VITE_SUPABASE_ANON_KEY=twoj-klucz-anon
```

### Baza danych
Wykonaj skrypt `supabase/schema.sql` w Supabase SQL Editor.

## Stack technologiczny
- React + Vite + TypeScript
- Tailwind CSS
- Supabase (baza danych + autoryzacja + realtime)
- Vercel (hosting)
