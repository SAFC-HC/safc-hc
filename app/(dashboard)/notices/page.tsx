import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatRelative } from '@/lib/utils'

export default async function NoticesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: me } = await supabase.from('profiles').select('role, team_id').eq('id', user.id).single()
  if (!me) redirect('/login')

  const { data: notices } = await supabase
    .from('notices')
    .select('*')
    .eq('team_id', me.team_id)
    .order('is_important', { ascending: false })
    .order('created_at', { ascending: false })

  // 선수: 내가 읽은 공지 ID 목록
  const { data: myReads } = await supabase
    .from('notice_reads')
    .select('notice_id')
    .eq('player_id', user.id)

  const readSet = new Set((myReads ?? []).map(r => r.notice_id))

  // 코치/감독: 각 공지의 확인 인원 수
  const noticeIds = notices?.map(n => n.id) ?? []
  const { data: allReads } = noticeIds.length > 0
    ? await supabase.from('notice_reads').select('notice_id').in('notice_id', noticeIds)
    : { data: [] }

  const readCountMap = new Map<string, number>()
  ;(allReads ?? []).forEach(r => {
    readCountMap.set(r.notice_id, (readCountMap.get(r.notice_id) ?? 0) + 1)
  })

  const { count: playerCount } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('team_id', me.team_id)
    .eq('role', 'player')

  const unreadCount = notices?.filter(n => !readSet.has(n.id)).length ?? 0

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">공지사항</h1>
          {me.role === 'player' && unreadCount > 0 && (
            <p className="text-sm text-red-500 mt-1">읽지 않은 공지 {unreadCount}개</p>
          )}
        </div>
        {me.role !== 'player' && (
          <Link href="/notices/new" className="btn-primary">+ 공지 작성</Link>
        )}
      </div>

      {notices && notices.length > 0 ? (
        <div className="space-y-3">
          {notices.map(n => {
            const isRead = readSet.has(n.id)
            const readCount = readCountMap.get(n.id) ?? 0
            return (
              <Link
                key={n.id}
                href={`/notices/${n.id}`}
                className={`card flex items-start justify-between gap-4 hover:shadow-md transition-shadow cursor-pointer ${
                  !isRead && me.role === 'player' ? 'border-l-4 border-emerald-400' : ''
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {n.is_important && <span className="badge badge-red">중요</span>}
                    {!isRead && me.role === 'player' && <span className="badge badge-blue">NEW</span>}
                    <h3 className="font-semibold text-gray-900 truncate">{n.title}</h3>
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-2">{n.content}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-gray-400">{formatRelative(n.created_at)}</p>
                  {me.role !== 'player' && (
                    <p className="text-xs text-emerald-600 mt-1">
                      {readCount}/{playerCount ?? 0} 확인
                    </p>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="card text-center py-16">
          <p className="text-gray-400 mb-4">공지사항이 없습니다.</p>
          {me.role !== 'player' && (
            <Link href="/notices/new" className="btn-primary">첫 공지 작성하기</Link>
          )}
        </div>
      )}
    </div>
  )
}
