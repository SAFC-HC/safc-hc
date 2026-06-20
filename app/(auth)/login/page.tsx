import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

interface Props {
  searchParams: Promise<{ error?: string }>
}

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams
  const errorMsg = params.error ? decodeURIComponent(params.error) : null

  async function login(formData: FormData) {
    'use server'
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    console.log('LOGIN RESULT:', { user: data?.user?.email, error: error?.message, session: !!data?.session })
    if (error) {
      redirect('/login?error=' + encodeURIComponent(error.message))
    }
    redirect('/dashboard')
  }

  return (
    <div className="w-full max-w-sm">
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">⚽</div>
        <h1 className="text-2xl font-bold text-gray-900">SAFC 팀관리 매니저</h1>
        <p className="text-gray-500 text-sm mt-1">클럽 계정으로 로그인하세요</p>
      </div>

      <div className="card">
        <form action={login} className="space-y-4">
          <div>
            <label className="label">이메일</label>
            <input name="email" type="email" className="input" placeholder="name@example.com" required />
          </div>
          <div>
            <label className="label">비밀번호</label>
            <input name="password" type="password" className="input" placeholder="••••••••" required />
          </div>
          {errorMsg && (
            <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{errorMsg}</p>
          )}
          <button type="submit" className="btn-primary w-full justify-center">
            로그인
          </button>
        </form>
      </div>

      <p className="text-center text-sm text-gray-500 mt-4">
        계정이 없으신가요?{' '}
        <Link href="/signup" className="text-emerald-600 font-medium hover:underline">회원가입</Link>
      </p>
    </div>
  )
}
