'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function TaskCompleteButton({ taskId }: { taskId: string }) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [done, setDone] = useState(false)

  async function complete() {
    setDone(true)
    const supabase = createClient()
    await supabase.from('individual_tasks').update({ status: 'completed' }).eq('id', taskId)
    startTransition(() => router.refresh())
  }

  return (
    <button
      onClick={complete}
      disabled={done}
      className="shrink-0 px-3 py-1.5 text-sm font-medium text-emerald-600 border border-emerald-300 rounded-lg hover:bg-emerald-50 transition-colors disabled:opacity-40"
    >
      완료
    </button>
  )
}
