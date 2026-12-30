import { useEffect, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { useAppData } from '../../hooks/useAppData'
import LogoutConfirmModal from '../common/LogoutConfirmModal'
import MemberSidebar from './MemberSidebar'

export default function MemberLayout({ onLogout, onReturnToAdmin }) {
  const { currentMember, session } = useAppData()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)

  useEffect(() => {
    if (session?.impersonatedByAdmin) return undefined
    const handlePopState = () => {
      if (!window.location.pathname.startsWith('/member')) {
        window.history.pushState(null, '', '/member/dashboard')
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [session?.impersonatedByAdmin])

  const initials = (currentMember?.name || 'Member')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="flex h-screen w-full overflow-hidden bg-gradient-to-br from-[#040d28] via-[#06153d] to-[#020818] text-white">
      <MemberSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onRequestLogout={() => setLogoutModalOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Impersonation Banner if logged in by Super Admin */}
        {session?.impersonatedByAdmin && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 bg-gradient-to-r from-[#78350f]/90 via-[#92400e]/90 to-[#78350f]/90 px-4 py-1.5 text-[12px] text-amber-100">
            <span>
              Super Admin View: Logged in as{' '}
              <strong className="text-white">
                {currentMember?.name} ({currentMember?.id})
              </strong>
            </span>
            <button
              type="button"
              onClick={onReturnToAdmin}
              className="cursor-pointer rounded-lg bg-[#fbbf24] px-3 py-1 text-[11.5px] font-semibold text-[#061233] transition hover:brightness-105"
            >
              ← Return to Super Admin
            </button>
          </div>
        )}

        {/* Member Topbar */}
        <header className="z-20 flex h-14 shrink-0 items-center justify-between border-b border-sky-400/20 bg-[#040f2e]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              aria-label="Toggle menu"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-sky-400/10 text-sky-200 lg:hidden"
            >
              ☰
            </button>
            <div className="hidden text-[12.5px] text-sky-200/85 sm:block">
              Active Package:{' '}
              <span className="font-semibold text-[#fbbf24]">
                {currentMember?.package || 'Standard'}
              </span>{' '}
              • Rank:{' '}
              <span className="font-semibold text-white">
                {currentMember?.rank || 'Gold'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/member/profile"
              className="flex items-center gap-2 rounded-full border border-sky-400/25 bg-[#081c4f]/70 py-1 pl-1 pr-3 transition hover:border-amber-400/50"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#38bdf8] to-[#1d4ed8] text-[11px] font-semibold text-white">
                {initials}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-[12px] font-semibold leading-tight text-white">
                  {currentMember?.name}
                </p>
                <p className="text-[10px] tabular-nums text-sky-300/80">
                  ID: {currentMember?.id}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              title="Logout"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-rose-400/35 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/20"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <Outlet />
        </main>
      </div>

      <LogoutConfirmModal
        isOpen={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={() => {
          setLogoutModalOpen(false)
          onLogout()
        }}
      />
    </div>
  )
}
