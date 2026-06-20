'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile, AttendanceStatus } from '@/lib/types'

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; color: string }[] = [
  { value: 'present', label: '출석', color: 'bg-emerald-500' },
  { value: 'late',    label: '지각', color: 'bg-yellow-500' },
  { value: 'absent',  label: '결석', color: 'bg-red-500' },
  { value: 'excused', label: '공결', color: 'bg-gray-400' },
]

interface AttendanceRecord {
  player_id: string
  status: AttendanceStatus
}

export default function AttendanceSection({
  sessionId,
  players,
  initialAttendance,
  canEdit,
}: {
  sessionId: string
  players: Profile[]
  initialAttendance: AttendanceRecord[]
  canEdit: boolean
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>(
    Object.fromEntries(initialAttendance.map(a => [a.player_id, a.status]))
  )

  async function toggle(playerId: string, status: AttendanceStatus) {
    if (!canEdit) return
    setAttendance(prev => ({ ...prev, [playerId]: status }))
    const supabase = createClient()
    await supabase.from('attendance').upsert(
      { session_id: sessionId, player_id: playerId, status },
      { onConflict: 'session_id,player_id' }
    )
    startTransition(() => router.refresh())
  }

  return (
    <div>
      <h2 className="font-semibold text-gray-900 mb-4">참석 현황 ({players.length}명)</h2>
      <div className="space-y-2">
        {players.map(p => {
          const current = attendance[p.id] ?? 'absent'
          return (
            <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600">
                  {p.jersey_number ?? '?'}
                </div>
                <span className="text-sm font-medium">{p.full_name}</span>
              </div>
              {canEdit ? (
                <div className="flex gap-1">
                  {STATUS_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => toggle(p.id, opt.value)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                        current === opt.value
                          ? `${opt.color} text-white`
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              ) : (
                <span className={`badge ${
                  current === 'present' ? 'badge-green' :
                  current === 'late' ? 'badge-yellow' :
                  current === 'excused' ? 'badge-gray' : 'badge-red'
                }`}>
                  {STATUS_OPTIONS.find(o => o.value === current)?.label}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
