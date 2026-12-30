import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { listPublicCoursesApi } from '../../services/courseService'
import {
  getMemberCommissionsApi,
  getMemberTeamApi,
  getMemberWithdrawalsApi,
} from '../../services/memberService'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function MemberIncomeDonut({ breakdown }) {
  const size = 112
  const strokeWidth = 16
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const hasData = breakdown.some((b) => b.pct > 0)

  const segments = breakdown.reduce((acc, seg) => {
    const start = acc.length > 0 ? acc[acc.length - 1].end : 0
    return [
      ...acc,
      {
        ...seg,
        dashLength: (seg.pct / 100) * circumference,
        dashOffset: -((start / 100) * circumference),
        end: start + seg.pct,
      },
    ]
  }, [])

  return (
    <div className="relative flex h-[112px] w-[112px] shrink-0 items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {!hasData ? (
          <circle cx={size / 2} cy={size / 2} r={radius} fill="transparent" stroke="#1e3a8a" strokeWidth={strokeWidth} />
        ) : (
          segments
            .filter((s) => s.pct > 0)
            .map((seg) => (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${seg.dashLength} ${circumference - seg.dashLength}`}
                strokeDashoffset={seg.dashOffset}
              />
            ))
        )}
      </svg>
      <span className="absolute text-[14px] font-semibold text-white">
        {hasData ? '100%' : '0%'}
      </span>
    </div>
  )
}

export default function MemberDashboardPage() {
  const { session, currentMember } = useAppData()
  const token = session?.memberToken

  const [commissions, setCommissions] = useState([])
  const [withdrawals, setWithdrawals] = useState([])
  const [downline, setDownline] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)
  const [nowMs] = useState(() => Date.now())
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      getMemberCommissionsApi(token).catch(() => ({ commissions: [] })),
      getMemberWithdrawalsApi(token).catch(() => ({ withdrawals: [] })),
      getMemberTeamApi(token).catch(() => ({ downline: [] })),
      listPublicCoursesApi().catch(() => ({ courses: [] })),
    ])
      .then(([cRes, wRes, tRes, courseRes]) => {
        if (!active) return
        setCommissions(cRes.commissions || [])
        setWithdrawals(wRes.withdrawals || [])
        setDownline(tRes.downline || [])
        setCourses(courseRes.courses || [])
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const referralCode = currentMember?.referralCode || currentMember?.memberCode || currentMember?.id || ''
  const websiteUrl = import.meta.env.VITE_WEBSITE_URL || 'http://localhost:5174'
  const referralLink = `${websiteUrl}/register?ref=${referralCode}`

  const handleCopy = () => {
    navigator.clipboard?.writeText(referralLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const totalEarnings = useMemo(() => {
    const sum = commissions.filter((c) => c.status !== 'Rejected').reduce((s, c) => s + Number(c.amount || 0), 0)
    return Math.max(sum, Number(currentMember?.totalEarnings || 0))
  }, [commissions, currentMember])

  const monthlyEarnings = useMemo(() => {
    const base = new Date(nowMs)
    const buckets = []
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1)
      buckets.push({
        year: d.getFullYear(),
        monthIdx: d.getMonth(),
        month: MONTH_NAMES[d.getMonth()],
        val: 0,
      })
    }
    commissions
      .filter((c) => c.status !== 'Rejected')
      .forEach((c) => {
        if (!c.createdAt) return
        const dt = new Date(c.createdAt)
        const b = buckets.find((x) => x.year === dt.getFullYear() && x.monthIdx === dt.getMonth())
        if (b) b.val += Number(c.amount || 0)
      })
    return buckets
  }, [commissions, nowMs])

  const incomeBreakdown = useMemo(() => {
    const valid = commissions.filter((c) => c.status !== 'Rejected')
    const total = valid.reduce((s, c) => s + Number(c.amount || 0), 0)
    const groups = [
      { label: 'Direct Referral', types: ['Direct Referral'], color: '#38bdf8' },
      { label: 'Matching Income', types: ['Matching Income'], color: '#fbbf24' },
      { label: 'Level Income', types: ['Level Income'], color: '#34d399' },
      { label: 'Bonuses & Rank', types: ['Weekly Bonus', 'Leadership Bonus', 'Travel Fund', 'Rank & Bonus'], color: '#818cf8' },
    ]
    return groups.map((g) => {
      const amt = valid.filter((c) => g.types.includes(c.type)).reduce((s, c) => s + Number(c.amount || 0), 0)
      return {
        label: g.label,
        color: g.color,
        pct: total > 0 ? Math.round((amt / total) * 100) : 0,
      }
    })
  }, [commissions])

  const recentTx = useMemo(() => {
    const cTx = commissions.map((c) => ({
      id: `c-${c._id}`,
      title: c.type,
      amt: `+${formatRupee(c.amount)}`,
      isCredit: true,
      date: c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '-',
      ts: new Date(c.createdAt || 0).getTime(),
    }))
    const wTx = withdrawals.map((w) => ({
      id: `w-${w._id}`,
      title: 'Withdrawal Request',
      amt: `-${formatRupee(w.grossAmount)}`,
      isCredit: false,
      date: w.createdAt ? new Date(w.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '-',
      ts: new Date(w.createdAt || 0).getTime(),
    }))
    return [...cTx, ...wTx].sort((a, b) => b.ts - a.ts).slice(0, 4)
  }, [commissions, withdrawals])

  const cards = [
    { label: 'Total Earnings', value: formatRupee(totalEarnings), theme: 'blue' },
    { label: 'Available Wallet', value: formatRupee(currentMember?.walletBalance || 0), theme: 'gold' },
    { label: 'Direct Referrals', value: String(currentMember?.directs ?? 0), theme: 'blue' },
    { label: 'Total Team Members', value: String(downline.length), theme: 'gold' },
    { label: 'Left Team PV', value: `${currentMember?.leftPv ?? 0} PV`, theme: 'blue' },
    { label: 'Right Team PV', value: `${currentMember?.rightPv ?? 0} PV`, theme: 'gold' },
    { label: 'Current Rank', value: currentMember?.rank || 'Starter', theme: 'blue' },
    { label: 'Active Course', value: currentMember?.package || 'Standard', theme: 'gold' },
  ]

  const maxMonthly = Math.max(100, ...monthlyEarnings.map((m) => m.val))
  const eligibleCoursesCount = courses.filter((c) => {
    if (currentMember?.package === 'Premium') return true
    if (currentMember?.package === 'Standard') return c.package === 'Basic' || c.package === 'Standard'
    return c.package === 'Basic'
  }).length

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Welcome + Quick Referral Link */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/25 bg-gradient-to-r from-[#071a4a]/85 via-[#06153d]/80 to-[#0a235e]/85 p-4">
        <div>
          <h1 className="text-[21px] font-semibold text-white">
            Welcome, {currentMember?.name || 'Member'} 👋
          </h1>
          <p className="mt-0.5 text-[12.5px] text-sky-200/80">
            Member ID: <strong className="text-[#fbbf24]">{referralCode}</strong> •{' '}
            {currentMember?.package || 'Standard'} Package ({eligibleCoursesCount} Courses Unlocked) •{' '}
            KYC: <span className="text-emerald-300">{currentMember?.kycStatus || 'Pending'}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-400/35 bg-[#041030]/80 px-3 py-1.5">
          <span className="max-w-[240px] truncate text-[12px] text-sky-200">{referralLink}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="cursor-pointer rounded-lg bg-gradient-to-r from-[#f8d568] to-[#eab308] px-3 py-1 text-[11.5px] font-semibold text-[#061233]"
          >
            {copied ? 'Copied ✓' : 'Copy Link'}
          </button>
        </div>
      </div>

      {/* 8 Dashboard Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-2xl" />
            ))
          : cards.map((c) => {
              const isGold = c.theme === 'gold'
              return (
                <div
                  key={c.label}
                  className={`rounded-2xl border p-4 backdrop-blur-md ${
                    isGold
                      ? 'border-amber-400/50 bg-gradient-to-br from-[#784d0e]/50 via-[#3d2809]/70 to-[#171109]/90'
                      : 'border-sky-400/45 bg-gradient-to-br from-[#0e3a99]/55 via-[#082261]/75 to-[#041238]/90'
                  }`}
                >
                  <p className="text-[12px] text-sky-100/85">{c.label}</p>
                  <p className="mt-1 text-[21px] font-semibold tabular-nums text-white">{c.value}</p>
                </div>
              )
            })}
      </section>

      {/* Monthly Earnings + Income Distribution */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-7">
          <h2 className="text-[15.5px] font-semibold text-white">Monthly Earnings (Last 6 Months)</h2>
          <div className="mt-4 flex h-[170px] items-end justify-between gap-3 border-b border-l border-sky-400/20 px-4 pb-6">
            {monthlyEarnings.map((m) => (
              <div key={m.month} className="relative flex h-full flex-1 flex-col items-center justify-end">
                <div
                  className="w-full max-w-[34px] rounded-t-lg bg-gradient-to-t from-[#1d4ed8] via-[#0ea5e9] to-[#7dd3fc] shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                  style={{ height: `${Math.max(6, Math.round((m.val / maxMonthly) * 100))}%` }}
                  title={formatRupee(m.val)}
                />
                <span className="absolute -bottom-5 text-[11px] text-slate-300">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-5">
          <h2 className="text-[15.5px] font-semibold text-white">Income Distribution</h2>
          <div className="my-auto flex flex-col items-center gap-5 py-3 sm:flex-row">
            <MemberIncomeDonut breakdown={incomeBreakdown} />
            <div className="w-full flex-1 space-y-2 text-[12.5px]">
              {incomeBreakdown.map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-200">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.label}
                  </span>
                  <span className="font-semibold tabular-nums text-white">{item.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Transactions + Recent Joining Members */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15.5px] font-semibold text-white">Recent Transactions</h2>
            <Link to="/member/wallet" className="text-[12px] text-sky-300 hover:text-[#fbbf24]">
              View Wallet →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {recentTx.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-slate-300">No wallet transactions yet.</p>
            ) : (
              recentTx.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between rounded-xl border border-sky-400/20 bg-[#081c4f]/65 px-3.5 py-2.5 text-[13px]">
                  <div>
                    <p className="font-medium text-white">{tx.title}</p>
                    <p className="text-[11px] text-slate-300/75">{tx.date}</p>
                  </div>
                  <span className={`font-semibold tabular-nums ${tx.isCredit ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {tx.amt}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15.5px] font-semibold text-white">Recent Team Members</h2>
            <Link to="/member/referrals" className="text-[12px] text-sky-300 hover:text-[#fbbf24]">
              All Referrals →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {downline.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-slate-300">
                Share your Referral Link to grow your team!
              </p>
            ) : (
              downline.slice(0, 4).map((m) => (
                <div key={m._id} className="flex items-center justify-between rounded-xl border border-sky-400/20 bg-[#081c4f]/65 px-3.5 py-2.5 text-[13px]">
                  <div>
                    <p className="font-medium text-white">{m.name}</p>
                    <p className="text-[11px] text-sky-300/80">{m.memberCode} • {m.package}</p>
                  </div>
                  <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] text-sky-200">
                    {m.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
