import React, { useState, useEffect } from 'react'
import { supabase, Profile, UserRole } from '../lib/supabase'
import { UserPlus, Trash2, Edit2, Check, X, Shield, User as UserIcon } from 'lucide-react'

const AVAILABLE_COLORS = [
  { value: 'bg-blue-500', label: 'Niebieski' },
  { value: 'bg-purple-500', label: 'Fioletowy' },
  { value: 'bg-pink-500', label: 'Różowy' },
  { value: 'bg-teal-500', label: 'Turkusowy' },
  { value: 'bg-yellow-500', label: 'Żółty' },
  { value: 'bg-red-500', label: 'Czerwony' },
  { value: 'bg-indigo-500', label: 'Indygo' },
  { value: 'bg-cyan-500', label: 'Cyjan' },
]

interface AdminPanelProps {
  currentUserId: string
}

export default function AdminPanel({ currentUserId }: AdminPanelProps) {
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editData, setEditData] = useState<Partial<Profile>>({})
  const [showAddForm, setShowAddForm] = useState(false)
  const [newUser, setNewUser] = useState({ email: '', password: '', full_name: '', role: 'user' as UserRole, color: 'bg-blue-500' })
  const [addError, setAddError] = useState('')
  const [addLoading, setAddLoading] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const fetchUsers = async () => {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*').order('full_name')
    if (data) setUsers(data as Profile[])
    setLoading(false)
  }

  useEffect(() => { fetchUsers() }, [])

  const startEdit = (user: Profile) => {
    setEditingId(user.id)
    setEditData({ full_name: user.full_name, role: user.role, color: user.color })
  }

  const saveEdit = async (userId: string) => {
    await supabase.from('profiles').update(editData).eq('id', userId)
    setEditingId(null)
    fetchUsers()
  }

  const deleteUser = async (userId: string) => {
    await supabase.from('availability').delete().eq('user_id', userId)
    await supabase.from('profiles').delete().eq('id', userId)
    const { error } = await supabase.auth.admin.deleteUser(userId)
    if (error) {
      // If admin API not available, just remove profile
      console.warn('Could not delete auth user:', error.message)
    }
    setDeleteConfirm(null)
    fetchUsers()
  }

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddError('')
    setAddLoading(true)

    const { data, error } = await supabase.auth.signUp({
      email: newUser.email,
      password: newUser.password,
      options: {
        data: { full_name: newUser.full_name }
      }
    })

    if (error) {
      setAddError(error.message)
      setAddLoading(false)
      return
    }

    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        email: newUser.email,
        full_name: newUser.full_name,
        role: newUser.role,
        color: newUser.color,
      })
    }

    setNewUser({ email: '', password: '', full_name: '', role: 'user', color: 'bg-blue-500' })
    setShowAddForm(false)
    setAddLoading(false)
    fetchUsers()
  }

  if (loading) return (
    <div className="flex justify-center py-12">
      <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Shield className="w-5 h-5 text-indigo-600" />
          Panel Administratora
        </h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          Dodaj użytkownika
        </button>
      </div>

      {/* Add user form */}
      {showAddForm && (
        <form onSubmit={addUser} className="bg-indigo-50 border border-indigo-200 rounded-xl p-6 mb-6">
          <h3 className="font-semibold text-gray-800 mb-4">Nowy użytkownik</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Imię i nazwisko</label>
              <input
                type="text"
                value={newUser.full_name}
                onChange={e => setNewUser({ ...newUser, full_name: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Jan Kowalski"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={newUser.email}
                onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="jan@firma.pl"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hasło</label>
              <input
                type="password"
                value={newUser.password}
                onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                required
                minLength={6}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="min. 6 znaków"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rola</label>
              <select
                value={newUser.role}
                onChange={e => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="user">Użytkownik</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Kolor</label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_COLORS.map(c => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() => setNewUser({ ...newUser, color: c.value })}
                    className={`w-7 h-7 rounded-full ${c.value} ${newUser.color === c.value ? 'ring-2 ring-offset-2 ring-gray-600' : ''} transition-all`}
                  />
                ))}
              </div>
            </div>
          </div>
          {addError && <p className="text-red-600 text-sm mt-3">{addError}</p>}
          <div className="flex gap-3 mt-4">
            <button
              type="submit"
              disabled={addLoading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {addLoading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
              Dodaj
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Anuluj
            </button>
          </div>
        </form>
      )}

      {/* Users list */}
      <div className="space-y-3">
        {users.map(user => (
          <div key={user.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold text-sm ${user.color}`}>
              {user.full_name?.[0]?.toUpperCase() || '?'}
            </div>

            {editingId === user.id ? (
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={editData.full_name || ''}
                  onChange={e => setEditData({ ...editData, full_name: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <select
                  value={editData.role || 'user'}
                  onChange={e => setEditData({ ...editData, role: e.target.value as UserRole })}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="user">Użytkownik</option>
                  <option value="admin">Administrator</option>
                </select>
                <div className="flex gap-1.5 items-center">
                  {AVAILABLE_COLORS.map(c => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.label}
                      onClick={() => setEditData({ ...editData, color: c.value })}
                      className={`w-6 h-6 rounded-full ${c.value} ${editData.color === c.value ? 'ring-2 ring-offset-1 ring-gray-600' : ''}`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-800 truncate">{user.full_name}</span>
                  {user.role === 'admin' ? (
                    <span className="inline-flex items-center gap-1 text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">
                      <Shield className="w-3 h-3" /> Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      <UserIcon className="w-3 h-3" /> Użytkownik
                    </span>
                  )}
                  {user.id === currentUserId && (
                    <span className="text-xs text-indigo-500 font-medium">(Ty)</span>
                  )}
                </div>
                <p className="text-sm text-gray-500 truncate">{user.email}</p>
              </div>
            )}

            <div className="flex items-center gap-2 flex-shrink-0">
              {editingId === user.id ? (
                <>
                  <button onClick={() => saveEdit(user.id)} className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"><Check className="w-4 h-4" /></button>
                  <button onClick={() => setEditingId(null)} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"><X className="w-4 h-4" /></button>
                </>
              ) : (
                <>
                  <button onClick={() => startEdit(user)} className="p-1.5 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors" title="Edytuj"><Edit2 className="w-4 h-4" /></button>
                  {user.id !== currentUserId && (
                    deleteConfirm === user.id ? (
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-red-600">Usuń?</span>
                        <button onClick={() => deleteUser(user.id)} className="p-1 text-red-600 hover:bg-red-50 rounded"><Check className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setDeleteConfirm(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ) : (
                      <button onClick={() => setDeleteConfirm(user.id)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors" title="Usuń"><Trash2 className="w-4 h-4" /></button>
                    )
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
