import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'
import TaskCompleteButton from '@/components/tasks/TaskCompleteButton'

export default async function TasksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const query = supabase
    .from('individual_tasks')
    .select('*, profiles!individual_tasks_player_id_fkey(full_name)')
    .eq('team_id', me.team_id)
    .order('created_at', { ascending: false })

  const { data: tasks } = me.role === 'player'
    ? await query.eq('player_id', user.id)
    : await query

  const pending = tasks?.filter(t => t.status === 'pending') ?? []
  const completed = tasks?.filter(t => t.status === 'completed') ?? []

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">개인 과제</h1>
        {me.role !== 'player' && (
          <Link href="/tasks/new" className="btn-primary">+ 과제 배정</Link>
        )}
      </div>

      {pending.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-gray-700 mb-3">진행중 ({pending.length})</h2>
          <div className="space-y-2">
            {pending.map(t => (
              <div key={t.id} className="card flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="font-medium">{t.title}</p>
                  {me.role !== 'player' && (
                    <p className="text-sm text-gray-500 mt-0.5">{(t.profiles as any)?.full_name}</p>
                  )}
                  {t.description && <p className="text-sm text-gray-600 mt-1">{t.description}</p>}
                  {t.due_date && <p className="text-xs text-gray-400 mt-1">마감: {formatDate(t.due_date)}</p>}
                </div>
                <TaskCompleteButton taskId={t.id} />
              </div>
            ))}
          </div>
        </div>
      )}

      {completed.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-400 mb-3">완료 ({completed.length})</h2>
          <div className="space-y-2 opacity-60">
            {completed.map(t => (
              <div key={t.id} className="card">
                <p className="font-medium line-through text-gray-500">{t.title}</p>
                {me.role !== 'player' && (
                  <p className="text-sm text-gray-400">{(t.profiles as any)?.full_name}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {(!tasks || tasks.length === 0) && (
        <div className="card text-center py-16">
          <p className="text-gray-400">과제가 없습니다.</p>
        </div>
      )}
    </div>
  )
}
