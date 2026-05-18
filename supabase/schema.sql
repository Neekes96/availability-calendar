-- ============================================================
-- KALENDARZ DYSPOZYCYJNOSCI - Schema SQL dla Supabase
-- Skopiuj całą zawartość tego pliku i wykonaj w SQL Editor
-- ============================================================

-- 1. Tabela profili użytkowników (rozszerzenie wbudowanej tabeli auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  color TEXT NOT NULL DEFAULT 'bg-blue-500',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabela dyspozycyjności
CREATE TABLE IF NOT EXISTS public.availability (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('work', 'vacation')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- 3. Włącz Row Level Security (RLS) - zabezpieczenia
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability ENABLE ROW LEVEL SECURITY;

-- 4. Polityki dla tabeli profiles

-- Każdy (w tym niezalogowani) może czytać profile - potrzebne dla widoku publicznego
CREATE POLICY "profiles_select_all" ON public.profiles
  FOR SELECT USING (true);

-- Zalogowany użytkownik może edytować swój profil
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Administrator może edytować wszystkie profile
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Administrator może usuwać profile
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Wstawianie profili - tylko podczas rejestracji (przez trigger)
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- 5. Polityki dla tabeli availability

-- Każdy może czytać dyspozycyjność - widok publiczny
CREATE POLICY "availability_select_all" ON public.availability
  FOR SELECT USING (true);

-- Zalogowany użytkownik może dodawać własną dyspozycyjność
CREATE POLICY "availability_insert_own" ON public.availability
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Zalogowany użytkownik może aktualizować własną dyspozycyjność
CREATE POLICY "availability_update_own" ON public.availability
  FOR UPDATE USING (auth.uid() = user_id);

-- Zalogowany użytkownik może usuwać własną dyspozycyjność
CREATE POLICY "availability_delete_own" ON public.availability
  FOR DELETE USING (auth.uid() = user_id);

-- Administrator może modyfikować dyspozycyjność wszystkich
CREATE POLICY "availability_all_admin" ON public.availability
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- 6. Trigger - automatycznie tworzy profil po rejestracji użytkownika
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, color)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
    COALESCE(NEW.raw_user_meta_data->>'color', 'bg-blue-500')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Podepnij trigger do rejestracji
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Włącz Realtime dla obu tabel (aktualizacje na żywo)
ALTER PUBLICATION supabase_realtime ADD TABLE public.availability;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

-- ============================================================
-- GOTOWE! Teraz możesz dodać pierwszego administratora:
-- 1. Zarejestruj się przez aplikację (lub w Supabase: Authentication > Users > Add user)
-- 2. Następnie w SQL Editor wykonaj poniższe polecenie (zastąp EMAIL swoim mailem):
--
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'twoj@email.com';
--
-- ============================================================
