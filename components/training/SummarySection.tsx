'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function SummarySection({
  sessionId,
  initialSummary,
  canEdit,
}: {
  sessionId: string
  initialSummary: string | null
  canEdit: boolean
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [summary, setSummary] = useState(initialSummary ?? '')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    const supabase = createClient()
    await supabase.from('training_sessions').update({ summary }).eq('id', sessionId)
    setSaving(false)
    setEditing(false)
    startTransition(() => router.refresh())
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-gray-900">종합 피드백</h2>
        {canEdit && !editing && (
          <button onClick={() => setEditing(true)} className="text-sm text-emerald-600 hover:underline">
            {summary ? '수정' : '작성'}
          </button>
        )}
      </div>

      {editing ? (
        <div>
          <textarea
            className="input h-32 resize-none"
            placeholder="오늘 훈련에 대한 종합 피드백을 입력하세요"
            value={summary}
            onChange={e => setSummary(e.target.value)}
            autoFocus
          />
          <div className="flex gap-2 mt-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? '저장 중...' : '저장'}
            </button>
            <button onClick={() => { setSummary(initialSummary ?? ''); setEditing(false) }} className="btn-secondary">
              취소
            </button>
          </div>
        </div>
      ) : summary ? (
        <p className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg">{summary}</p>
      ) : (
        <p className="text-sm text-gray-400">종합 피드백이 아직 없습니다.</p>
      )}
    </div>
  )
}
