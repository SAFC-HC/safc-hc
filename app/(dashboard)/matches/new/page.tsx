'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NewMatchPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    opponent: '',
    match_date: new Date().toISOString().slice(0, 16),
    location: '',
    is_home: true,
    result: 'upcoming',
    goals_for: '',
    goals_against: '',
    notes: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function set(field: string, value: string | boolean) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const isPlayed = form.result !== 'upcoming'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: me } = await supabase.from('profiles').select('team_id').eq('id', user.id).single()
    if (!me) return

    const { data: match, error: err } = await supabase.from('matches').insert({
      team_id: me.team_id,
      opponent: form.opponent,
      match_date: form.match_date,
      location: form.location || null,
      is_home: form.is_home,
      result: form.result,
      goals_for: isPlayed ? parseInt(form.goals_for || '0') : 0,
      goals_against: isPlayed ? parseInt(form.goals_against || '0') : 0,
      notes: form.notes || null,
      created_by: user.id,
    }).select().single()

    if (err) { setError(err.message); setLoading(false); return }
    router.push(`/matches/${match.id}`)
  }

  return (
    <div className="max-w-lg">
      <div className="page-header">
        <h1 className="page-title">경기 등록</h1>
        <Link href="/matches" className="btn-secondary">취소</Link>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">상대 팀 *</label>
            <input className="input" placeholder="예: 서울FC" value={form.opponent} onChange={e => set('opponent', e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">일시 *</label>
              <input type="datetime-local" className="input" value={form.match_date} onChange={e => set('match_date', e.target.value)} required />
            </div>
            <div>
              <label className="label">장소</label>
              <input className="input" placeholder="경기장명" value={form.location} onChange={e => set('location', e.target.value)} />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="label mb-0">홈/원정</label>
            <div className="flex rounded-lg overflow-hidden border border-gray-300">
              <button
                type="button"
                onClick={() => set('is_home', true)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${form.is_home ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >홈</button>
              <button
                type="button"
                onClick={() => set('is_home', false)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${!form.is_home ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >원정</button>
            </div>
          </div>

          <div>
            <label className="label">결과</label>
            <div className="flex gap-2">
              {[
                { v: 'upcoming', l: '예정' },
                { v: 'win', l: '승' },
                { v: 'draw', l: '무' },
                { v: 'loss', l: '패' },
              ].map(opt => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => set('result', opt.v)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    form.result === opt.v
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
          </div>

          {isPlayed && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">득점</label>
                <input type="number" className="input" min={0} value={form.goals_for} onChange={e => set('goals_for', e.target.value)} />
              </div>
              <div>
                <label className="label">실점</label>
                <input type="number" className="input" min={0} value={form.goals_against} onChange={e => set('goals_against', e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label className="label">메모</label>
            <textarea className="input h-24 resize-none" placeholder="경기 관련 메모" value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? '저장 중...' : '경기 등록'}
          </button>
        </form>
      </div>
    </div>
  )
}
