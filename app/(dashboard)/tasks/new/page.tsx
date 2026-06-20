'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NewTaskPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultPlayer = searchParams.get('player') ?? ''

  const [players, setPlayers] = useState<{ id: string; full_name: string }[]>([])
  const [form, setForm] = useState({ player_id: defaultPlayer, title: '', description: '', due_date: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: me } = await supabase.from('profiles').select('team_id').eq('id', user.id).single()
      if (!me) return
      const { data } = await supabase.from('profiles').select('id, full_name').eq('team_id', me.team_id).eq('role', 'player').order('full_name')
      setPlayers(data ?? [])
    }
    load()
  }, [])

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: me } = await supabase.from('profiles').select('team_id').eq('id', user.id).single()
    if (!me) return

    const { error: err } = await supabase.from('individual_tasks').insert({
      team_id: me.team_id,
      player_id: form.player_id,
      assigned_by: user.id,
      title: form.title,
      description: form.description || null,
      due_date: form.due_date || null,
      status: 'pending',
    })

    if (err) { setError(err.message); setLoading(false); return }
    router.push('/tasks')
  }

  return (
    <div className="max-w-lg">
      <div className="page-header">
        <h1 className="page-title">과제 배정</h1>
        <Link href="/tasks" className="btn-secondary">취소</Link>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">선수 *</label>
            <select className="input" value={form.player_id} onChange={e => set('player_id', e.target.value)} required>
              <option value="">선택하세요</option>
              {players.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">과제 제목 *</label>
            <input className="input" placeholder="예: 하루 200개 패스 연습" value={form.title} onChange={e => set('title', e.target.value)} required />
          </div>
          <div>
            <label className="label">상세 설명</label>
            <textarea className="input h-24 resize-none" placeholder="과제 세부 내용" value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          <div>
            <label className="label">마감일</label>
            <input type="date" className="input" value={form.due_date} onChange={e => set('due_date', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? '저장 중...' : '과제 배정'}
          </button>
        </form>
      </div>
    </div>
  )
}
