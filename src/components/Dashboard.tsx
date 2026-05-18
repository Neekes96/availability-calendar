import { useState, useEffect } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import { pl } from 'date-fns/locale'
import {
  ChevronLeft, ChevronRight, LogOut, Calendar,
  Shield, Users, Copy, Check, RefreshCw
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase, Profile, DayStatus } from '../lib/supabase'
import { useAvailability } from '../hooks/useAvailability'
import CalendarGrid from './CalendarGrid'
import AdminPanel from './AdminPanel'
import UserList from './UserList'

type Tab = 'calendar' | 'admin'

export default function Dashboard() {
  const { user, profile, signOut } = useAuth()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [activeTab, setActiveTab] = useState<Tab>('calendar')
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [copied, setCopied] = useState(false)


  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const { availability, loading, setDayStatus, setRangeStatus, refetch } = useAvailability(year, month)

  const publicUrl = `${window.location.origin}/?public=1`

  useEffect(() => {
    const fetchProfiles = async () => {
      const { data } = await supabase.from('profiles').select('*').order('full_name')
      if (data) setProfiles(data as Profile[])
    }
    fetchProfiles()

    const channel = supabase
      .channel('profiles-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchProfiles)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  const handleSetStatus = async (dates: Date[], status: DayStatus | null) => {
    if (!user) return
    if (dates.length === 1) {
      await setDayStatus(user.id, dates[0], status)
    } else {
      await setRangeStatus(user.id, dates, status)
    }
  }

  const copyPublicLink = () => {
    navigator.clipboard.writeText(publicUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 rounded-lg p-1.5">
              <Calendar className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-800 hidden sm:block">Kalendarz Dyspozycyjności</span>
            <span className="font-bold text-gray-800 sm:hidden">Kalendarz</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Tabs */}
            <div className="hidden sm:flex items-center gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('calendar')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'calendar' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <Calendar className="w-4 h-4" /> Kalendarz
              </button>
              {profile?.role === 'admin' && (
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'admin' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <Shield className="w-4 h-4" /> Admin
                </button>
              )}
            </div>

            {/* User info */}
            <div className="flex items-center gap-2 ml-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${profile?.color || 'bg-indigo-500'}`}>
                {profile?.full_name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="hidden md:block">
                <div className="text-sm font-medium text-gray-800">{profile?.full_name}</div>
                <div className="text-xs text-gray-500">{profile?.role === 'admin' ? 'Administrator' : 'Użytkownik'}</div>
              </div>
            </div>

            <button
              onClick={() => signOut()}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Wyloguj"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile tabs */}
        {profile?.role === 'admin' && (
          <div className="sm:hidden flex border-t border-gray-100">
            <button
              onClick={() => setActiveTab('calendar')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium transition-colors ${activeTab === 'calendar' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500'}`}
            >
              <Calendar className="w-4 h-4" /> Kalendarz
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium transition-colors ${activeTab === 'admin' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500'}`}
            >
              <Shield className="w-4 h-4" /> Admin
            </button>
          </div>
        )}
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'admin' ? (
          <AdminPanel currentUserId={user?.id || ''} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main calendar */}
            <div className="lg:col-span-3">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 md:p-6">
                {/* Month navigation */}
                <div className="flex items-center justify-between mb-6">
                  <button
                    onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-gray-800 capitalize">
                      {format(currentDate, 'LLLL yyyy', { locale: pl })}
                    </h2>
                    <button
                      onClick={() => refetch()}
                      className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                      title="Odśwież"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                </div>

                {loading ? (
                  <div className="flex justify-center py-20">
                    <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : (
                  <CalendarGrid
                    currentDate={currentDate}
                    availability={availability}
                    currentUserId={user?.id}
                    isReadOnly={false}
                    onSetStatus={handleSetStatus}
                  />
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-4">
              {/* Team list */}
              <div className="flex items-center gap-2 text-gray-700 font-semibold">
                <Users className="w-4 h-4" />
                Zespół
              </div>
              <UserList profiles={profiles} availability={availability} currentDate={currentDate} />

              {/* Public link */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                <h3 className="font-semibold text-indigo-800 text-sm mb-2">🔗 Publiczny link</h3>
                <p className="text-xs text-indigo-600 mb-3">
                  Udostępnij ten link osobom spoza zespołu — mogą przeglądać kalendarz bez logowania.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publicUrl}
                    className="flex-1 text-xs bg-white border border-indigo-200 rounded-lg px-2 py-1.5 text-gray-600 truncate focus:outline-none"
                  />
                  <button
                    onClick={copyPublicLink}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${copied ? 'bg-green-500 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                  >
                    {copied ? <><Check className="w-3 h-3" /> Skopiowano</> : <><Copy className="w-3 h-3" /> Kopiuj</>}
                  </button>
                </div>
              </div>

              {/* My status quick info */}
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <h3 className="font-semibold text-gray-700 text-sm mb-3">Mój status – jak używać?</h3>
                <ul className="space-y-2 text-xs text-gray-500">
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-500 font-bold mt-0.5">1.</span>
                    Kliknij raz na dzień — zmienia status (Praca → Urlop → Brak)
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-500 font-bold mt-0.5">2.</span>
                    Przeciągnij po kilku dniach — zaznacz zakres i wybierz status
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-indigo-500 font-bold mt-0.5">3.</span>
                    Zmiany są widoczne dla wszystkich natychmiast
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
