import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatDate, POSITION_LABELS } from '@/lib/utils'
import JournalSection from './JournalSection'

export default async function MyProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  if (!me || me.role !== 'player') redirect('/dashboard')

  const [
    { data: feedbacks },
    { data: tasks },
    { data: injuries },
    { data: attendance },
    { data: journals },
  ] = await Promise.all([
    supabase.from('player_feedback').select('*, training_sessions(title, session_date)').eq('player_id', user.id).order('created_at', { ascending: false }).limit(10),
    supabase.from('individual_tasks').select('*').eq('player_id', user.id).order('created_at', { ascending: false }),
    supabase.from('injuries').select('*').eq('player_id', user.id).order('injured_at', { ascending: false }),
    supabase.from('attendance').select('status').eq('player_id', user.id),
    supabase.from('player_journals').select('*').eq('player_id', user.id).order('journal_date', { ascending: false }).limit(20),
  ])

  const present = attendance?.filter(a => a.status === 'present' || a.status === 'late').length ?? 0
  const total = attendance?.length ?? 0
  const rate = total > 0 ? Math.round((present / total) * 100) : 0
  const pendingTasks = tasks?.filter(t => t.status === 'pending') ?? []

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">내 프로필</h1>
      </div>

      {/* 프로필 카드 */}
      <div className="card mb-6">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-2xl font-bold text-emerald-700">
            {me.jersey_number ?? '?'}
          </div>
          <div>
            <h2 className="text-xl font-bold">{me.full_name}</h2>
            <p className="text-gray-500">{me.position ? POSITION_LABELS[me.position] ?? me.position : '포지션 미정'}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-100">
          <div className="text-center">
            <p className="text-2xl font-bold text-emerald-600">{rate}%</p>
            <p className="text-xs text-gray-400 mt-1">참석률</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">{feedbacks?.length ?? 0}</p>
            <p className="text-xs text-gray-400 mt-1">받은 피드백</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-500">{pendingTasks.length}</p>
            <p className="text-xs text-gray-400 mt-1">진행중 과제</p>
          </div>
        </div>
      </div>

      {/* 훈련일지 섹션 */}
      <JournalSection
        playerId={user.id}
        teamId={me.team_id}
        journals={journals ?? []}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* 피드백 */}
        <div className="card">
          <h2 className="font-semibold mb-4">최근 피드백</h2>
          {feedbacks && feedbacks.length > 0 ? (
            <ul className="space-y-3 max-h-64 overflow-y-auto">
              {feedbacks.map(f => (
                <li key={f.id} className="border-l-2 border-emerald-300 pl-3">
                  <p className="text-xs text-gray-400">
                    {(f.training_sessions as any)?.title} · {formatDate((f.training_sessions as any)?.session_date)}
                  </p>
                  <p className="text-sm text-gray-700 mt-1">{f.content}</p>
                  {f.rating && <p className="text-xs text-yellow-400 mt-0.5">{'⭐'.repeat(f.rating)}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">피드백 없음</p>
          )}
        </div>

        {/* 과제 */}
        <div className="card">
          <h2 className="font-semibold mb-4">내 과제</h2>
          {pendingTasks.length > 0 ? (
            <ul className="space-y-2">
              {pendingTasks.map(t => (
                <li key={t.id} className="flex items-start gap-2 py-2 border-b border-gray-100 last:border-0">
                  <span className="text-lg">📌</span>
                  <div>
                    <p className="text-sm font-medium">{t.title}</p>
                    {t.due_date && <p className="text-xs text-gray-400 mt-0.5">마감: {formatDate(t.due_date)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">진행중 과제 없음</p>
          )}
        </div>
      </div>
    </div>
  )
}
