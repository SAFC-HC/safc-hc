'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NewNoticePage() {
  const router = useRouter()
  const [form, setForm] = useState({ title: '', content: '', is_important: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: me } = await supabase.from('profiles').select('team_id').eq('id', user.id).single()
    if (!me) return

    const { data: notice, error: err } = await supabase.from('notices').insert({
      team_id: me.team_id,
      title: form.title,
      content: form.content,
      is_important: form.is_important,
      created_by: user.id,
    }).select().single()

    if (err) { setError(err.message); setLoading(false); return }
    router.push(`/notices/${notice.id}`)
  }

  return (
    <div className="max-w-2xl">
      <div className="page-header">
        <h1 className="page-title">공지 작성</h1>
        <Link href="/notices" className="btn-secondary">취소</Link>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">제목 *</label>
            <input
              className="input"
              placeholder="공지 제목"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="label">내용 *</label>
            <textarea
              className="input h-48 resize-none"
              placeholder="공지 내용을 입력하세요"
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              required
            />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_important}
              onChange={e => setForm(f => ({ ...f, is_important: e.target.checked }))}
              className="w-4 h-4 accent-red-500"
            />
            <span className="text-sm font-medium text-gray-700">중요 공지로 표시</span>
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
            {loading ? '저장 중...' : '공지 게시'}
          </button>
        </form>
      </div>
    </div>
  )
}
