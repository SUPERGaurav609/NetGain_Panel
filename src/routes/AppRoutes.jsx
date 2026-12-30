import { useEffect, useRef } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/layout/DashboardLayout'
import MemberLayout from '../components/layout/MemberLayout'
import { useAppData } from '../hooks/useAppData'
import BonusPoolsPage from '../pages/BonusPoolsPage'
import CoursesPage from '../pages/CoursesPage'
import DashboardPage from '../pages/DashboardPage'
import GenealogyPage from '../pages/GenealogyPage'
import IncomePage from '../pages/IncomePage'
import KycPage from '../pages/KycPage'
import LoginPage from '../pages/LoginPage'
import MembersPage from '../pages/MembersPage'
import PackagesPage from '../pages/PackagesPage'
import PaymentsPage from '../pages/PaymentsPage'
import ProfilePage from '../pages/ProfilePage'
import RankRewardsPage from '../pages/RankRewardsPage'
import ReportsPage from '../pages/ReportsPage'
import SettingsPage from '../pages/SettingsPage'
import SupportPage from '../pages/SupportPage'
import TeamBusinessPage from '../pages/TeamBusinessPage'
import WalletPage from '../pages/WalletPage'
import MemberBonusesPage from '../pages/member/MemberBonusesPage'
import MemberDashboardPage from '../pages/member/MemberDashboardPage'
import MemberEarningsPage from '../pages/member/MemberEarningsPage'
import MemberKycPage from '../pages/member/MemberKycPage'
import MemberLearningPage from '../pages/member/MemberLearningPage'
import MemberPackagePage from '../pages/member/MemberPackagePage'
import MemberPaymentsPage from '../pages/member/MemberPaymentsPage'
import MemberProfilePage from '../pages/member/MemberProfilePage'
import MemberRankPage from '../pages/member/MemberRankPage'
import MemberReferralsPage from '../pages/member/MemberReferralsPage'
import MemberSettingsPage from '../pages/member/MemberSettingsPage'
import MemberSupportPage from '../pages/member/MemberSupportPage'
import MemberTeamBusinessPage from '../pages/member/MemberTeamBusinessPage'
import MemberTeamPage from '../pages/member/MemberTeamPage'
import MemberWalletPage from '../pages/member/MemberWalletPage'
import MemberWithdrawalsPage from '../pages/member/MemberWithdrawalsPage'

function resolveWebsiteUrl() {
  const isLocal =
    typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
  const fallback = isLocal ? 'http://localhost:5174' : 'https://net-gain-website.vercel.app'
  const configured = (import.meta.env.VITE_WEBSITE_URL || fallback).replace(/\/+$/, '')
  if (typeof window !== 'undefined' && configured === window.location.origin) {
    if (window.location.port === '5174') return `${window.location.protocol}//${window.location.hostname}:5173`
    if (window.location.port === '5173') return `${window.location.protocol}//${window.location.hostname}:5174`
  }
  return configured
}

const WEBSITE_URL = resolveWebsiteUrl()

