import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function NewSchedulePage() {
  async function createSchedule(formData: FormData) {
    'use server'
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')
    const { data: me } = await supabase.from('profiles').select('team_id, role').eq('id', user.id).single()
    if (!me || me.role === 'player') return

    const entries = formData.getAll('schedule_date') as string[]
    const titles = formData.getAll('title') as string[]
    const week_theme = formData.get('week_theme') as string
    const details = formData.get('details') as string

    const rows = entries.map((date, i) => ({
      team_id: me.team_id,
      schedule_date: date,
      title: titles[i] || '훈련',
      week_theme: week_theme || null,
      details: details || null,
      created_by: user.id,
    })).filter(r => r.schedule_date)

    if (rows.length > 0) {
      await supabase.from('training_schedules').insert(rows)
    }
    redirect('/schedule')
  }

  return (
    <div className="max-w-2xl">
      <div className="page-header">
        <h1 className="page-title">훈련 일정 추가</h1>
        <Link href="/schedule" className="btn-secondary">취소</Link>
      </div>

      <div className="card">
        <form action={createSchedule} className="space-y-5">
          <div>
            <label className="label">주간 훈련 주제</label>
            <input name="week_theme" className="input" placeholder="예: 압박 수비 & 빌드업" />
          </div>
          <div>
            <label className="label">주간 세부 프로그램 설명</label>
            <textarea name="details" className="input min-h-20" placeholder="이번 주 훈련 방향, 목표 등을 입력하세요" />
          </div>

          <div className="border-t pt-4">
            <label className="label mb-3">날짜별 훈련 일정</label>
            <div className="space-y-3" id="schedule-rows">
              {[0,1,2,3,4].map(i => (
                <div key={i} className="grid grid-cols-3 gap-3">
                  <input type="date" name="schedule_date" className="input" />
                  <input name="title" className="input col-span-2" placeholder="훈련 내용 (예: 전술 훈련, 체력 훈련)" />
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">날짜를 비워두면 해당 행은 저장되지 않습니다.</p>
          </div>

          <button type="submit" className="btn-primary w-full justify-center">일정 저장</button>
        </form>
      </div>
    </div>
  )
}
