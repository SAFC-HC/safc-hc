'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function NoticeReadButton({
  noticeId,
  playerId,
  alreadyRead,
}: {
  noticeId: string
  playerId: string
  alreadyRead: boolean
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [read, setRead] = useState(alreadyRead)

  async function markRead() {
    if (read) return
    setRead(true)
    const supabase = createClient()
    await supabase.from('notice_reads').insert({ notice_id: noticeId, player_id: playerId })
    startTransition(() => router.refresh())
  }

  return (
    <div className="card text-center">
      {read ? (
        <div className="text-emerald-600">
          <div className="text-3xl mb-2">✓</div>
          <p className="font-medium">확인했습니다</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-3">공지를 읽으셨나요?</p>
          <button onClick={markRead} className="btn-primary">
            확인 완료
          </button>
        </>
      )}
    </div>
  )
}
