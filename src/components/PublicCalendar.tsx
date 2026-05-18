import { useState, useEffect } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import { pl } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Calendar, Eye } from 'lucide-react'
import { supabase, Profile, Availability } from '../lib/supabase'
import CalendarGrid from './CalendarGrid'
import UserList from './UserList'

export default function PublicCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [availability, setAvailability] = useState<Availability[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      const startDate = format(new Date(year, month, 1), 'yyyy-MM-dd')
      const endDate = format(new Date(year, month + 1, 0), 'yyyy-MM-dd')

      const [avRes, profRes] = await Promise.all([
        supabase
          .from('availability')
          .select('*, profiles(id, full_name, email, role, color, created_at)')
          .gte('date', startDate)
          .lte('date', endDate)
          .order('date'),
        supabase.from('profiles').select('*').order('full_name'),
      ])

      if (avRes.data) setAvailability(avRes.data as Availability[])
      if (profRes.data) setProfiles(profRes.data as Profile[])
      setLoading(false)
    }

    fetchData()

    const channel = supabase
      .channel('public-calendar-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'availability' }, fetchData)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [year, month])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-indigo-600 rounded-full p-2">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Kalendarz Dyspozycyjności</h1>
            <div className="flex items-center gap-1 text-xs text-indigo-600 font-medium">
              <Eye className="w-3 h-3" /> Widok publiczny (tylko podgląd)
            </div>
          </div>
        </div>

        {/* Month navigation */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 md:p-6 mb-4">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrentDate(subMonths(currentDate, 1))}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h2 className="text-lg font-bold text-gray-800 capitalize">
              {format(currentDate, 'LLLL yyyy', { locale: pl })}
            </h2>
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
              isReadOnly={true}
            />
          )}
        </div>

        {/* User list */}
        <UserList profiles={profiles} availability={availability} currentDate={currentDate} />
      </div>
    </div>
  )
}
