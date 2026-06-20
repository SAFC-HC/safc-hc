import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function NewPlayerPage() {
  async function createPlayer(formData: FormData) {
    'use server'
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: me } = await supabase
      .from('profiles')
      .select('team_id, role')
      .eq('id', user.id)
      .single()

    if (!me || me.role !== 'director') return

    const full_name = formData.get('full_name') as string
    const position = formData.get('position') as string
    const jersey_number = formData.get('jersey_number') as string
    const birth_date = formData.get('birth_date') as string

    // 임시 UUID 생성해서 프로필 삽입 (로그인 계정 없는 선수)
    const { error } = await supabase.from('profiles').insert({
      id: crypto.randomUUID(),
      full_name,
      position,
      jersey_number: jersey_number ? parseInt(jersey_number) : null,
      birth_date: birth_date || null,
      role: 'player',
      team_id: me.team_id,
    })

    if (error) {
      console.error('Player insert error:', error.message)
      return
    }

    redirect('/players')
  }

  return (
    <div className="max-w-lg">
      <div className="page-header">
        <h1 className="page-title">선수 등록</h1>
        <Link href="/players" className="btn-secondary">취소</Link>
      </div>

      <div className="card">
        <form action={createPlayer} className="space-y-4">
          <div>
            <label className="label">이름 *</label>
            <input name="full_name" className="input" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">포지션</label>
              <select name="position" className="input">
                <option value="GK">골키퍼 (GK)</option>
                <option value="DF">수비수 (DF)</option>
                <option value="MF">미드필더 (MF)</option>
                <option value="FW">공격수 (FW)</option>
              </select>
            </div>
            <div>
              <label className="label">등번호</label>
              <input type="number" name="jersey_number" className="input" min={1} max={99} />
            </div>
          </div>
          <div>
            <label className="label">생년월일</label>
            <input type="date" name="birth_date" className="input" />
          </div>
          <button type="submit" className="btn-primary w-full justify-center">
            선수 등록
          </button>
        </form>
      </div>
    </div>
  )
}
