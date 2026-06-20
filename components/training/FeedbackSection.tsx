'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'

interface FeedbackRecord {
  id: string
  player_id: string
  content: string
  rating: number | null
}

export default function FeedbackSection({
  sessionId,
  players,
  initialFeedbacks,
  coachId,
  canEdit,
}: {
  sessionId: string
  players: Profile[]
  initialFeedbacks: FeedbackRecord[]
  coachId: string
  canEdit: boolean
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [feedbacks, setFeedbacks] = useState<Record<string, { content: string; rating: number }>>(
    Object.fromEntries(initialFeedbacks.map(f => [f.player_id, { content: f.content, rating: f.rating ?? 3 }]))
  )
  const [saving, setSaving] = useState<string | null>(null)

  async function save(playerId: string) {
    const fb = feedbacks[playerId]
    if (!fb?.content.trim()) return
    setSaving(playerId)
    const supabase = createClient()
    const existing = initialFeedbacks.find(f => f.player_id === playerId)
    if (existing) {
      await supabase.from('player_feedback').update({ content: fb.content, rating: fb.rating }).eq('id', existing.id)
    } else {
      await supabase.from('player_feedback').insert({
        session_id: sessionId, player_id: playerId, coach_id: coachId,
        content: fb.content, rating: fb.rating,
      })
    }
    setSaving(null)
    startTransition(() => router.refresh())
  }

  if (!canEdit) {
    return (
      <div>
        <h2 className="font-semibold text-gray-900 mb-4">선수별 피드백</h2>
        {initialFeedbacks.length > 0 ? (
          <div className="space-y-3">
            {initialFeedbacks.map(f => {
              const player = players.find(p => p.id === f.player_id)
              return (
                <div key={f.id} className="border-l-2 border-emerald-300 pl-3">
                  <p className="text-sm font-medium text-gray-700">{player?.full_name}</p>
                  <p className="text-sm text-gray-600 mt-1">{f.content}</p>
                  {f.rating && <p className="text-xs text-yellow-500 mt-1">{'⭐'.repeat(f.rating)}</p>}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-400">피드백 없음</p>
        )}
      </div>
    )
  }

  return (
    <div>
      <h2 className="font-semibold text-gray-900 mb-4">선수별 피드백</h2>
      <div className="space-y-4">
        {players.map(p => {
          const fb = feedbacks[p.id] ?? { content: '', rating: 3 }
          return (
            <div key={p.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold">{p.full_name}</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map(r => (
                    <button
                      key={r}
                      onClick={() => setFeedbacks(prev => ({ ...prev, [p.id]: { ...fb, rating: r } }))}
                      className={`text-lg ${r <= fb.rating ? 'text-yellow-400' : 'text-gray-200'} hover:text-yellow-400 transition-colors`}
                    >⭐</button>
                  ))}
                </div>
              </div>
              <textarea
                className="input h-20 resize-none text-sm"
                placeholder={`${p.full_name} 선수에 대한 피드백을 입력하세요`}
                value={fb.content}
                onChange={e => setFeedbacks(prev => ({ ...prev, [p.id]: { ...fb, content: e.target.value } }))}
              />
              <button
                onClick={() => save(p.id)}
                disabled={saving === p.id || !fb.content.trim()}
                className="mt-2 text-sm text-emerald-600 hover:text-emerald-700 font-medium disabled:opacity-40"
              >
                {saving === p.id ? '저장 중...' : '저장'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
