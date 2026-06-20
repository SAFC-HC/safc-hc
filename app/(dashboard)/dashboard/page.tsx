import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  if (!profile) redirect('/login')

  const teamId = profile.team_id

  const { data: team } = await supabase.from('teams').select('code').eq('id', teamId).single()

  const today = new Date().toISOString().split('T')[0]

  const [
    { count: playerCount },
    { data: recentSessions },
    { data: activeInjuries },
    { data: pendingTasks },
    { data: todayConditions },
    { count: unreadNotices },
    { data: upcomingMatches },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('team_id', teamId).eq('role', 'player'),
    supabase.from('training_sessions').select('id, title, session_date').eq('team_id', teamId).order('session_date', { ascending: false }).limit(5),
    supabase.from('injuries').select('id, body_part, player_id').eq('team_id', teamId).eq('is_recovered', false),
    supabase.from('individual_tasks').select('id').eq('team_id', teamId).eq('status', 'pending'),
    supabase.from('condition_logs').select('player_id, condition').eq('team_id', teamId).eq('log_date', today),
    supabase.from('notices').select('*', { count: 'exact', head: true }).eq('team_id', teamId),
    supabase.from('matches').select('id, opponent, match_date').eq('team_id', teamId).eq('result', 'upcoming').order('match_date').limit(2),
  ])

  const isPlayer = profile.role === 'player'

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">대시보드</h1>
          <p className="text-gray-500 text-sm mt-1">안녕하세요, {profile.full_name}님 👋</p>
        </div>
        {profile.role === 'director' && team?.code && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2 text-sm">
            <span className="text-gray-500">팀 초대 코드 </span>
            <span className="font-bold text-emerald-700 text-lg tracking-widest">{team.code}</span>
            <span className="text-gray-400 text-xs ml-2">(선수/코치에게 공유하세요)</span>
          </div>
        )}
      </div>

      {!isPlayer && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="card text-center">
            <div className="text-3xl font-bold text-emerald-600">{playerCount ?? 0}</div>
            <div className="text-sm text-gray-500 mt-1">등록 선수</div>
          </div>
          <div className="card text-center">
            <div className="text-3xl font-bold text-blue-600">
              {todayConditions?.length ?? 0}<span className="text-lg text-gray-400">/{playerCount ?? 0}</span>
            </div>
            <div className="text-sm text-gray-500 mt-1">오늘 컨디션 체크</div>
          </div>
          <div className="card text-center">
            <div className="text-3xl font-bold text-red-500">{activeInjuries?.length ?? 0}</div>
            <div className="text-sm text-gray-500 mt-1">부상 선수</div>
          </div>
          <div className="card text-center">
            <div className="text-3xl font-bold text-yellow-500">{pendingTasks?.length ?? 0}</div>
            <div className="text-sm text-gray-500 mt-1">미완료 과제</div>
          </div>
        </div>
      )}

      {/* 예정 경기 배너 */}
      {upcomingMatches && upcomingMatches.length > 0 && (
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl p-4 mb-6 text-white">
          <p className="text-emerald-200 text-xs font-medium mb-1">다가오는 경기</p>
          <div className="flex items-center justify-between">
            <p className="font-bold text-lg">vs {upcomingMatches[0].opponent}</p>
            <div className="flex items-center gap-3">
              <p className="text-emerald-100 text-sm">{formatDate(upcomingMatches[0].match_date)}</p>
              <Link href={`/matches/${upcomingMatches[0].id}`} className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg transition-colors">
                자세히
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">최근 훈련 일지</h2>
            <Link href="/training" className="text-sm text-emerald-600 hover:underline">전체 보기</Link>
          </div>
          {recentSessions && recentSessions.length > 0 ? (
            <ul className="space-y-2">
              {recentSessions.map(s => (
                <li key={s.id}>
                  <Link href={`/training/${s.id}`} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors">
                    <span className="text-sm font-medium text-gray-800">{s.title}</span>
                    <span className="text-xs text-gray-400">{formatDate(s.session_date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">훈련 기록이 없습니다.</p>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">빠른 메뉴</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {!isPlayer && (
              <>
                <Link href="/training/new" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">📋</span>
                  <span className="text-sm font-medium">훈련 기록</span>
                </Link>
                <Link href="/players/new" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">👤</span>
                  <span className="text-sm font-medium">선수 등록</span>
                </Link>
                <Link href="/matches/new" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">⚽</span>
                  <span className="text-sm font-medium">경기 등록</span>
                </Link>
                <Link href="/notices/new" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">📢</span>
                  <span className="text-sm font-medium">공지 작성</span>
                </Link>
                <Link href="/condition" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">💪</span>
                  <span className="text-sm font-medium">컨디션 현황</span>
                </Link>
                <Link href="/injuries/new" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">🏥</span>
                  <span className="text-sm font-medium">부상 기록</span>
                </Link>
              </>
            )}
            {isPlayer && (
              <>
                <Link href="/training" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">📋</span>
                  <span className="text-sm font-medium">훈련 일지</span>
                </Link>
                <Link href="/tasks" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">📌</span>
                  <span className="text-sm font-medium">내 과제</span>
                </Link>
                <Link href="/condition" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">💪</span>
                  <span className="text-sm font-medium">컨디션 입력</span>
                </Link>
                <Link href="/notices" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">📢</span>
                  <span className="text-sm font-medium">공지사항</span>
                </Link>
                <Link href="/my-profile" className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
                  <span className="text-2xl">👤</span>
                  <span className="text-sm font-medium">내 프로필</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
