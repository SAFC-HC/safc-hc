import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatDateTime } from '@/lib/utils'
import NoticeReadButton from './NoticeReadButton'

export default async function NoticeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const { data: notice } = await supabase
    .from('notices')
    .select('*')
    .eq('id', id)
    .eq('team_id', me.team_id)
    .single()
  if (!notice) notFound()

  // 내가 읽었는지
  const { data: myRead } = await supabase
    .from('notice_reads')
    .select('id')
    .eq('notice_id', id)
    .eq('player_id', user.id)
    .single()

  // 코치/감독용: 확인한 선수 목록
  let readers: { full_name: string }[] = []
  let totalPlayers = 0
  if (me.role !== 'player') {
    const [{ data: reads }, { data: players }] = await Promise.all([
      supabase.from('notice_reads').select('player_id, profiles(full_name)').eq('notice_id', id),
      supabase.from('profiles').select('id').eq('team_id', me.team_id).eq('role', 'player'),
    ])
    readers = (reads ?? []).map(r => ({ full_name: (r.profiles as any)?.full_name ?? '' }))
    totalPlayers = players?.length ?? 0
  }

  return (
    <div className="max-w-2xl">
      <div className="page-header">
        <div>
          <Link href="/notices" className="text-gray-400 hover:text-gray-600 text-sm">← 공지사항</Link>
          <div className="flex items-center gap-2 mt-1">
            {notice.is_important && <span className="badge badge-red">중요</span>}
            <h1 className="page-title">{notice.title}</h1>
          </div>
        </div>
      </div>

      <div className="card mb-4">
        <p className="text-xs text-gray-400 mb-4">{formatDateTime(notice.created_at)}</p>
        <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{notice.content}</div>
      </div>

      {/* 선수: 확인 버튼 */}
      {me.role === 'player' && (
        <NoticeReadButton noticeId={id} playerId={user.id} alreadyRead={!!myRead} />
      )}

      {/* 코치/감독: 확인 현황 */}
      {me.role !== 'player' && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">
            확인 현황 <span className="text-emerald-600 font-bold">{readers.length}</span>/{totalPlayers}명
          </h2>
          {readers.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {readers.map((r, i) => (
                <span key={i} className="badge badge-green">{r.full_name}</span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">아직 확인한 선수가 없습니다.</p>
          )}
        </div>
      )}
    </div>
  )
}
