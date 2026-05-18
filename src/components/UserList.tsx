import { Profile } from '../lib/supabase'
import { Availability, DayStatus } from '../lib/supabase'
import { format } from 'date-fns'
import { pl } from 'date-fns/locale'

interface UserListProps {
  profiles: Profile[]
  availability: Availability[]
  currentDate: Date
}

const STATUS_LABELS: Record<DayStatus, { label: string; color: string }> = {
  work: { label: 'Praca', color: 'text-green-600' },
  vacation: { label: 'Urlop', color: 'text-orange-500' },
}

export default function UserList({ profiles, availability, currentDate }: UserListProps) {
  const today = format(new Date(), 'yyyy-MM-dd')

  const getUserStatusToday = (userId: string): DayStatus | null => {
    const entry = availability.find(a => a.user_id === userId && a.date === today)
    return entry?.status ?? null
  }

  const getUserDaysInMonth = (userId: string) => {
    const monthStr = format(currentDate, 'yyyy-MM')
    const entries = availability.filter(a => a.user_id === userId && a.date.startsWith(monthStr))
    const work = entries.filter(e => e.status === 'work').length
    const vacation = entries.filter(e => e.status === 'vacation').length
    return { work, vacation }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <h3 className="font-semibold text-gray-700 text-sm">
          Zespół · {format(currentDate, 'LLLL yyyy', { locale: pl })}
        </h3>
      </div>
      <div className="divide-y divide-gray-100">
        {profiles.map(profile => {
          const todayStatus = getUserStatusToday(profile.id)
          const { work, vacation } = getUserDaysInMonth(profile.id)

          return (
            <div key={profile.id} className="flex items-center gap-3 px-4 py-3">
              <div className={`w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold text-sm ${profile.color}`}>
                {profile.full_name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-800 text-sm truncate">{profile.full_name}</div>
                {todayStatus ? (
                  <div className={`text-xs font-medium ${STATUS_LABELS[todayStatus].color}`}>
                    Dziś: {STATUS_LABELS[todayStatus].label}
                  </div>
                ) : (
                  <div className="text-xs text-gray-400">Dziś: brak statusu</div>
                )}
              </div>
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-xs text-green-600 font-medium">{work}d pracy</span>
                <span className="text-xs text-orange-500">{vacation}d urlopu</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
