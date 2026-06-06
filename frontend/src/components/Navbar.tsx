'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

const NAV_ITEMS = [
  { href: '/dispatch', label: 'Dispatch', icon: '🗺️' },
  { href: '/live',     label: 'Live',     icon: '📡' },
  { href: '/history',  label: 'History',  icon: '📋' },
  { href: '/reports',  label: 'Reports',  icon: '📊' },
]

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<{ name: string; email: string } | null>(null)

  useEffect(() => {
    const u = localStorage.getItem('routeiq_user')
    if (u) setUser(JSON.parse(u))
  }, [])

  function logout() {
    localStorage.removeItem('routeiq_token')
    localStorage.removeItem('routeiq_user')
    router.push('/login')
  }

  return (
    <nav className="border-b border-[#22c55e1a] bg-surface-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/dispatch" className="flex items-center gap-2 font-bold text-lg">
          <span className="text-brand-500">⬡</span>
          <span className="font-mono text-brand-500">RouteIQ</span>
        </Link>

        {/* Links */}
        <div className="flex items-center gap-1">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${pathname.startsWith(item.href) ? 'active' : ''}`}
            >
              <span>{item.icon}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          ))}
        </div>

        {/* User */}
        <div className="flex items-center gap-3">
          {user && (
            <span className="text-sm text-[#6b7c70] hidden md:block">
              {user.name}
            </span>
          )}
          <button onClick={logout} className="btn-secondary text-xs py-1.5 px-3">
            Sign out
          </button>
        </div>
      </div>
    </nav>
  )
}
