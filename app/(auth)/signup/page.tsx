import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

interface Props {
  searchParams: Promise<{ error?: string }>
}

export default async function SignupPage({ searchParams }: Props) {
  const params = await searchParams
  const errorMsg = params.error ? decodeURIComponent(params.error) : null

  async function signup(formData: FormData) {
    'use server'
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const fullName = formData.get('fullName') as string
    const role = formData.get('role') as string
    const teamCode = formData.get('teamCode') as string

    if ((role === 'player' || role === 'coach') && !teamCode) {
      redirect('/signup?error=' + encodeURIComponent('선수/코치는 팀 코드가 필요합니다.'))
    }

    const supabase = await createClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role, team_code: teamCode },
      },
    })

    if (error) {
      redirect('/signup?error=' + encodeURIComponent(error.message))
    }

    redirect('/dashboard')
  }

  return (
    <div className="w-full max-w-sm">
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">⚽</div>
        <h1 className="text-2xl font-bold text-gray-900">회원가입</h1>
        <p className="text-gray-500 text-sm mt-1">새 계정을 만드세요</p>
      </div>

      <div className="card">
        <form action={signup} className="space-y-4">
          <div>
            <label className="label">이름</label>
            <input name="fullName" className="input" placeholder="홍길동" required />
          </div>
          <div>
            <label className="label">이메일</label>
            <input name="email" type="email" className="input" placeholder="name@example.com" required />
          </div>
          <div>
            <label className="label">비밀번호</label>
            <input name="password" type="password" className="input" placeholder="6자 이상" required minLength={6} />
          </div>
          <div>
            <label className="label">역할</label>
            <select name="role" className="input">
              <option value="player">선수</option>
              <option value="coach">코치</option>
              <option value="director">감독</option>
            </select>
          </div>
          <div>
            <label className="label">팀 코드 <span className="text-gray-400 font-normal">(선수/코치 필수)</span></label>
            <input name="teamCode" className="input" placeholder="감독에게 받은 팀 코드" />
          </div>
          {errorMsg && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{errorMsg}</p>}
          <button type="submit" className="btn-primary w-full justify-center">
            가입하기
          </button>
        </form>
      </div>

      <p className="text-center text-sm text-gray-500 mt-4">
        이미 계정이 있으신가요?{' '}
        <Link href="/login" className="text-emerald-600 font-medium hover:underline">로그인</Link>
      </p>
    </div>
  )
}
