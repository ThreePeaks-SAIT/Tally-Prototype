'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTransition } from 'react'
import {
  BotMessageSquare,
  Boxes,
  ClipboardList,
  FileText,
  LayoutDashboard,
  PackageCheck,
  Settings,
  SquareCheckBig,
  Trash2,
} from 'lucide-react'

import { signOut } from '@/features/auth/actions/sign-out'
import type { AuthenticatedUser, UserRole } from '@/features/auth'
import { cn } from '@/lib/utils'

interface AppShellProps {
  children: React.ReactNode
  user: AuthenticatedUser
}

type NavigationItem = {
  href: string
  icon: typeof LayoutDashboard
  label: string
  available: boolean
  roles?: UserRole[]
}

const navigation: NavigationItem[] = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', available: true },
  { href: '/inventory', icon: Boxes, label: 'Inventory', available: true },
  { href: '/count', icon: SquareCheckBig, label: 'Count', available: true },
  { href: '/waste', icon: Trash2, label: 'Waste', available: false },
  { href: '/orders', icon: PackageCheck, label: 'Orders', available: false },
  { href: '/invoices', icon: FileText, label: 'Invoices', available: false },
  { href: '/ask-tally', icon: BotMessageSquare, label: 'Ask Tally', available: false, roles: ['owner'] },
  { href: '/audit', icon: ClipboardList, label: 'Audit', available: false, roles: ['owner'] },
  { href: '/settings/access', icon: Settings, label: 'Settings', available: true, roles: ['owner'] },
]

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isSigningOut, startSignOut] = useTransition()
  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[216px_minmax(0,1fr)]">
      <aside className="border-b border-border bg-surface md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r">
        <div className="flex h-16 items-center gap-3 border-b border-border-soft px-5">
          <div className="grid h-8 w-8 place-items-center rounded bg-foreground text-title-sm font-bold text-primary-foreground">T</div>
          <span className="text-title-sm font-bold tracking-tight">Tally</span>
        </div>

        <nav aria-label="Primary navigation" className="overflow-x-auto p-3 md:flex-1 md:overflow-visible">
          <ul className="flex min-w-max gap-1 md:min-w-0 md:flex-col">
            {navigation.filter(({ roles }) => !roles || roles.includes(user.role)).map(({ available, href, icon: Icon, label }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`)
              const className = cn(
                'flex h-11 items-center gap-3 rounded px-3 text-body-sm font-medium transition-colors',
                active && 'bg-primary text-primary-foreground',
                !active && available && 'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
                !available && 'cursor-not-allowed text-foreground-muted',
              )

              return (
                <li key={href}>
                  {available ? (
                    <Link aria-current={active ? 'page' : undefined} className={className} href={href}>
                      <Icon aria-hidden="true" size={17} />
                      {label}
                    </Link>
                  ) : (
                    <span aria-disabled="true" className={className} title="Planned after the demo">
                      <Icon aria-hidden="true" size={17} />
                      {label}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="hidden border-t border-border-soft p-4 md:block">
          <div className="flex items-center gap-3">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-caption font-bold text-primary-foreground">
              {initials || 'T'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body-sm font-semibold">{user.name}</p>
              <p className="text-caption capitalize text-foreground-muted">{user.role}</p>
            </div>
          </div>
          <button
            className="mt-3 w-full rounded border border-border px-3 py-2 text-caption font-semibold text-foreground-muted hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
            disabled={isSigningOut}
            onClick={() => {
              startSignOut(async () => {
                await signOut()
                router.replace('/login')
                router.refresh()
              })
            }}
            type="button"
          >
            {isSigningOut ? 'Signing out…' : 'Switch user'}
          </button>
        </div>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  )
}
