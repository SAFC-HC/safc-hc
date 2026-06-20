import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { POSITION_LABELS } from '@/lib/utils'

export default async function PlayersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me || me.role === 'player') redirect('/dashboard')

  const { data: players } = await supabase
    .from('profiles')
    .select('*')
    .eq('team_id', me.team_id)
    .eq('role', 'player')
    .order('jersey_number', { ascending: true })

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">선수 관리</h1>
        {me.role === 'director' && (
          <Link href="/players/new" className="btn-primary">+ 선수 등록</Link>
        )}
      </div>

      {players && players.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {players.map(p => (
            <Link key={p.id} href={`/players/${p.id}`} className="card hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-xl font-bold text-emerald-700">
                  {p.jersey_number ?? '?'}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{p.full_name}</p>
                  <p className="text-sm text-gray-500">
                    {p.position ? POSITION_LABELS[p.position] ?? p.position : '포지션 미정'}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card text-center py-16">
          <p className="text-gray-400 text-lg mb-4">등록된 선수가 없습니다.</p>
          {me.role === 'director' && (
            <Link href="/players/new" className="btn-primary">첫 선수 등록하기</Link>
          )}
        </div>
      )}
    </div>
  )
}
