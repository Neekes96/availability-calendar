import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import LoginPage from './components/LoginPage'
import Dashboard from './components/Dashboard'
import PublicCalendar from './components/PublicCalendar'


function AppContent() {
  const { user, loading } = useAuth()
  const [isPublic, setIsPublic] = useState(false)
  const [supabaseConfigured, setSupabaseConfigured] = useState(true)

  useEffect(() => {
    // Check if accessed via public link
    const params = new URLSearchParams(window.location.search)
    if (params.get('public') === '1') {
      setIsPublic(true)
    }

    // Check if Supabase is configured
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (!url || !key || url === '' || key === '') {
      setSupabaseConfigured(false)
    }
  }, [])

  if (!supabaseConfigured) {
    return <SetupGuide />
  }

  if (isPublic) {
    return <PublicCalendar />
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return <LoginPage />
  }

  return <Dashboard />
}

function SetupGuide() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="text-4xl">📅</div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Kalendarz Dyspozycyjności</h1>
            <p className="text-gray-500 text-sm">Konfiguracja wymagana</p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <p className="text-amber-800 font-medium text-sm">
            ⚠️ Aplikacja nie jest jeszcze skonfigurowana. Wykonaj poniższe kroki, aby uruchomić kalendarz.
          </p>
        </div>

        <div className="space-y-4">
          <Step num={1} title="Utwórz konto na Supabase" description={
            <>Wejdź na <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline">supabase.com</a> i zarejestruj się (bezpłatnie). Utwórz nowy projekt.</>
          } />

          <Step num={2} title="Skonfiguruj bazę danych" description={
            <>W projekcie Supabase przejdź do <strong>SQL Editor</strong> i wykonaj skrypt SQL zawarty w pliku <code className="bg-gray-100 px-1 rounded">supabase/schema.sql</code> z repozytorium.</>
          } />

          <Step num={3} title="Pobierz klucze API" description={
            <>W Supabase przejdź do <strong>Settings → API</strong>. Skopiuj <strong>Project URL</strong> oraz <strong>anon public key</strong>.</>
          } />

          <Step num={4} title="Ustaw zmienne środowiskowe" description={
            <>Na Vercel przejdź do <strong>Settings → Environment Variables</strong> i dodaj:<br />
              <code className="bg-gray-100 px-1 rounded text-xs block mt-1">VITE_SUPABASE_URL = https://twój-projekt.supabase.co</code>
              <code className="bg-gray-100 px-1 rounded text-xs block mt-1">VITE_SUPABASE_ANON_KEY = twój-klucz-anon</code>
            </>
          } />

          <Step num={5} title="Przebuduj projekt na Vercel" description={
            <>Po dodaniu zmiennych środowiskowych kliknij <strong>Redeploy</strong> na Vercel. Aplikacja powinna działać!
            </>
          } />
        </div>
      </div>
    </div>
  )
}

function Step({ num, title, description }: { num: number; title: string; description: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
        {num}
      </div>
      <div>
        <h3 className="font-semibold text-gray-800">{title}</h3>
        <p className="text-sm text-gray-600 mt-0.5">{description}</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
