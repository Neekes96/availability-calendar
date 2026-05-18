import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type UserRole = 'admin' | 'user'
export type DayStatus = 'work' | 'vacation'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: UserRole
  color: string
  created_at: string
}

export interface Availability {
  id: string
  user_id: string
  date: string
  status: DayStatus
  created_at: string
  profiles?: Profile
}
