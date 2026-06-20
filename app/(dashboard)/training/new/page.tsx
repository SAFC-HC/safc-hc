'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NewTrainingPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    title: '', session_date: new Date().toISOString().split('T')[0],
    location: '', duration_minutes: '', weather: '', program: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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

    const { data: session, error: err } = await supabase.from('training_sessions').insert({
      team_id: me.team_id,
      title: form.title,
      session_date: form.session_date,
      location: form.location || null,
      duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
      weather: form.weather || null,
      program: form.program || null,
      created_by: user.id,
    }).select().single()

    if (err) { setError(err.message); setLoading(false); return }
    router.push(`/training/${session.id}`)
  }

  return (
    <div className="max-w-2xl">
      <div className="page-header">
        <h1 className="page-title">훈련 기록</h1>
        <Link href="/training" className="btn-secondary">취소</Link>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">훈련 제목 *</label>
            <input className="input" placeholder="예: 패스 & 압박 훈련" value={form.title} onChange={e => set('title', e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">날짜 *</label>
              <input type="date" className="input" value={form.session_date} onChange={e => set('session_date', e.target.value)} required />
            </div>
            <div>
              <label className="label">시간 (분)</label>
              <input type="number" className="input" placeholder="90" value={form.duration_minutes} onChange={e => set('duration_minutes', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">장소</label>
              <input className="input" placeholder="예: 제1구장" value={form.location} onChange={e => set('location', e.target.value)} />
            </div>
            <div>
              <label className="label">날씨</label>
              <input className="input" placeholder="예: 맑음, 25°C" value={form.weather} onChange={e => set('weather', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">훈련 프로그램 (계획)</label>
            <textarea className="input h-32 resize-none" placeholder="훈련 전 계획한 프로그램을 입력하세요" value={form.program} onChange={e => set('program', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? '저장 중...' : '훈련 세션 생성'}
          </button>
        </form>
      </div>
    </div>
  )
}
