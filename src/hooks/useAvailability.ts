import { useState, useEffect, useCallback } from 'react'
import { supabase, Availability, DayStatus } from '../lib/supabase'
import { format } from 'date-fns'

export function useAvailability(year: number, month: number) {
  const [availability, setAvailability] = useState<Availability[]>([])
  const [loading, setLoading] = useState(true)

  const startDate = format(new Date(year, month, 1), 'yyyy-MM-dd')
  const endDate = format(new Date(year, month + 1, 0), 'yyyy-MM-dd')

  const fetchAvailability = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('availability')
      .select('*, profiles(id, full_name, email, role, color, created_at)')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date')

    if (!error && data) {
      setAvailability(data as Availability[])
    }
    setLoading(false)
  }, [startDate, endDate])

  useEffect(() => {
    fetchAvailability()

    const channel = supabase
      .channel(`availability-${year}-${month}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'availability',
          filter: `date=gte.${startDate}`,
        },
        () => {
          fetchAvailability()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchAvailability, year, month, startDate])

  const setDayStatus = async (userId: string, date: Date, status: DayStatus | null) => {
    const dateStr = format(date, 'yyyy-MM-dd')

    if (status === null) {
      await supabase
        .from('availability')
        .delete()
        .eq('user_id', userId)
        .eq('date', dateStr)
    } else {
      await supabase
        .from('availability')
        .upsert(
          { user_id: userId, date: dateStr, status },
          { onConflict: 'user_id,date' }
        )
    }
  }

  const setRangeStatus = async (userId: string, dates: Date[], status: DayStatus | null) => {
    if (dates.length === 0) return

    const dateStrings = dates.map(d => format(d, 'yyyy-MM-dd'))

    if (status === null) {
      for (const dateStr of dateStrings) {
        await supabase
          .from('availability')
          .delete()
          .eq('user_id', userId)
          .eq('date', dateStr)
      }
    } else {
      const records = dateStrings.map(dateStr => ({
        user_id: userId,
        date: dateStr,
        status,
      }))
      await supabase
        .from('availability')
        .upsert(records, { onConflict: 'user_id,date' })
    }
    await fetchAvailability()
  }

  return { availability, loading, setDayStatus, setRangeStatus, refetch: fetchAvailability }
}
