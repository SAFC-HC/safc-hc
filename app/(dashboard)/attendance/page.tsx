import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatDateShort, ATTENDANCE_LABELS } from '@/lib/utils'

export default async function AttendancePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me || me.role === 'player') redirect('/dashboard')

  const [{ data: players }, { data: sessions }, { data: allAttendance }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, jersey_number').eq('team_id', me.team_id).eq('role', 'player').order('jersey_number'),
    supabase.from('training_sessions').select('id, title, session_date').eq('team_id', me.team_id).order('session_date', { ascending: false }).limit(15),
    supabase.from('attendance').select('*').in('session_id', []),
  ])

  // 출석 데이터를 세션 ID 목록으로 다시 조회
  const sessionIds = sessions?.map(s => s.id) ?? []
  const { data: attendance } = sessionIds.length > 0
    ? await supabase.from('attendance').select('*').in('session_id', sessionIds)
    : { data: [] }

  const attendanceMap = new Map<string, string>()
  attendance?.forEach(a => attendanceMap.set(`${a.session_id}:${a.player_id}`, a.status))

  const statusColor: Record<string, string> = {
    present: 'bg-emerald-500',
    late: 'bg-yellow-400',
    absent: 'bg-red-400',
    excused: 'bg-gray-300',
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">참석 현황</h1>
      </div>

      <div className="card overflow-x-auto">
        {sessions && sessions.length > 0 && players && players.length > 0 ? (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left py-2 pr-4 font-medium text-gray-500 whitespace-nowrap sticky left-0 bg-white">선수</th>
                {sessions.map(s => (
                  <th key={s.id} className="text-center py-2 px-2 font-medium text-gray-500 whitespace-nowrap min-w-[60px]">
                    {formatDateShort(s.session_date)}
                  </th>
                ))}
                <th className="text-center py-2 px-2 font-medium text-gray-500 whitespace-nowrap">참석률</th>
              </tr>
            </thead>
            <tbody>
              {players.map(p => {
                const playerAttendance = sessions.map(s => attendanceMap.get(`${s.id}:${p.id}`) ?? null)
                const present = playerAttendance.filter(a => a === 'present' || a === 'late').length
                const total = playerAttendance.filter(a => a !== null).length
                const rate = total > 0 ? Math.round((present / total) * 100) : 0
                return (
                  <tr key={p.id} className="border-t border-gray-100">
                    <td className="py-2 pr-4 font-medium sticky left-0 bg-white whitespace-nowrap">
                      <span className="text-gray-400 mr-2 text-xs">#{p.jersey_number}</span>
                      {p.full_name}
                    </td>
                    {sessions.map(s => {
                      const status = attendanceMap.get(`${s.id}:${p.id}`)
                      return (
                        <td key={s.id} className="py-2 px-2 text-center">
                          {status ? (
                            <span
                              className={`inline-block w-5 h-5 rounded-full ${statusColor[status] ?? 'bg-gray-200'}`}
                              title={ATTENDANCE_LABELS[status]}
                            />
                          ) : (
                            <span className="inline-block w-5 h-5 rounded-full bg-gray-100" title="미기록" />
                          )}
                        </td>
                      )
                    })}
                    <td className="py-2 px-2 text-center">
                      <span className={`font-semibold ${rate >= 80 ? 'text-emerald-600' : rate >= 60 ? 'text-yellow-600' : 'text-red-500'}`}>
                        {rate}%
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <p className="text-gray-400 text-center py-8">데이터가 없습니다.</p>
        )}

        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> 출석</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-400 inline-block" /> 지각</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-400 inline-block" /> 결석</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-gray-300 inline-block" /> 공결</span>
        </div>
      </div>
    </div>
  )
}
