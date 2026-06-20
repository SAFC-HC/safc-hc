import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  console.log('DASHBOARD USER:', user?.email, 'ERROR:', userError?.message)
  
  if (!user) {
    console.log('NO USER - redirecting to login')
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single()

  console.log('PROFILE:', profile, 'ERROR:', profileError?.message)

  if (!profile) {
    console.log('NO PROFILE - signing out')
    await supabase.auth.signOut()
    redirect('/login')
  }

  return (
    <div className="flex h-full min-h-screen">
      <Sidebar role={profile.role} name={profile.full_name} />
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
