import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate, SEVERITY_LABELS } from '@/lib/utils'

export default async function InjuriesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me || me.role === 'player') redirect('/dashboard')

  const { data: injuries } = await supabase
    .from('injuries')
    .select('*, profiles!injuries_player_id_fkey(full_name, jersey_number)')
    .eq('team_id', me.team_id)
    .order('injured_at', { ascending: false })

  const active = injuries?.filter(i => !i.is_recovered) ?? []
  const recovered = injuries?.filter(i => i.is_recovered) ?? []

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">부상 관리</h1>
        <Link href="/injuries/new" className="btn-primary">+ 부상 기록</Link>
      </div>

      {active.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-red-600 mb-3">치료중 ({active.length}명)</h2>
          <div className="space-y-2">
            {active.map(inj => (
              <div key={inj.id} className="card border-l-4 border-red-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{(inj.profiles as any)?.full_name}</p>
                    <p className="text-sm text-gray-600 mt-1">{inj.body_part} — {inj.description}</p>
                  </div>
                  <div className="text-right">
                    <span className={`badge ${inj.severity === 'severe' ? 'badge-red' : inj.severity === 'moderate' ? 'badge-yellow' : 'badge-green'}`}>
                      {SEVERITY_LABELS[inj.severity]}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">{formatDate(inj.injured_at)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recovered.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-500 mb-3">회복 완료 ({recovered.length}건)</h2>
          <div className="space-y-2">
            {recovered.map(inj => (
              <div key={inj.id} className="card opacity-60">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{(inj.profiles as any)?.full_name} — {inj.body_part}</p>
                  </div>
                  <div className="text-right">
                    <span className="badge badge-green">회복</span>
                    <p className="text-xs text-gray-400 mt-1">{formatDate(inj.injured_at)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(!injuries || injuries.length === 0) && (
        <div className="card text-center py-16">
          <p className="text-gray-400">부상 기록이 없습니다.</p>
        </div>
      )}
    </div>
  )
}
