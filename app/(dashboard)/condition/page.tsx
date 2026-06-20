import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ConditionForm from '@/components/condition/ConditionForm'
import { formatDate } from '@/lib/utils'

const CONDITION_EMOJI = ['', '😫', '😞', '😐', '😊', '😁']
const CONDITION_COLOR = ['', 'text-red-500', 'text-orange-400', 'text-yellow-500', 'text-emerald-500', 'text-emerald-600']

export default async function ConditionPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  if (!me) redirect('/login')

  const today = new Date().toISOString().split('T')[0]

  if (me.role === 'player') {
    // 선수: 오늘 컨디션 입력 폼 + 최근 7일 기록
    const { data: todayLog } = await supabase
      .from('condition_logs')
      .select('*')
      .eq('player_id', user.id)
      .eq('log_date', today)
      .single()

    const { data: recentLogs } = await supabase
      .from('condition_logs')
      .select('*')
      .eq('player_id', user.id)
      .order('log_date', { ascending: false })
      .limit(7)

    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">컨디션 체크</h1>
          <span className="text-sm text-gray-400">{formatDate(today)}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">
              {todayLog ? '오늘 기록 수정' : '오늘 컨디션 입력'}
            </h2>
            <ConditionForm
              playerId={user.id}
              teamId={me.team_id}
              today={today}
              existing={todayLog}
            />
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">최근 7일</h2>
            {recentLogs && recentLogs.length > 0 ? (
              <div className="space-y-3">
                {recentLogs.map(log => (
                  <div key={log.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{formatDate(log.log_date)}</p>
                      {log.pain_area && (
                        <p className="text-xs text-red-400 mt-0.5">통증: {log.pain_area}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-right">
                      <div>
                        <p className="text-xs text-gray-400">컨디션</p>
                        <span className={`text-xl ${CONDITION_COLOR[log.condition]}`}>{CONDITION_EMOJI[log.condition]}</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">피로도</p>
                        <p className="text-sm font-bold text-orange-500">{log.fatigue}/5</p>
                      </div>
                      {log.rpe && (
                        <div>
                          <p className="text-xs text-gray-400">RPE</p>
                          <p className="text-sm font-bold text-blue-500">{log.rpe}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">최근 기록이 없습니다.</p>
            )}
          </div>
        </div>
      </div>
    )
  }

  // 코치/감독: 팀 전체 컨디션 현황
  const { data: players } = await supabase
    .from('profiles')
    .select('id, full_name, jersey_number, position')
    .eq('team_id', me.team_id)
    .eq('role', 'player')
    .order('jersey_number')

  const playerIds = players?.map(p => p.id) ?? []

  const { data: todayLogs } = playerIds.length > 0
    ? await supabase.from('condition_logs').select('*').in('player_id', playerIds).eq('log_date', today)
    : { data: [] }

  const { data: recentLogs } = playerIds.length > 0
    ? await supabase
        .from('condition_logs')
        .select('*')
        .in('player_id', playerIds)
        .gte('log_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
        .order('log_date', { ascending: false })
    : { data: [] }

  const logMap = new Map((todayLogs ?? []).map(l => [l.player_id, l]))

  const avgCondition = todayLogs && todayLogs.length > 0
    ? (todayLogs.reduce((s, l) => s + l.condition, 0) / todayLogs.length).toFixed(1)
    : null

  const painCount = (todayLogs ?? []).filter(l => l.pain_area).length
  const checkedCount = todayLogs?.length ?? 0
  const totalCount = players?.length ?? 0

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">팀 컨디션 현황</h1>
        <span className="text-sm text-gray-400">{formatDate(today)}</span>
      </div>

      {/* 요약 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card text-center">
          <p className="text-3xl font-bold text-emerald-600">{checkedCount}<span className="text-lg text-gray-400">/{totalCount}</span></p>
          <p className="text-sm text-gray-500 mt-1">오늘 체크인</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-emerald-600">{avgCondition ?? '-'}</p>
          <p className="text-sm text-gray-500 mt-1">평균 컨디션</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-red-500">{painCount}</p>
          <p className="text-sm text-gray-500 mt-1">통증 보고</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-gray-400">{totalCount - checkedCount}</p>
          <p className="text-sm text-gray-500 mt-1">미체크</p>
        </div>
      </div>

      {/* 선수별 오늘 현황 */}
      <div className="card mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">선수별 오늘 컨디션</h2>
        <div className="space-y-2">
          {players?.map(p => {
            const log = logMap.get(p.id)
            return (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600">
                    {p.jersey_number ?? '?'}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{p.full_name}</p>
                    {log?.pain_area && (
                      <p className="text-xs text-red-400">⚠️ {log.pain_area}</p>
                    )}
                  </div>
                </div>
                {log ? (
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-xs text-gray-400">컨디션</p>
                      <span className={`text-xl ${CONDITION_COLOR[log.condition]}`}>{CONDITION_EMOJI[log.condition]}</span>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-400">피로</p>
                      <p className={`text-sm font-bold ${log.fatigue >= 4 ? 'text-red-500' : log.fatigue >= 3 ? 'text-yellow-500' : 'text-green-500'}`}>
                        {log.fatigue}/5
                      </p>
                    </div>
                    {log.rpe && (
                      <div className="text-center">
                        <p className="text-xs text-gray-400">RPE</p>
                        <p className="text-sm font-bold text-blue-500">{log.rpe}</p>
                      </div>
                    )}
                    {log.memo && (
                      <div className="max-w-40 hidden md:block">
                        <p className="text-xs text-gray-500 truncate">{log.memo}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="badge badge-gray">미입력</span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 통증 보고 선수 */}
      {painCount > 0 && (
        <div className="card border-l-4 border-red-400">
          <h2 className="font-semibold text-red-600 mb-3">⚠️ 통증 보고 선수</h2>
          <div className="space-y-2">
            {(todayLogs ?? []).filter(l => l.pain_area).map(log => {
              const player = players?.find(p => p.id === log.player_id)
              return (
                <div key={log.id} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{player?.full_name}</span>
                  <div className="text-right">
                    <span className="text-sm text-red-600">{log.pain_area}</span>
                    {log.pain_level && <span className="text-xs text-gray-400 ml-2">강도 {log.pain_level}/5</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
