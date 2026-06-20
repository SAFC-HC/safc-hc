import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'

export default async function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me || me.role === 'player') redirect('/dashboard')

  const { data: meeting } = await supabase
    .from('staff_meetings')
    .select('*')
    .eq('id', id)
    .eq('team_id', me.team_id)
    .single()
  if (!meeting) notFound()

  return (
    <div className="max-w-2xl">
      <div className="page-header">
        <div>
          <Link href="/meetings" className="text-gray-400 hover:text-gray-600 text-sm">← 미팅 목록</Link>
          <h1 className="page-title mt-1">{meeting.title}</h1>
        </div>
      </div>

      <div className="card mb-4">
        <p className="text-sm text-gray-400 mb-4">{formatDate(meeting.meeting_date)}</p>
        {meeting.content && (
          <div className="mb-6">
            <h2 className="font-semibold text-gray-700 mb-2">미팅 내용</h2>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{meeting.content}</p>
          </div>
        )}
        {meeting.action_items && (
          <div>
            <h2 className="font-semibold text-gray-700 mb-2">액션 아이템</h2>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{meeting.action_items}</p>
          </div>
        )}
      </div>
    </div>
  )
}
