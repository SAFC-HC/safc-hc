'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NewInjuryPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultPlayer = searchParams.get('player') ?? ''

  const [players, setPlayers] = useState<{ id: string; full_name: string }[]>([])
  const [form, setForm] = useState({
    player_id: defaultPlayer, body_part: '', severity: 'mild',
    description: '', injured_at: new Date().toISOString().split('T')[0],
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: me } = await supabase.from('profiles').select('team_id').eq('id', (await supabase.auth.getUser()).data.user!.id).single()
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

    const { error: err } = await supabase.from('injuries').insert({
      team_id: me.team_id,
      player_id: form.player_id,
      reported_by: user.id,
      body_part: form.body_part,
      severity: form.severity,
      description: form.description || null,
      injured_at: form.injured_at,
      is_recovered: false,
    })

    if (err) { setError(err.message); setLoading(false); return }
    router.push('/injuries')
  }

  return (
    <div className="max-w-lg">
      <div className="page-header">
        <h1 className="page-title">부상 기록</h1>
        <Link href="/injuries" className="btn-secondary">취소</Link>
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">부상 부위 *</label>
              <input className="input" placeholder="예: 왼쪽 발목" value={form.body_part} onChange={e => set('body_part', e.target.value)} required />
            </div>
            <div>
              <label className="label">심각도</label>
              <select className="input" value={form.severity} onChange={e => set('severity', e.target.value)}>
                <option value="mild">경미</option>
                <option value="moderate">중간</option>
                <option value="severe">심각</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">부상 날짜</label>
            <input type="date" className="input" value={form.injured_at} onChange={e => set('injured_at', e.target.value)} />
          </div>
          <div>
            <label className="label">상세 내용</label>
            <textarea className="input h-24 resize-none" placeholder="부상 경위, 증상 등" value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? '저장 중...' : '부상 기록'}
          </button>
        </form>
      </div>
    </div>
  )
}
