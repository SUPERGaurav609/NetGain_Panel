import { NavLink } from 'react-router-dom'

const MEMBER_MENU = [
  { id: 'dashboard', label: '01. Dashboard', path: '/member/dashboard', icon: 'dashboard' },
  { id: 'profile', label: '02. My Profile', path: '/member/profile', icon: 'profile' },
  { id: 'package', label: '03. My Course Plan', path: '/member/package', icon: 'package' },
  { id: 'learning', label: '04. My Learning', path: '/member/learning', icon: 'learning' },
  { id: 'referrals', label: '05. My Referrals', path: '/member/referrals', icon: 'referrals' },
  { id: 'team', label: '06. My Team / Genealogy', path: '/member/team', icon: 'team' },
  { id: 'team-business', label: '07. Team Business & PV', path: '/member/team-business', icon: 'business' },
  { id: 'earnings', label: '08. My Earnings', path: '/member/earnings', icon: 'earnings' },
  { id: 'rank', label: '09. My Rank & Rewards', path: '/member/rank', icon: 'rank' },
  { id: 'bonuses', label: '10. Bonus & Incentives', path: '/member/bonuses', icon: 'bonuses' },
  { id: 'wallet', label: '11. My Wallet', path: '/member/wallet', icon: 'wallet' },
  { id: 'withdrawals', label: '12. Withdrawals', path: '/member/withdrawals', icon: 'withdrawals' },
  { id: 'kyc', label: '13. KYC Verification', path: '/member/kyc', icon: 'kyc' },
  { id: 'payments', label: '14. Payment History', path: '/member/payments', icon: 'payments' },
  { id: 'support', label: '15. Help & Support', path: '/member/support', icon: 'support' },
  { id: 'settings', label: '16. Settings', path: '/member/settings', icon: 'settings' },
]

function MemberIcon({ name, active }) {
  const cls = `h-4 w-4 shrink-0 ${active ? 'text-[#061233]' : 'text-sky-200/80'}`
  switch (name) {
    case 'dashboard':
      return <svg className={cls} viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" /></svg>
    case 'profile':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" /></svg>
    case 'package':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /></svg>
    case 'learning':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></svg>
    case 'referrals':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg>
    case 'team':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="3" width="6" height="4" rx="1" /><rect x="3" y="17" width="6" height="4" rx="1" /><rect x="15" y="17" width="6" height="4" rx="1" /><path d="M12 7v5m-6 5v-3a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" /></svg>
    case 'business':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" /></svg>
    case 'earnings':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M14.8 9a2 2 0 0 0-1.8-1h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1M12 6v2m0 8v2" /></svg>
    case 'rank':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="6" /><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11" /></svg>
    case 'bonuses':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" /></svg>
    case 'wallet':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" /><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" /></svg>
    case 'withdrawals':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M12 9v6m0 0-2.5-2.5M12 15l2.5-2.5" /></svg>
    case 'kyc':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg>
    case 'payments':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
    case 'support':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" /></svg>
    default:
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></svg>
  }
}

export default function MemberSidebar({ isOpen, onClose, onRequestLogout }) {
  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-[240px] shrink-0 flex-col border-r border-sky-400/25 bg-gradient-to-b from-[#06153d] via-[#040f2e] to-[#02081a] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex shrink-0 flex-col items-center px-5 pb-2.5 pt-3.5 text-center">
          <img
            src="/netgain_logo.png"
            alt="NetGain Affiliate"
            className="h-auto w-[112px] object-contain"
          />
          <span className="mt-1 rounded-full border border-sky-400/35 bg-sky-400/10 px-2.5 py-0.5 text-[10px] font-medium tracking-wider text-sky-200">
            MEMBER PORTAL
          </span>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-1">
          {MEMBER_MENU.map((item) => (
            <NavLink
              key={item.id}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] transition ${
                  isActive
                    ? 'bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#b47b14] font-semibold text-[#061233] shadow-[0_4px_14px_rgba(234,179,8,0.3)]'
                    : 'font-normal text-slate-200/85 hover:bg-sky-400/10 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <MemberIcon name={item.icon} active={isActive} />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-sky-400/20 p-3">
          <button
            type="button"
            onClick={onRequestLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 py-2 text-[12.5px] font-medium text-rose-300 transition hover:bg-rose-500/20"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  )
}
