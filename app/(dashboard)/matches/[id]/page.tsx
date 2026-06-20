import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'
import MatchPlayerSection from './MatchPlayerSection'

const RESULT_LABEL: Record<string, string> = { win: '승리', draw: '무승부', loss: '패배', upcoming: '예정' }
const RESULT_COLOR: Record<string, string> = {
  win: 'text-emerald-600', draw: 'text-yellow-500', loss: 'text-red-500', upcoming: 'text-blue-500'
}

export default async function MatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const { data: match } = await supabase
    .from('matches')
    .select('*')
    .eq('id', id)
    .eq('team_id', me.team_id)
    .single()
  if (!match) notFound()

  const [{ data: players }, { data: matchPlayers }] = await Promise.all([
    supabase.from('profiles').select('*').eq('team_id', me.team_id).eq('role', 'player').order('jersey_number'),
    supabase.from('match_players').select('*').eq('match_id', id),
  ])

  const isPlayed = match.result !== 'upcoming'

  return (
    <div>
      <div className="page-header">
        <div>
          <Link href="/matches" className="text-gray-400 hover:text-gray-600 text-sm">← 경기 관리</Link>
          <h1 className="page-title mt-1">
            {match.is_home ? '' : '@ '}vs {match.opponent}
          </h1>
        </div>
      </div>

      {/* 경기 요약 */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className={`text-sm font-medium px-2 py-0.5 rounded ${match.is_home ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                {match.is_home ? '홈' : '원정'}
              </span>
              <span className={`font-bold ${RESULT_COLOR[match.result]}`}>{RESULT_LABEL[match.result]}</span>
            </div>
            <p className="text-sm text-gray-500">{formatDate(match.match_date)}</p>
            {match.location && <p className="text-sm text-gray-500">📍 {match.location}</p>}
          </div>
          {isPlayed && (
            <div className="text-right">
              <p className="text-5xl font-bold tabular-nums">
                <span className={match.result === 'win' ? 'text-emerald-600' : match.result === 'loss' ? 'text-red-500' : 'text-gray-700'}>
                  {match.goals_for}
                </span>
                <span className="text-gray-300 mx-2">:</span>
                <span className={match.result === 'loss' ? 'text-emerald-600' : match.result === 'win' ? 'text-red-500' : 'text-gray-700'}>
                  {match.goals_against}
                </span>
              </p>
            </div>
          )}
        </div>
        {match.notes && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{match.notes}</p>
          </div>
        )}
      </div>

      {/* 선수 기록 */}
      <div className="card">
        <MatchPlayerSection
          matchId={id}
          players={players ?? []}
          initialMatchPlayers={matchPlayers ?? []}
          canEdit={me.role !== 'player'}
        />
      </div>
    </div>
  )
}
