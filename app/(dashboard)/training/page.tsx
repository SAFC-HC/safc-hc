import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function TrainingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const { data: sessions } = await supabase
    .from('training_sessions')
    .select('*')
    .eq('team_id', me.team_id)
    .order('session_date', { ascending: false })

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">훈련 일지</h1>
        {me.role !== 'player' && (
          <Link href="/training/new" className="btn-primary">+ 훈련 기록</Link>
        )}
      </div>

      {sessions && sessions.length > 0 ? (
        <div className="space-y-3">
          {sessions.map(s => (
            <Link key={s.id} href={`/training/${s.id}`} className="card flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer">
              <div>
                <p className="font-semibold text-gray-900">{s.title}</p>
                <div className="flex items-center gap-3 mt-1">
                  {s.location && <span className="text-sm text-gray-500">📍 {s.location}</span>}
                  {s.duration_minutes && <span className="text-sm text-gray-500">⏱ {s.duration_minutes}분</span>}
                  {s.weather && <span className="text-sm text-gray-500">🌤 {s.weather}</span>}
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">{formatDate(s.session_date)}</p>
                {s.summary && <p className="text-xs text-emerald-600 mt-1">종합피드백 있음</p>}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card text-center py-16">
          <p className="text-gray-400 text-lg mb-4">훈련 기록이 없습니다.</p>
          {me.role !== 'player' && (
            <Link href="/training/new" className="btn-primary">첫 훈련 기록하기</Link>
          )}
        </div>
      )}
    </div>
  )
}