function MemberAuthRedirect() {
  useEffect(() => {
    window.location.replace(`${WEBSITE_URL}/login`)
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#040d24] text-white">
      <div className="rounded-2xl border border-sky-400/35 bg-[#081c4f]/80 px-6 py-5 text-center shadow-lg">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
        <p className="mt-3 text-[13.5px] font-medium text-sky-100">
          Redirecting to Member Login...
        </p>
      </div>
    </div>
  )
}

function MemberSsoHandler() {
  const { session, currentMember, loginMemberWithToken } = useAppData()
  const isAlreadyMember = Boolean(
    session?.role === 'member' && session?.memberToken && currentMember,
  )
  const startedRef = useRef(false)

  useEffect(() => {
    if (isAlreadyMember || startedRef.current) return

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const searchParams = new URLSearchParams(window.location.search)
    const token = hashParams.get('token') || searchParams.get('token')
    const encodedMember = hashParams.get('m')

    if (!token) {
      window.location.replace(`${WEBSITE_URL}/login`)
      return
    }

    startedRef.current = true
    let preloadedMember = null
    if (encodedMember) {
      try {
        preloadedMember = JSON.parse(decodeURIComponent(escape(atob(encodedMember))))
      } catch {
        preloadedMember = null
      }
    }

    loginMemberWithToken(token, preloadedMember).catch(() => {
      window.location.replace(`${WEBSITE_URL}/login`)
    })
  }, [isAlreadyMember, loginMemberWithToken])

  if (isAlreadyMember) {
    return <Navigate to="/member/dashboard" replace />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#040d24] text-white">
      <div className="rounded-2xl border border-sky-400/35 bg-[#081c4f]/80 px-6 py-5 text-center shadow-lg">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
        <p className="mt-3 text-[13.5px] font-medium text-sky-100">
          Opening Member Portal...
        </p>
      </div>
    </div>
  )
}

export default function AppRoutes() {
  const navigate = useNavigate()
  const {
    session,
    currentMember,
    loginAsSuperAdmin,
    returnToSuperAdmin,
    logout,
  } = useAppData()

  const isSuperAdmin = Boolean(session?.role === 'superadmin' && session?.token)
  const isMember = Boolean(
    session?.role === 'member' && session?.memberToken && currentMember,
  )

  const handleSuperAdminLogin = async (email, password) => {
    await loginAsSuperAdmin(email, password)
    navigate('/dashboard', { replace: true })
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const handleMemberLogout = () => {
    const wasImpersonated = Boolean(session?.impersonatedByAdmin)
    logout()
    if (wasImpersonated) {
      navigate('/login', { replace: true })
    } else {
      window.location.replace(`${WEBSITE_URL}/login`)
    }
  }

  const handleReturnToAdmin = () => {
    returnToSuperAdmin()
    navigate('/members', { replace: true })
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isSuperAdmin ? (
            <Navigate to="/dashboard" replace />
          ) : isMember ? (
            <Navigate to="/member/dashboard" replace />
          ) : (
            <LoginPage onSuperAdminLogin={handleSuperAdminLogin} />
          )
        }
      />

      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route path="/member/sso" element={<MemberSsoHandler />} />

      {/* Super Admin Routes */}
      <Route
        element={
          isSuperAdmin ? (
            <DashboardLayout onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/members" element={<MembersPage />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/genealogy" element={<GenealogyPage />} />
        <Route path="/team-business" element={<TeamBusinessPage />} />
        <Route path="/income" element={<IncomePage />} />
        <Route path="/bonuses" element={<BonusPoolsPage />} />
        <Route path="/rank" element={<RankRewardsPage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/kyc" element={<KycPage />} />
        <Route path="/payments" element={<PaymentsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* Member Portal Routes */}
      <Route
        element={
          isMember ? (
            <MemberLayout
              onLogout={handleMemberLogout}
              onReturnToAdmin={handleReturnToAdmin}
            />
          ) : (
            <MemberAuthRedirect />
          )
        }
      >
        <Route path="/member/dashboard" element={<MemberDashboardPage />} />
        <Route path="/member/profile" element={<MemberProfilePage />} />
        <Route path="/member/package" element={<MemberPackagePage />} />
        <Route path="/member/learning" element={<MemberLearningPage />} />
        <Route path="/member/referrals" element={<MemberReferralsPage />} />
        <Route path="/member/team" element={<MemberTeamPage />} />
        <Route path="/member/team-business" element={<MemberTeamBusinessPage />} />
        <Route path="/member/earnings" element={<MemberEarningsPage />} />
        <Route path="/member/rank" element={<MemberRankPage />} />
        <Route path="/member/bonuses" element={<MemberBonusesPage />} />
        <Route path="/member/wallet" element={<MemberWalletPage />} />
        <Route path="/member/withdrawals" element={<MemberWithdrawalsPage />} />
        <Route path="/member/kyc" element={<MemberKycPage />} />
        <Route path="/member/payments" element={<MemberPaymentsPage />} />
        <Route path="/member/support" element={<MemberSupportPage />} />
        <Route path="/member/settings" element={<MemberSettingsPage />} />
      </Route>

      <Route
        path="*"
        element={
          <Navigate
            to={
              isSuperAdmin
                ? '/dashboard'
                : isMember
                  ? '/member/dashboard'
                  : '/login'
            }
            replace
          />
        }
      />
    </Routes>
  )
}
