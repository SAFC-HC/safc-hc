import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

const RESULT_LABEL: Record<string, string> = {
  win: '승', draw: '무', loss: '패', upcoming: '예정'
}
const RESULT_STYLE: Record<string, string> = {
  win: 'badge-green', draw: 'badge-yellow', loss: 'badge-red', upcoming: 'badge-blue'
}

export default async function MatchesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const { data: matches } = await supabase
    .from('matches')
    .select('*')
    .eq('team_id', me.team_id)
    .order('match_date', { ascending: false })

  const upcoming = matches?.filter(m => m.result === 'upcoming') ?? []
  const past = matches?.filter(m => m.result !== 'upcoming') ?? []

  const wins = past.filter(m => m.result === 'win').length
  const draws = past.filter(m => m.result === 'draw').length
  const losses = past.filter(m => m.result === 'loss').length
  const goalsFor = past.reduce((s, m) => s + (m.goals_for ?? 0), 0)
  const goalsAgainst = past.reduce((s, m) => s + (m.goals_against ?? 0), 0)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">경기 관리</h1>
        {me.role !== 'player' && (
          <Link href="/matches/new" className="btn-primary">+ 경기 등록</Link>
        )}
      </div>

      {past.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          <div className="card text-center">
            <p className="text-2xl font-bold text-gray-700">{past.length}</p>
            <p className="text-xs text-gray-400 mt-1">총 경기</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-bold text-emerald-600">{wins}</p>
            <p className="text-xs text-gray-400 mt-1">승</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-bold text-yellow-500">{draws}</p>
            <p className="text-xs text-gray-400 mt-1">무</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-bold text-red-500">{losses}</p>
            <p className="text-xs text-gray-400 mt-1">패</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-bold text-blue-600">{goalsFor}<span className="text-gray-400 font-normal text-lg">:{goalsAgainst}</span></p>
            <p className="text-xs text-gray-400 mt-1">득실</p>
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-gray-700 mb-3">예정 경기</h2>
          <div className="space-y-2">
            {upcoming.map(m => (
              <Link key={m.id} href={`/matches/${m.id}`} className="card flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-500">{m.is_home ? '홈' : '원정'}</span>
                    <span className="font-semibold text-lg">vs {m.opponent}</span>
                  </div>
                  {m.location && <p className="text-sm text-gray-400 mt-0.5">📍 {m.location}</p>}
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">{formatDate(m.match_date)}</p>
                  <span className="badge badge-blue mt-1">예정</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {past.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-700 mb-3">경기 기록</h2>
          <div className="space-y-2">
            {past.map(m => (
              <Link key={m.id} href={`/matches/${m.id}`} className="card flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-center gap-4">
                  <span className={`badge ${RESULT_STYLE[m.result]}`}>{RESULT_LABEL[m.result]}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-400">{m.is_home ? '홈' : '원정'}</span>
                      <span className="font-semibold">vs {m.opponent}</span>
                    </div>
                    {m.location && <p className="text-xs text-gray-400">{m.location}</p>}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">
                    <span className={m.result === 'win' ? 'text-emerald-600' : m.result === 'loss' ? 'text-red-500' : 'text-gray-600'}>
                      {m.goals_for}
                    </span>
                    <span className="text-gray-400 mx-1">:</span>
                    <span className={m.result === 'loss' ? 'text-emerald-600' : m.result === 'win' ? 'text-red-500' : 'text-gray-600'}>
                      {m.goals_against}
                    </span>
                  </p>
                  <p className="text-xs text-gray-400">{formatDate(m.match_date)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {(!matches || matches.length === 0) && (
        <div className="card text-center py-16">
          <p className="text-gray-400 mb-4">등록된 경기가 없습니다.</p>
          {me.role !== 'player' && (
            <Link href="/matches/new" className="btn-primary">첫 경기 등록하기</Link>
          )}
        </div>
      )}
    </div>
  )
}
