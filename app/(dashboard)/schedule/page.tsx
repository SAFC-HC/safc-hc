import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function SchedulePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('team_id, role').eq('id', user.id).single()
  if (!profile) redirect('/login')

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const endDate = new Date(year, month, 0).toISOString().split('T')[0]

  const { data: schedules } = await supabase
    .from('training_schedules')
    .select('*')
    .eq('team_id', profile.team_id)
    .gte('schedule_date', startDate)
    .lte('schedule_date', endDate)
    .order('schedule_date')

  // 주차별 그룹핑
  const weeks: Record<string, typeof schedules> = {}
  schedules?.forEach(s => {
    const d = new Date(s.schedule_date)
    const weekNum = Math.ceil((d.getDate() + new Date(year, month - 1, 1).getDay()) / 7)
    const key = `${weekNum}주차`
    if (!weeks[key]) weeks[key] = []
    weeks[key]!.push(s)
  })

  const canEdit = profile.role === 'director' || profile.role === 'coach'
  const monthLabel = `${year}년 ${month}월`

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">훈련 스케쥴</h1>
          <p className="text-gray-500 text-sm mt-1">{monthLabel} 월별 훈련 계획</p>
        </div>
        {canEdit && (
          <Link href="/schedule/new" className="btn-primary">+ 일정 추가</Link>
        )}
      </div>

      {Object.keys(weeks).length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">📅</p>
          <p>이번 달 훈련 스케쥴이 없습니다.</p>
          {canEdit && <Link href="/schedule/new" className="text-emerald-600 text-sm mt-2 inline-block">일정 추가하기</Link>}
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(weeks).map(([week, items]) => {
            const theme = items?.find(i => i.week_theme)?.week_theme
            return (
              <div key={week} className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-lg text-gray-800">{week}</h2>
                  {theme && (
                    <span className="bg-emerald-100 text-emerald-700 text-sm font-medium px-3 py-1 rounded-full">
                      주제: {theme}
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  {items?.map(s => (
                    <div key={s.id} className="flex gap-4 p-3 bg-gray-50 rounded-lg">
                      <div className="text-center min-w-12">
                        <p className="text-xs text-gray-400">{new Date(s.schedule_date).toLocaleDateString('ko-KR', { weekday: 'short' })}</p>
                        <p className="font-bold text-gray-800">{new Date(s.schedule_date).getDate()}일</p>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-800">{s.title}</p>
                        {s.details && <p className="text-sm text-gray-500 mt-1">{s.details}</p>}
                      </div>
                      {canEdit && (
                        <DeleteScheduleButton id={s.id} />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function DeleteScheduleButton({ id }: { id: string }) {
  async function deleteSchedule() {
    'use server'
    const supabase = await (await import('@/lib/supabase/server')).createClient()
    await supabase.from('training_schedules').delete().eq('id', id)
    const { redirect } = await import('next/navigation')
    redirect('/schedule')
  }
  return (
    <form action={deleteSchedule}>
      <button type="submit" className="text-gray-300 hover:text-red-400 text-sm px-2">✕</button>
    </form>
  )
}
