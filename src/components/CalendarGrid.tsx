import React, { useState, useCallback, useRef } from 'react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isToday, isWeekend
} from 'date-fns'
import { pl } from 'date-fns/locale'
import { Availability, DayStatus } from '../lib/supabase'

interface CalendarGridProps {
  currentDate: Date
  availability: Availability[]
  currentUserId?: string
  isReadOnly?: boolean
  onSetStatus?: (dates: Date[], status: DayStatus | null) => void
}

const STATUS_COLORS: Record<DayStatus, { bg: string; text: string; label: string; dot: string }> = {
  work: { bg: 'bg-green-100', text: 'text-green-800', label: 'Praca', dot: 'bg-green-500' },
  vacation: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Urlop', dot: 'bg-orange-500' },
}

const USER_COLORS = [
  'bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-teal-500',
  'bg-yellow-500', 'bg-red-500', 'bg-indigo-500', 'bg-cyan-500'
]

function getUserColor(color: string): string {
  return USER_COLORS.find(c => c === color) || 'bg-blue-500'
}

const DAYS_PL = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nie']

export default function CalendarGrid({
  currentDate,
  availability,
  currentUserId,
  isReadOnly = false,
  onSetStatus,
}: CalendarGridProps) {
  const [dragStart, setDragStart] = useState<Date | null>(null)
  const [dragEnd, setDragEnd] = useState<Date | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [_pendingStatus, setPendingStatus] = useState<DayStatus | null>('work')
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [selectedDates, setSelectedDates] = useState<Date[]>([])
  const menuRef = useRef<HTMLDivElement>(null)

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: calStart, end: calEnd })

  const getAvailabilityForDay = useCallback((date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    return availability.filter(a => a.date === dateStr)
  }, [availability])

  const getCurrentUserStatus = useCallback((date: Date): DayStatus | null => {
    if (!currentUserId) return null
    const dateStr = format(date, 'yyyy-MM-dd')
    const entry = availability.find(a => a.user_id === currentUserId && a.date === dateStr)
    return entry?.status ?? null
  }, [availability, currentUserId])

  const isInDragRange = useCallback((date: Date): boolean => {
    if (!dragStart || !dragEnd) return false
    const start = dragStart <= dragEnd ? dragStart : dragEnd
    const end = dragStart <= dragEnd ? dragEnd : dragStart
    return date >= start && date <= end
  }, [dragStart, dragEnd])

  const getDragRangeDates = useCallback((): Date[] => {
    if (!dragStart || !dragEnd) return []
    const start = dragStart <= dragEnd ? dragStart : dragEnd
    const end = dragStart <= dragEnd ? dragEnd : dragStart
    return eachDayOfInterval({ start, end }).filter(d => isSameMonth(d, currentDate))
  }, [dragStart, dragEnd, currentDate])

  const handleMouseDown = (date: Date) => {
    if (isReadOnly || !currentUserId) return
    setIsDragging(true)
    setDragStart(date)
    setDragEnd(date)
  }

  const handleMouseEnter = (date: Date) => {
    if (!isDragging) return
    setDragEnd(date)
  }

  const handleMouseUp = (date: Date) => {
    if (isReadOnly || !currentUserId || !isDragging) return
    setIsDragging(false)
    const rangeDates = getDragRangeDates()
    const finalDates = rangeDates.length > 0 ? rangeDates : [date]

    if (finalDates.length === 1) {
      const currentStatus = getCurrentUserStatus(finalDates[0])
      if (currentStatus === 'work') {
        onSetStatus?.(finalDates, 'vacation')
      } else if (currentStatus === 'vacation') {
        onSetStatus?.(finalDates, null)
      } else {
        onSetStatus?.(finalDates, 'work')
      }
    } else {
      setSelectedDates(finalDates)
      setShowStatusMenu(true)
    }

    setDragStart(null)
    setDragEnd(null)
  }

  const handleGlobalMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false)
      setDragStart(null)
      setDragEnd(null)
    }
  }, [isDragging])

  React.useEffect(() => {
    window.addEventListener('mouseup', handleGlobalMouseUp)
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp)
  }, [handleGlobalMouseUp])

  const applyStatus = (status: DayStatus | null) => {
    if (selectedDates.length > 0) {
      onSetStatus?.(selectedDates, status)
    }
    setShowStatusMenu(false)
    setSelectedDates([])
    setPendingStatus('work')
  }

  return (
    <div className="relative select-none" onMouseLeave={handleGlobalMouseUp}>
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4 px-1">
        {Object.entries(STATUS_COLORS).map(([status, cfg]) => (
          <div key={status} className="flex items-center gap-1.5 text-sm text-gray-600">
            <span className={`inline-block w-3 h-3 rounded-full ${cfg.dot}`} />
            {cfg.label}
          </div>
        ))}
        {!isReadOnly && currentUserId && (
          <span className="text-xs text-gray-400 ml-2">• Kliknij dzień aby zmienić status · Przeciągnij aby zaznaczyć zakres</span>
        )}
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS_PL.map(day => (
          <div key={day} className={`text-center text-xs font-semibold py-2 ${day === 'Sob' || day === 'Nie' ? 'text-red-400' : 'text-gray-500'}`}>
            {day}
          </div>
        ))}
      </div>

      {/* Calendar days */}
      <div className="grid grid-cols-7 gap-0.5">
        {days.map(day => {
          const inMonth = isSameMonth(day, currentDate)
          const today = isToday(day)
          const weekend = isWeekend(day)
          const dayEntries = getAvailabilityForDay(day)
          const inDrag = isDragging && isInDragRange(day)
          const currentStatus = getCurrentUserStatus(day)

          return (
            <div
              key={day.toISOString()}
              className={`
                min-h-[80px] md:min-h-[100px] p-1 rounded-lg border transition-colors cursor-pointer
                ${!inMonth ? 'opacity-30' : ''}
                ${today ? 'border-indigo-400 border-2' : 'border-gray-100'}
                ${weekend && inMonth ? 'bg-gray-50' : 'bg-white'}
                ${inDrag ? 'ring-2 ring-indigo-400 bg-indigo-50' : ''}
                ${!isReadOnly && inMonth ? 'hover:bg-indigo-50' : ''}
              `}
              onMouseDown={() => handleMouseDown(day)}
              onMouseEnter={() => handleMouseEnter(day)}
              onMouseUp={() => handleMouseUp(day)}
            >
              {/* Day number */}
              <div className={`
                text-xs font-bold mb-1 w-6 h-6 flex items-center justify-center rounded-full
                ${today ? 'bg-indigo-600 text-white' : weekend && inMonth ? 'text-red-400' : 'text-gray-700'}
              `}>
                {format(day, 'd')}
              </div>

              {/* My status badge */}
              {currentStatus && inMonth && !isReadOnly && (
                <div className={`text-xs px-1 py-0.5 rounded font-medium mb-0.5 ${STATUS_COLORS[currentStatus].bg} ${STATUS_COLORS[currentStatus].text}`}>
                  {STATUS_COLORS[currentStatus].label}
                </div>
              )}

              {/* Other users' dots */}
              <div className="flex flex-wrap gap-0.5 mt-0.5">
                {dayEntries
                  .filter(e => isReadOnly ? true : e.user_id !== currentUserId)
                  .map(entry => {
                    const color = entry.profiles?.color || 'bg-blue-500'
                    const name = entry.profiles?.full_name || 'Użytkownik'
                    const statusCfg = STATUS_COLORS[entry.status]
                    return (
                      <div
                        key={entry.id}
                        title={`${name}: ${statusCfg.label}`}
                        className={`
                          flex items-center gap-1 text-xs px-1 py-0.5 rounded-full
                          ${statusCfg.bg} ${statusCfg.text}
                        `}
                      >
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${getUserColor(color)}`} />
                        <span className="hidden sm:inline truncate max-w-[60px]">{name.split(' ')[0]}</span>
                      </div>
                    )
                  })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Status selection menu for drag */}
      {showStatusMenu && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setShowStatusMenu(false)}>
          <div ref={menuRef} className="bg-white rounded-xl shadow-2xl p-6 w-80" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold text-gray-800 mb-1">Ustaw status dla {selectedDates.length} dni</h3>
            <p className="text-sm text-gray-500 mb-4">
              {format(selectedDates[0], 'd MMM', { locale: pl })} – {format(selectedDates[selectedDates.length - 1], 'd MMM yyyy', { locale: pl })}
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => applyStatus('work')}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-lg bg-green-50 hover:bg-green-100 text-green-800 font-medium transition-colors"
              >
                <span className="w-3 h-3 rounded-full bg-green-500" />
                Praca
              </button>
              <button
                onClick={() => applyStatus('vacation')}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 font-medium transition-colors"
              >
                <span className="w-3 h-3 rounded-full bg-orange-500" />
                Urlop
              </button>
              <button
                onClick={() => applyStatus(null)}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-600 font-medium transition-colors"
              >
                <span className="w-3 h-3 rounded-full bg-gray-300" />
                Wyczyść
              </button>
              <button
                onClick={() => { setShowStatusMenu(false); setSelectedDates([]) }}
                className="text-sm text-gray-400 hover:text-gray-600 mt-1 transition-colors"
              >
                Anuluj
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
