import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MemberFullViewModal from '../components/common/MemberFullViewModal'
import { Skeleton } from '../components/common/Skeleton'
import { QUICK_ACTIONS } from '../constants/navigation'
import { useAppData } from '../hooks/useAppData'
import { adminListCommissionsApi } from '../services/commissionService'
import { adminListCoursesApi } from '../services/courseService'
import {
  adminDeleteMemberApi,
  adminListMembersApi,
  adminUpdateMemberApi,
} from '../services/memberService'
import { adminListPaymentsApi } from '../services/paymentService'
import { adminListWithdrawalsApi } from '../services/withdrawalService'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const PACKAGE_PRICES = { Basic: 2499, Standard: 4999, Premium: 9999 }

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function KpiIcon({ type, theme }) {
  const color = theme === 'gold' ? 'text-[#fbbf24]' : 'text-[#38bdf8]'
  const cls = `h-7 w-7 ${color} drop-shadow-[0_0_10px_currentColor]`

  switch (type) {
    case 'users':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5Z" />
        </svg>
      )
    case 'activeUser':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-3.87 0-7 2.02-7 4.5V20h14v-1.5c0-2.48-3.13-4.5-7-4.5Z" />
        </svg>
      )
    case 'business':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
          <path d="M15 9h4v4" />
        </svg>
      )
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M6 12h.01M18 12h.01" />
        </svg>
      )
  }
}

function BusinessPerformanceChart({ data }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const width = 620
  const height = 195
  const padLeft = 48
  const padRight = 20
  const padTop = 16
  const padBottom = 28
  const chartW = width - padLeft - padRight
  const chartH = height - padTop - padBottom

  const maxVal = Math.max(1000, ...data.map((d) => Math.max(d.business, d.payouts)))
  const getX = (i) => padLeft + (i / Math.max(1, data.length - 1)) * chartW
  const getY = (val) => padTop + chartH - (val / maxVal) * chartH

  const businessPoints = data.map((d, i) => `${getX(i)},${getY(d.business)}`).join(' ')
  const payoutPoints = data.map((d, i) => `${getX(i)},${getY(d.payouts)}`).join(' ')
  const businessArea = `${padLeft},${padTop + chartH} ${businessPoints} ${getX(data.length - 1)},${padTop + chartH}`
  const payoutArea = `${padLeft},${padTop + chartH} ${payoutPoints} ${getX(data.length - 1)},${padTop + chartH}`

  const yTicks = [0, Math.round(maxVal * 0.25), Math.round(maxVal * 0.5), Math.round(maxVal * 0.75), maxVal]
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : data[data.length - 1]

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[185px] w-full overflow-visible"
        role="img"
        aria-label="Business Performance Chart"
      >
        <defs>
          <linearGradient id="darkBusinessArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="darkPayoutArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#b45309" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, idx) => {
          const y = getY(tick)
          return (
            <g key={idx}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="rgba(56,189,248,0.14)" strokeWidth="1" />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-medium">
                {tick >= 1000 ? `${Math.round(tick / 1000)}k` : tick}
              </text>
            </g>
          )
        })}

        {data.map((d, i) => {
          const x = getX(i)
          return (
            <g key={d.month}>
              <line x1={x} y1={padTop} x2={x} y2={padTop + chartH} stroke="rgba(56,189,248,0.08)" strokeWidth="1" />
              <text x={x} y={height - 6} textAnchor="middle" className="fill-slate-400 text-[10.5px] font-medium">
                {d.month}
              </text>
            </g>
          )
        })}

        <polygon points={businessArea} fill="url(#darkBusinessArea)" />
        <polygon points={payoutArea} fill="url(#darkPayoutArea)" />
        <polyline fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={businessPoints} />
        <polyline fill="none" stroke="#fbbf24" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" points={payoutPoints} />

        {data.map((d, i) => {
          const cx = getX(i)
          const cyB = getY(d.business)
          const cyP = getY(d.payouts)
          const isHovered = hoveredIdx === i
          return (
            <g
              key={d.month}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect x={cx - 28} y={padTop} width="56" height={chartH} fill="transparent" />
              <circle cx={cx} cy={cyB} r={isHovered ? 5 : 3.5} fill="#38bdf8" stroke="#061742" strokeWidth="1.8" />
              <circle cx={cx} cy={cyP} r={isHovered ? 5 : 3.5} fill="#fbbf24" stroke="#061742" strokeWidth="1.8" />
            </g>
          )
        })}
      </svg>

      {activePoint && (
        <div className="pointer-events-none absolute right-3 top-3 rounded-xl border border-sky-400/45 bg-[#041030]/90 px-3 py-1.5 shadow-[0_0_20px_rgba(56,189,248,0.25)] backdrop-blur-md">
          <p className="text-[11px] text-sky-200/80">{activePoint.month}</p>
          <p className="text-[13px] font-semibold tabular-nums text-white">
            {formatRupee(activePoint.business)}
          </p>
          <p className="text-[11.5px] font-medium tabular-nums text-[#fbbf24]">
            {formatRupee(activePoint.payouts)}
          </p>
        </div>
      )}
    </div>
  )
}

