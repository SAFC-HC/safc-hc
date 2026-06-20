import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'
import AttendanceSection from '@/components/training/AttendanceSection'
import FeedbackSection from '@/components/training/FeedbackSection'
import SummarySection from '@/components/training/SummarySection'

export default async function TrainingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const { data: session } = await supabase
    .from('training_sessions')
    .select('*')
    .eq('id', id)
    .eq('team_id', me.team_id)
    .single()
  if (!session) notFound()

  const [
    { data: players },
    { data: attendance },
    { data: feedbacks },
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('team_id', me.team_id).eq('role', 'player').order('jersey_number'),
    supabase.from('attendance').select('player_id, status').eq('session_id', id),
    supabase.from('player_feedback').select('id, player_id, content, rating').eq('session_id', id),
  ])

  const canEdit = me.role !== 'player'

  return (
    <div>
      <div className="page-header">
        <div>
          <Link href="/training" className="text-gray-400 hover:text-gray-600 text-sm">← 훈련 일지</Link>
          <h1 className="page-title mt-1">{session.title}</h1>
        </div>
      </div>

      {/* 세션 메타 */}
      <div className="card mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-gray-400 mb-1">날짜</p>
            <p className="font-medium">{formatDate(session.session_date)}</p>
          </div>
          {session.location && (
            <div>
              <p className="text-xs text-gray-400 mb-1">장소</p>
              <p className="font-medium">{session.location}</p>
            </div>
          )}
          {session.duration_minutes && (
            <div>
              <p className="text-xs text-gray-400 mb-1">시간</p>
              <p className="font-medium">{session.duration_minutes}분</p>
            </div>
          )}
          {session.weather && (
            <div>
              <p className="text-xs text-gray-400 mb-1">날씨</p>
              <p className="font-medium">{session.weather}</p>
            </div>
          )}
        </div>
        {session.program && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-1">훈련 프로그램</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{session.program}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <AttendanceSection
            sessionId={id}
            players={players ?? []}
            initialAttendance={attendance ?? []}
            canEdit={canEdit}
          />
        </div>

        <div className="card">
          <SummarySection
            sessionId={id}
            initialSummary={session.summary}
            canEdit={canEdit}
          />
        </div>

        <div className="card lg:col-span-2">
          <FeedbackSection
            sessionId={id}
            players={players ?? []}
            initialFeedbacks={feedbacks ?? []}
            coachId={user.id}
            canEdit={canEdit}
          />
        </div>
      </div>
    </div>
  )
}
