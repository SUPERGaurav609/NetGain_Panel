import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppData } from '../../hooks/useAppData'

export default function Topbar({ onToggleSidebar, onLogout }) {
  const { adminProfile, members } = useAppData()
  const [notifOpen, setNotifOpen] = useState(false)
  const pendingKycCount = (members || []).filter((m) => (m.kycStatus || 'Pending') === 'Pending').length
  const displayName = adminProfile?.fullName || 'Super Admin'
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <header className="z-20 flex h-14 shrink-0 items-center justify-between border-b border-sky-400/20 bg-[#040f2e]/90 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile Menu + Brand Badge */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-sky-400/10 text-sky-200 transition hover:bg-sky-400/20 lg:hidden"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className="hidden h-8 w-8 items-center justify-center rounded-lg border border-sky-400/35 bg-[#09215c] text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.2)] lg:flex">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2 2 7l10 5 10-5-10-5Zm0 9L2 6v11l10 5 10-5V6l-10 5Z" />
          </svg>
        </div>
      </div>

      {/* Right: Notification Bell + Admin Profile + Logout Icon */}
      <div className="relative flex items-center gap-3">
        <button
          type="button"
          onClick={() => setNotifOpen((prev) => !prev)}
          aria-label="Notifications"
          className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-sky-400/30 bg-[#081c4f]/80 text-sky-200 transition hover:bg-sky-400/20"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2a7 7 0 0 0-7 7v4.29l-1.71 1.7A1 1 0 0 0 4 17h16a1 1 0 0 0 .71-1.71L19 13.29V9a7 7 0 0 0-7-7Zm0 20a3 3 0 0 0 2.83-2H9.17A3 3 0 0 0 12 22Z" />
          </svg>
          {pendingKycCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#040f2e]" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-sky-400/35 bg-[#061742]/95 p-3.5 text-white shadow-[0_12px_32px_rgba(2,6,23,0.7)] backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-sky-400/20 pb-2">
              <span className="text-[12.5px] font-semibold text-white">System Alerts</span>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="cursor-pointer text-[11px] text-slate-300 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="mt-2.5 space-y-2 text-[12px]">
              <Link
                to="/kyc"
                onClick={() => setNotifOpen(false)}
                className="block rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-3 py-2 transition hover:border-amber-400/45"
              >
                <p className="font-medium text-amber-300">
                  {pendingKycCount} Pending KYC Review{pendingKycCount === 1 ? '' : 's'}
                </p>
                <p className="text-[11px] text-sky-200/75">Click to verify &amp; activate members</p>
              </Link>
              <Link
                to="/wallet"
                onClick={() => setNotifOpen(false)}
                className="block rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-3 py-2 transition hover:border-sky-300/45"
              >
                <p className="font-medium text-sky-200">Wallet &amp; Withdrawal Queue</p>
                <p className="text-[11px] text-slate-300/75">Review payout requests (Min ₹100 • 2% TDS)</p>
              </Link>
            </div>
          </div>
        )}

        <Link
          to="/profile"
          title="View Profile"
          className="flex items-center gap-2 rounded-full border border-sky-400/25 bg-[#081c4f]/70 py-1 pl-1 pr-3 transition hover:border-amber-400/50"
        >
          {adminProfile?.profileImage ? (
            <img
              src={adminProfile.profileImage}
              alt={displayName}
              className="h-7 w-7 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#fbbf24] to-[#d97706] text-[11px] font-semibold text-[#061233]">
              {initials}
            </div>
          )}
          <div className="hidden text-left sm:block">
            <p className="text-[12px] font-semibold leading-tight text-white">
              {displayName}
            </p>
            <p className="text-[10px] font-normal text-sky-300/80">
              {adminProfile?.role || 'Administrator'}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          title="Logout"
          aria-label="Logout"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-rose-400/35 bg-rose-500/10 text-rose-300 transition hover:border-rose-400/70 hover:bg-rose-500/20 hover:text-rose-200"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </header>
  )
}