function IncomeDonutChart({ distribution }) {
  const size = 136
  const strokeWidth = 20
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const hasData = distribution.some((d) => d.percentage > 0)

  const segments = distribution.reduce((acc, seg) => {
    const startOffset = acc.length > 0 ? acc[acc.length - 1].endOffset : 0
    return [
      ...acc,
      {
        ...seg,
        dashLength: (seg.percentage / 100) * circumference,
        dashOffset: -((startOffset / 100) * circumference),
        endOffset: startOffset + seg.percentage,
      },
    ]
  }, [])

  return (
    <div className="relative flex h-[136px] w-[136px] shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 drop-shadow-[0_0_12px_rgba(56,189,248,0.25)]"
        role="img"
        aria-label="Income Distribution Donut Chart"
      >
        {!hasData ? (
          <circle cx={size / 2} cy={size / 2} r={radius} fill="transparent" stroke="#1e3a8a" strokeWidth={strokeWidth} />
        ) : (
          segments
            .filter((s) => s.percentage > 0)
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
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[17px] font-semibold leading-none tabular-nums text-white">
          {hasData ? '100%' : '0%'}
        </span>
        <span className="mt-0.5 text-[9.5px] font-normal text-sky-200/80">Total Income</span>
      </div>
    </div>
  )
}

function QuickActionIcon({ id }) {
  const cls = 'h-6 w-6 text-sky-300'
  switch (id) {
    case 'add-member':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6Zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z" />
        </svg>
      )
    case 'add-course':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M9 12h6M12 9v6" />
        </svg>
      )
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6M9 17v-4m3 4v-6m3 6v-2" />
        </svg>
      )
  }
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { session } = useAppData()
  const token = session?.token

  const [members, setMembers] = useState([])
  const [payments, setPayments] = useState([])
  const [commissions, setCommissions] = useState([])
  const [withdrawals, setWithdrawals] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)
  const [nowMs] = useState(() => Date.now())

  const [selectedMember, setSelectedMember] = useState(null)
  const [editingMember, setEditingMember] = useState(null)
  const [editStatus, setEditStatus] = useState('Active')
  const [editPkg, setEditPkg] = useState('Standard')
  const [savingEdit, setSavingEdit] = useState(false)
  const [memberToDelete, setMemberToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminListMembersApi(token).catch(() => ({ members: [] })),
      adminListPaymentsApi(token).catch(() => ({ payments: [] })),
      adminListCommissionsApi(token).catch(() => ({ commissions: [] })),
      adminListWithdrawalsApi(token).catch(() => ({ withdrawals: [] })),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([mRes, pRes, cRes, wRes, courseRes]) => {
        if (!active) return
        setMembers(mRes.members || [])
        setPayments(pRes.payments || [])
        setCommissions(cRes.commissions || [])
        setWithdrawals(wRes.withdrawals || [])
        setCourses(courseRes.courses || [])
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const kpiStats = useMemo(() => {
    const activeMembers = members.filter((m) => m.status === 'Active').length
    const pendingKyc = members.filter((m) => (m.kycStatus || 'Pending') === 'Pending').length
    const paymentTotal = payments
      .filter((p) => p.status === 'Success')
      .reduce((s, p) => s + Number(p.amount || 0), 0)
    const fallbackVolume = members.reduce(
      (s, m) => s + (PACKAGE_PRICES[m.package] || 4999),
      0,
    )
    const totalBusiness = paymentTotal > 0 ? paymentTotal : fallbackVolume
    const totalPayouts =
      commissions
        .filter((c) => c.status === 'Approved' || c.status === 'Paid')
        .reduce((s, c) => s + Number(c.amount || 0), 0) +
      withdrawals
        .filter((w) => w.status === 'Paid')
        .reduce((s, w) => s + Number(w.netAmount || 0), 0)

    return [
      { id: 'total-members', label: 'Total Members', value: members.length.toLocaleString('en-IN'), change: `${activeMembers} active`, icon: 'users', theme: 'blue' },
      { id: 'active-members', label: 'Active Members', value: activeMembers.toLocaleString('en-IN'), change: `${pendingKyc} pending KYC`, icon: 'activeUser', theme: 'gold' },
      { id: 'total-business', label: 'Total Business', value: formatRupee(totalBusiness), change: `${courses.length} PDF courses`, icon: 'business', theme: 'blue' },
      { id: 'total-payouts', label: 'Total Payouts', value: formatRupee(totalPayouts), change: `${commissions.length} commissions`, icon: 'payouts', theme: 'gold' },
    ]
  }, [members, payments, commissions, withdrawals, courses])

  const monthlyChartData = useMemo(() => {
    const base = new Date(nowMs)
    const buckets = []
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1)
      buckets.push({
        year: d.getFullYear(),
        monthIdx: d.getMonth(),
        month: MONTH_NAMES[d.getMonth()],
        business: 0,
        payouts: 0,
      })
    }
    payments
      .filter((p) => p.status === 'Success')
      .forEach((p) => {
        if (!p.createdAt) return
        const dt = new Date(p.createdAt)
        const b = buckets.find((x) => x.year === dt.getFullYear() && x.monthIdx === dt.getMonth())
        if (b) b.business += Number(p.amount || 0)
      })
    commissions
      .filter((c) => c.status !== 'Rejected')
      .forEach((c) => {
        if (!c.createdAt) return
        const dt = new Date(c.createdAt)
        const b = buckets.find((x) => x.year === dt.getFullYear() && x.monthIdx === dt.getMonth())
        if (b) b.payouts += Number(c.amount || 0)
      })
    return buckets
  }, [payments, commissions, nowMs])

  const incomeDistribution = useMemo(() => {
    const valid = commissions.filter((c) => c.status !== 'Rejected')
    const total = valid.reduce((s, c) => s + Number(c.amount || 0), 0)
    const groups = [
      { label: 'Direct Referral', types: ['Direct Referral'], color: '#38bdf8' },
      { label: 'Matching Income', types: ['Matching Income'], color: '#fbbf24' },
      { label: 'Level Income', types: ['Level Income'], color: '#34d399' },
      { label: 'Bonuses & Rank', types: ['Weekly Bonus', 'Leadership Bonus', 'Travel Fund', 'Rank & Bonus'], color: '#a78bfa' },
    ]
    return groups.map((g) => {
      const amt = valid.filter((c) => g.types.includes(c.type)).reduce((s, c) => s + Number(c.amount || 0), 0)
      return {
        label: g.label,
        color: g.color,
        percentage: total > 0 ? Math.round((amt / total) * 100) : 0,
      }
    })
  }, [commissions])

  const packageBreakdown = useMemo(() => {
    const total = Math.max(1, members.length)
    const published = courses.filter((c) => c.status === 'Published')
    const cBasic = published.filter((c) => c.package === 'Basic').length
    const cStd = published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length
    const cPrem = published.length

    const list = [
      { key: 'Standard', name: `Standard (₹4,999 • 2 PV • ${cStd} Courses)`, bar: 'from-[#f8d568] to-[#d97706]' },
      { key: 'Basic', name: `Basic (₹2,499 • 1 PV • ${cBasic} Courses)`, bar: 'from-[#38bdf8] to-[#2563eb]' },
      { key: 'Premium', name: `Premium (₹9,999 • 4 PV • ${cPrem} Courses)`, bar: 'from-[#34d399] to-[#059669]' },
    ]
    return list.map((item) => {
      const count = members.filter((m) => m.package === item.key).length
      return {
        ...item,
        members: count,
        pct: members.length > 0 ? Math.round((count / total) * 100) : 0,
      }
    })
  }, [members, courses])

  const pvSummary = useMemo(() => {
    const leftPv = members.reduce((s, m) => s + Number(m.leftPv || 0), 0)
    const rightPv = members.reduce((s, m) => s + Number(m.rightPv || 0), 0)
    const leftMembers = members.filter((m) => String(m.placement || '').includes('Left')).length
    const rightMembers = members.length - leftMembers
    const statusLabel = leftPv === rightPv ? 'Balanced' : leftPv > rightPv ? 'Left Lead' : 'Right Lead'
    return { leftPv, rightPv, leftMembers, rightMembers, statusLabel }
  }, [members])

  const handleQuickAction = (id) => {
    if (id === 'add-member') navigate('/members')
    else if (id === 'add-course') navigate('/courses')
    else if (id === 'view-reports') navigate('/reports')
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!token || !editingMember) return
    setSavingEdit(true)
    try {
      const res = await adminUpdateMemberApi(token, editingMember._id, {
        status: editStatus,
        package: editPkg,
      })
      setMembers((prev) => prev.map((m) => (m._id === editingMember._id ? res.member : m)))
      setFeedback({ type: 'success', text: res.message || 'Member updated.' })
      setEditingMember(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Update failed.' })
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !memberToDelete) return
    setDeleting(true)
    try {
      const res = await adminDeleteMemberApi(token, memberToDelete._id)
      setMembers((prev) => prev.filter((m) => m._id !== memberToDelete._id))
      setFeedback({ type: 'success', text: res.message || 'Member deleted.' })
      setMemberToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-400/20 bg-gradient-to-r from-[#071a4a]/80 via-[#06153d]/70 to-[#0a235e]/80 px-5 py-3.5">
        <h1 className="relative text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
          Welcome Back, Super Admin <span aria-hidden="true">👋</span>
        </h1>
        <p className="relative mt-0.5 text-[12.5px] font-normal text-sky-200/80">
          Live MongoDB business overview across members, PDF courses, commissions, and payouts
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[12.5px] ${
            feedback.type === 'error'
              ? 'border-rose-400/45 bg-rose-500/15 text-rose-200'
              : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer text-xs">
            ✕
          </button>
        </div>
      )}

      {/* 4 KPI Stat Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-2 h-7 w-28" />
              </div>
            ))
          : kpiStats.map((stat) => {
              const isGold = stat.theme === 'gold'
              return (
                <div
                  key={stat.id}
                  className={`flex items-center gap-4 rounded-2xl border p-4 backdrop-blur-md transition hover:-translate-y-0.5 ${
                    isGold
                      ? 'border-amber-400/55 bg-gradient-to-br from-[#784d0e]/55 via-[#3d2809]/75 to-[#171109]/90 shadow-[0_0_24px_rgba(251,191,36,0.16)]'
                      : 'border-sky-400/50 bg-gradient-to-br from-[#0e3a99]/60 via-[#082261]/75 to-[#041238]/90 shadow-[0_0_24px_rgba(56,189,248,0.18)]'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                      isGold ? 'border-amber-300/45 bg-amber-400/15' : 'border-sky-300/45 bg-sky-400/15'
                    }`}
                  >
                    <KpiIcon type={stat.icon} theme={stat.theme} />
                  </div>
                  <div className="min-w-0">
                    <p className={`truncate text-[12px] font-normal ${isGold ? 'text-amber-100/85' : 'text-sky-100/85'}`}>
                      {stat.label}
                    </p>
                    <p className="mt-0.5 text-[21px] font-semibold leading-tight tracking-tight tabular-nums text-white">
                      {stat.value}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-400">{stat.change}</p>
                  </div>
                </div>
              )
            })}
      </section>

      {/* Charts Row 1 */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-white">Business Performance (Last 6 Months)</h2>
            <div className="flex items-center gap-4 text-[12px] font-normal text-slate-200">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" />
                Business
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#fbbf24]" />
                Payouts
              </span>
            </div>
          </div>
          <div className="mt-2">
            <BusinessPerformanceChart data={monthlyChartData} />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-4">
          <h2 className="text-[15px] font-semibold text-white">Income Distribution</h2>
          <div className="my-auto flex flex-col items-center justify-between gap-4 py-2 sm:flex-row lg:flex-col xl:flex-row">
            <IncomeDonutChart distribution={incomeDistribution} />
            <div className="w-full flex-1 space-y-2.5">
              {incomeDistribution.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="flex items-center gap-2 text-slate-200">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-white">{item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Package Breakdown & Network Growth + Quick Actions */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-white">Course Plan &amp; Tier Breakdown</h2>
          <div className="my-auto space-y-4 py-2">
            {packageBreakdown.map((pkg) => (
              <div key={pkg.key}>
                <div className="mb-1.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-slate-100">{pkg.name}</span>
                  <span className="tabular-nums text-sky-200">
                    {pkg.members} ({pkg.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#041030]">
                  <div className={`h-full rounded-full bg-gradient-to-r ${pkg.bar}`} style={{ width: `${pkg.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-4">
          <h2 className="text-[14.5px] font-semibold text-white">Network Growth</h2>
          <div className="mt-4 grid grid-cols-3 items-center gap-2">
            <div>
              <p className="text-[11px] text-sky-200/80">Left Team</p>
              <p className="text-[15.5px] font-semibold tabular-nums text-white">{pvSummary.leftPv} PV</p>
              <p className="text-[11px] font-medium text-emerald-400">{pvSummary.leftMembers} members</p>
            </div>
            <div className="flex flex-col items-center justify-center text-center">
              <span className="rounded-full border border-sky-400/40 bg-sky-400/10 px-2.5 py-0.5 text-[10.5px] font-medium text-sky-200">
                {pvSummary.statusLabel}
              </span>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-amber-200/80">Right Team</p>
              <p className="text-[15.5px] font-semibold tabular-nums text-white">{pvSummary.rightPv} PV</p>
              <p className="text-[11px] font-medium text-emerald-400">{pvSummary.rightMembers} members</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-3">
          <h2 className="text-[14.5px] font-semibold text-white">Quick Actions</h2>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => handleQuickAction(action.id)}
                className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-sky-400/30 bg-[#09215c]/70 px-1.5 py-2.5 transition hover:border-sky-300/70"
              >
                <QuickActionIcon id={action.id} />
                <span className="text-[10.5px] font-medium text-slate-100">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Members Table with View / Edit / Delete */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-sky-400/20 px-5 py-3.5">
          <h2 className="text-[15.5px] font-semibold text-white">Recent Registered Members</h2>
          <button
            type="button"
            onClick={() => navigate('/members')}
            className="cursor-pointer text-[12px] font-medium text-sky-300 hover:text-[#fbbf24]"
          >
            View All Members →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Member</th>
                <th className="px-2.5 py-3">Course Plan</th>
                <th className="px-2.5 py-3">Sponsor</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-4">
                    <Skeleton className="h-8 w-full" />
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-300">
                    No members registered yet.
                  </td>
                </tr>
              ) : (
                members.slice(0, 5).map((m) => (
                  <tr key={m._id} className="transition hover:bg-sky-400/10">
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <p className="font-medium text-white">{m.name}</p>
                      <p className="text-[10.5px] text-sky-300/80">{m.memberCode}</p>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-amber-300">{m.package}</td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">{m.sponsor || 'Direct'}</td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className="inline-block rounded-full border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[10.5px] text-sky-200">
                        {m.status}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedMember(m)}
                          className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] text-sky-200"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMember(m)
                            setEditStatus(m.status || 'Active')
                            setEditPkg(m.package || 'Standard')
                          }}
                          className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] text-[#fbbf24]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setMemberToDelete(m)}
                          className="cursor-pointer rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] text-rose-200"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <MemberFullViewModal member={selectedMember} onClose={() => setSelectedMember(null)} />

      {editingMember && (
        <div
          onClick={() => setEditingMember(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white"
          >
            <h3 className="text-[17px] font-semibold">Edit {editingMember.name}</h3>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <select
                value={editPkg}
                onChange={(e) => setEditPkg(e.target.value)}
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[13px] text-white"
              >
                <option value="Basic">Basic</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
              </select>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[13px] text-white"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Inactive">Inactive</option>
                <option value="Blocked">Blocked</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 px-4 py-2 text-[12px] text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] px-4 py-2 text-[12px] font-semibold text-[#061233]"
                >
                  {savingEdit ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {memberToDelete && (
        <div
          onClick={() => setMemberToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white"
          >
            <h3 className="text-[17px] font-semibold">Delete Member?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Permanently delete <strong>{memberToDelete.name}</strong> ({memberToDelete.memberCode})?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 py-2 text-[12.5px] text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
