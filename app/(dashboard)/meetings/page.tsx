import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function MeetingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me || me.role === 'player') redirect('/dashboard')

  const { data: meetings } = await supabase
    .from('staff_meetings')
    .select('*')
    .eq('team_id', me.team_id)
    .order('meeting_date', { ascending: false })

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">지도진 미팅</h1>
        <Link href="/meetings/new" className="btn-primary">+ 미팅 기록</Link>
      </div>

      {meetings && meetings.length > 0 ? (
        <div className="space-y-3">
          {meetings.map(m => (
            <Link key={m.id} href={`/meetings/${m.id}`} className="card flex items-start justify-between hover:shadow-md transition-shadow cursor-pointer">
              <div>
                <p className="font-semibold">{m.title}</p>
                {m.content && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{m.content}</p>}
              </div>
              <p className="text-sm text-gray-400 whitespace-nowrap ml-4">{formatDate(m.meeting_date)}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card text-center py-16">
          <p className="text-gray-400 mb-4">미팅 기록이 없습니다.</p>
          <Link href="/meetings/new" className="btn-primary">첫 미팅 기록하기</Link>
        </div>
      )}
    </div>
  )
}
