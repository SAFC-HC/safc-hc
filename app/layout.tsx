import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'SAFC 팀관리 매니저',
  description: '유소년 축구클럽 선수 성장관리 & 훈련 로그',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full">
      <body className="h-full">{children}</body>
    </html>
  )
}
