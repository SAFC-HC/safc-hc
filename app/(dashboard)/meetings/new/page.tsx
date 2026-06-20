'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NewMeetingPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    title: '', meeting_date: new Date().toISOString().split('T')[0],
    content: '', action_items: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: me } = await supabase.from('profiles').select('team_id').eq('id', user.id).single()
    if (!me) return

    const { data: meeting, error: err } = await supabase.from('staff_meetings').insert({
      team_id: me.team_id,
      title: form.title,
      meeting_date: form.meeting_date,
      content: form.content || null,
      action_items: form.action_items || null,
      created_by: user.id,
    }).select().single()

    if (err) { setError(err.message); setLoading(false); return }
    router.push(`/meetings/${meeting.id}`)
  }

  return (
    <div className="max-w-2xl">
      <div className="page-header">
        <h1 className="page-title">미팅 기록</h1>
        <Link href="/meetings" className="btn-secondary">취소</Link>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">제목 *</label>
            <input className="input" placeholder="예: 월간 전술 미팅" value={form.title} onChange={e => set('title', e.target.value)} required />
          </div>
          <div>
            <label className="label">날짜</label>
            <input type="date" className="input" value={form.meeting_date} onChange={e => set('meeting_date', e.target.value)} />
          </div>
          <div>
            <label className="label">미팅 내용</label>
            <textarea className="input h-36 resize-none" placeholder="논의한 내용을 입력하세요" value={form.content} onChange={e => set('content', e.target.value)} />
          </div>
          <div>
            <label className="label">액션 아이템</label>
            <textarea className="input h-24 resize-none" placeholder="후속 조치 사항을 입력하세요" value={form.action_items} onChange={e => set('action_items', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? '저장 중...' : '미팅 기록 저장'}
          </button>
        </form>
      </div>
    </div>
  )
}
