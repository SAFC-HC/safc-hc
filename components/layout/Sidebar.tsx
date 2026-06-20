'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Role } from '@/lib/types'

interface NavItem {
  href: string
  label: string
  icon: string
  roles: Role[]
}

const NAV: NavItem[] = [
  { href: '/dashboard',  label: '대시보드',     icon: '📊', roles: ['director', 'coach', 'player'] },
  { href: '/notices',    label: '공지사항',     icon: '📢', roles: ['director', 'coach', 'player'] },
  { href: '/schedule',   label: '훈련 스케쥴',  icon: '📅', roles: ['director', 'coach', 'player'] },
  { href: '/condition',  label: '컨디션',       icon: '💪', roles: ['director', 'coach', 'player'] },
  { href: '/players',    label: '선수 관리',    icon: '👥', roles: ['director', 'coach'] },
  { href: '/training',   label: '훈련 일지',    icon: '📋', roles: ['director', 'coach', 'player'] },
  { href: '/matches',    label: '경기 관리',    icon: '⚽', roles: ['director', 'coach', 'player'] },
  { href: '/attendance', label: '참석 현황',    icon: '✅', roles: ['director', 'coach'] },
  { href: '/injuries',   label: '부상 관리',    icon: '🏥', roles: ['director', 'coach'] },
  { href: '/tasks',      label: '개인 과제',    icon: '📌', roles: ['director', 'coach', 'player'] },
  { href: '/meetings',   label: '지도진 미팅',  icon: '🗓️', roles: ['director', 'coach'] },
  { href: '/my-profile', label: '내 프로필',    icon: '👤', roles: ['player'] },
]

export default function Sidebar({ role, name }: { role: Role; name: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const filtered = NAV.filter(item => item.roles.includes(role))

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  return (
    <aside className="w-60 min-h-screen bg-gray-900 flex flex-col">
      <div className="px-4 py-5 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-2xl">⚽</span>
          <span className="text-white font-bold text-base leading-tight">SAFC 팀관리 매니저</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filtered.map(item => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active ? 'bg-emerald-600 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="px-4 py-4 border-t border-gray-700">
        <p className="text-gray-400 text-xs mb-1 truncate">{name}</p>
        <button onClick={handleLogout} className="text-gray-400 hover:text-white text-sm transition-colors">
          로그아웃
        </button>
      </div>
    </aside>
  )
}
