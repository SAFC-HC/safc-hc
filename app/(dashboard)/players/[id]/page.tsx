import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate, POSITION_LABELS, SEVERITY_LABELS } from '@/lib/utils'

export default async function PlayerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const { data: player } = await supabase.from('profiles').select('*').eq('id', id).eq('team_id', me.team_id).single()
  if (!player) notFound()

  const [
    { data: feedbacks },
    { data: injuries },
    { data: tasks },
    { data: attendance },
  ] = await Promise.all([
    supabase.from('player_feedback').select('*, training_sessions(title, session_date)').eq('player_id', id).order('created_at', { ascending: false }).limit(10),
    supabase.from('injuries').select('*').eq('player_id', id).order('injured_at', { ascending: false }),
    supabase.from('individual_tasks').select('*').eq('player_id', id).order('created_at', { ascending: false }),
    supabase.from('attendance').select('*').eq('player_id', id),
  ])

  const presentCount = attendance?.filter(a => a.status === 'present' || a.status === 'late').length ?? 0
  const totalCount = attendance?.length ?? 0
  const attendanceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <Link href="/players" className="text-gray-400 hover:text-gray-600">← 목록</Link>
          <h1 className="page-title">{player.full_name}</h1>
        </div>
      </div>

      {/* 기본 정보 */}
      <div className="card mb-6">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-2xl font-bold text-emerald-700">
            {player.jersey_number ?? '?'}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 flex-1">
            <div>
              <p className="text-xs text-gray-400 mb-1">포지션</p>
              <p className="font-medium">{player.position ? POSITION_LABELS[player.position] ?? player.position : '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">참석률</p>
              <p className="font-medium text-emerald-600">{attendanceRate}%</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">부상 이력</p>
              <p className="font-medium">{injuries?.length ?? 0}건</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">과제</p>
              <p className="font-medium">{tasks?.filter(t => t.status === 'pending').length ?? 0}개 진행중</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 피드백 */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">훈련 피드백 ({feedbacks?.length ?? 0})</h2>
          {feedbacks && feedbacks.length > 0 ? (
            <ul className="space-y-3 max-h-80 overflow-y-auto">
              {feedbacks.map(f => (
                <li key={f.id} className="border-l-2 border-emerald-300 pl-3">
                  <p className="text-xs text-gray-400 mb-1">
                    {(f.training_sessions as any)?.title} · {formatDate((f.training_sessions as any)?.session_date)}
                    {f.rating && <span className="ml-2">{'⭐'.repeat(f.rating)}</span>}
                  </p>
                  <p className="text-sm text-gray-700">{f.content}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">피드백 없음</p>
          )}
        </div>

        {/* 부상 */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">부상 이력</h2>
            {me.role !== 'player' && (
              <Link href={`/injuries/new?player=${id}`} className="text-sm text-emerald-600 hover:underline">+ 기록</Link>
            )}
          </div>
          {injuries && injuries.length > 0 ? (
            <ul className="space-y-2">
              {injuries.map(inj => (
                <li key={inj.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <span className="text-sm font-medium">{inj.body_part}</span>
                    <span className={`ml-2 badge ${inj.severity === 'severe' ? 'badge-red' : inj.severity === 'moderate' ? 'badge-yellow' : 'badge-green'}`}>
                      {SEVERITY_LABELS[inj.severity]}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">{formatDate(inj.injured_at)}</p>
                    <span className={`text-xs ${inj.is_recovered ? 'text-emerald-600' : 'text-red-500'}`}>
                      {inj.is_recovered ? '회복' : '치료중'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">부상 이력 없음</p>
          )}
        </div>

        {/* 과제 */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">개인 과제</h2>
            {me.role !== 'player' && (
              <Link href={`/tasks/new?player=${id}`} className="text-sm text-emerald-600 hover:underline">+ 배정</Link>
            )}
          </div>
          {tasks && tasks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tasks.map(t => (
                <div key={t.id} className="flex items-start gap-3 p-3 rounded-lg border border-gray-100">
                  <span className={`text-lg mt-0.5 ${t.status === 'completed' ? 'opacity-50' : ''}`}>📌</span>
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${t.status === 'completed' ? 'line-through text-gray-400' : ''}`}>{t.title}</p>
                    {t.due_date && <p className="text-xs text-gray-400 mt-0.5">마감: {formatDate(t.due_date)}</p>}
                  </div>
                  <span className={`badge ${t.status === 'completed' ? 'badge-green' : 'badge-yellow'}`}>
                    {t.status === 'completed' ? '완료' : '진행중'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">배정된 과제 없음</p>
          )}
        </div>
      </div>
    </div>
  )
}
