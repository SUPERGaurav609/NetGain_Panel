import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import {
  adminCreateCommissionApi,
  adminDeleteCommissionApi,
  adminListCommissionsApi,
  adminSyncReferralCommissionsApi,
  adminUpdateCommissionApi,
} from '../services/commissionService'
import { adminListCoursesApi } from '../services/courseService'
import { adminListMembersApi } from '../services/memberService'

const COMMISSION_TYPES = [
  { value: 'Direct Referral', color: '#38bdf8', rate: '20% per sale' },
  { value: 'Matching Income', color: '#fbbf24', rate: '10% (2:1 then 1:1)' },
  { value: 'Level Income', color: '#34d399', rate: 'Up to 10% (7/10/15 Lvls)' },
  { value: 'Weekly Bonus', color: '#a78bfa', rate: '2% CTO pool (3 directs/wk)' },
  { value: 'Leadership Bonus', color: '#f472b6', rate: '5% CTO pool (Rank 2+)' },
  { value: 'Rank & Bonus', color: '#fb923c', rate: '₹2.5K – ₹10L rewards' },
]

const STATUS_OPTIONS = ['Approved', 'Paid', 'Pending', 'Rejected']
const PACKAGE_PRICES = { Basic: 2499, Standard: 4999, Premium: 9999 }

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function suggestPdfAmount(type, pkg) {
  const price = PACKAGE_PRICES[pkg] || 4999
  if (type === 'Direct Referral') return Math.round(price * 0.2)
  if (type === 'Matching Income') return Math.round(price * 0.1)
  if (type === 'Level Income') return Math.round(price * 0.05)
  if (type === 'Rank & Bonus') return 2500
  return 500
}

function IncomeDonut({ segments }) {
  const size = 152
  const strokeWidth = 22
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const hasData = segments.some((s) => s.percentage > 0)

  const computed = segments.reduce((acc, seg) => {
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
    <div className="relative flex h-[152px] w-[152px] shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 drop-shadow-[0_0_14px_rgba(56,189,248,0.22)]"
        role="img"
        aria-label="Income Breakdown Donut Chart"
      >
        {!hasData ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#1e3a8a"
            strokeWidth={strokeWidth}
          />
        ) : (
          computed
            .filter((s) => s.percentage > 0)
            .map((seg) => (
              <circle
                key={seg.value}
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
        <span className="text-[18px] font-semibold tabular-nums text-white">
          {hasData ? '100%' : '0%'}
        </span>
      </div>
    </div>
  )
}

export default function IncomePage() {
  const { session } = useAppData()
  const token = session?.token

  const [commissions, setCommissions] = useState([])
  const [members, setMembers] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [timeRange, setTimeRange] = useState('All Time')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [typeFilter, setTypeFilter] = useState('All Types')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const [selectedItem, setSelectedItem] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [formState, setFormState] = useState({
    memberId: '',
    type: 'Direct Referral',
    package: 'Standard',
    sourceMemberCode: '',
    amount: 1000,
    status: 'Approved',
    note: '',
  })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [itemToDelete, setItemToDelete] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminListCommissionsApi(token),
      adminListMembersApi(token).catch(() => ({ members: [] })),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([commRes, memberRes, courseRes]) => {
        if (!active) return
        setCommissions(commRes.commissions || [])
        setMembers(memberRes.members || [])
        setCourses(courseRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load commissions.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const timeFiltered = useMemo(() => {
    if (timeRange === 'All Time') return commissions
    const days = timeRange === 'Last 30 Days' ? 30 : timeRange === 'Last 6 Months' ? 180 : 365
    const cutoff = nowMs - days * 24 * 60 * 60 * 1000
    return commissions.filter((c) => new Date(c.createdAt || 0).getTime() >= cutoff)
  }, [commissions, timeRange, nowMs])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return timeFiltered.filter((c) => {
      const matchesType = typeFilter === 'All Types' || c.type === typeFilter
      const matchesSearch =
        !q ||
        (c.memberName || '').toLowerCase().includes(q) ||
        (c.memberCode || '').toLowerCase().includes(q) ||
        (c.type || '').toLowerCase().includes(q) ||
        (c.sourceMemberCode || '').toLowerCase().includes(q)
      return matchesType && matchesSearch
    })
  }, [timeFiltered, typeFilter, search])

  const kpis = useMemo(() => {
    const activeEntries = timeFiltered.filter((c) => c.status !== 'Rejected')
    const total = activeEntries.reduce((s, c) => s + Number(c.amount || 0), 0)
    const direct = activeEntries
      .filter((c) => c.type === 'Direct Referral')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    const matching = activeEntries
      .filter((c) => c.type === 'Matching Income')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    const levelAndBonus = total - direct - matching

    return [
      { id: 'total', label: 'Total Income', value: formatRupee(total), sub: `${activeEntries.length} Entries` },
      { id: 'direct', label: 'Direct Referral (20%)', value: formatRupee(direct) },
      { id: 'matching', label: 'Matching Income (10%)', value: formatRupee(matching) },
      { id: 'level', label: 'Level & CTO Bonuses', value: formatRupee(levelAndBonus) },
    ]
  }, [timeFiltered])

  const breakdownSegments = useMemo(() => {
    const valid = timeFiltered.filter((c) => c.status !== 'Rejected')
    const total = valid.reduce((s, c) => s + Number(c.amount || 0), 0)
    return COMMISSION_TYPES.map((t) => {
      const amt = valid
        .filter((c) => c.type === t.value)
        .reduce((s, c) => s + Number(c.amount || 0), 0)
      const pct = total > 0 ? Math.round((amt / total) * 100) : 0
      return { ...t, amount: amt, percentage: pct }
    })
  }, [timeFiltered])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const openAddModal = () => {
    const firstMember = members[0]
    const defaultPkg = firstMember?.package || 'Standard'
    setEditingItem(null)
    setFormError('')
    setFormState({
      memberId: firstMember?._id || '',
      type: 'Direct Referral',
      package: defaultPkg,
      sourceMemberCode: '',
      amount: suggestPdfAmount('Direct Referral', defaultPkg),
      status: 'Approved',
      note: '',
    })
    setIsFormOpen(true)
  }

  const openEditModal = (item) => {
    setEditingItem(item)
    setFormError('')
    setFormState({
      memberId: item.memberId || '',
      type: item.type || 'Direct Referral',
      package: item.package || 'Standard',
      sourceMemberCode: item.sourceMemberCode || '',
      amount: Number(item.amount || 0),
      status: item.status || 'Approved',
      note: item.note || '',
    })
    setIsFormOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token) return
    setFormError('')

    const numericAmount = Number(formState.amount)
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setFormError('Amount must be greater than 0.')
      return
    }

    setSaving(true)
    try {
      if (editingItem) {
        const res = await adminUpdateCommissionApi(token, editingItem._id, {
          type: formState.type,
          package: formState.package,
          sourceMemberCode: formState.sourceMemberCode,
          amount: numericAmount,
          status: formState.status,
          note: formState.note,
        })
        setCommissions((prev) =>
          prev.map((c) => (c._id === editingItem._id ? res.commission : c)),
        )
        if (selectedItem?._id === editingItem._id) setSelectedItem(res.commission)
        setFeedback({ type: 'success', text: res.message || 'Commission updated.' })
      } else {
        if (!formState.memberId) {
          setFormError('Please select a member.')
          setSaving(false)
          return
        }
        const res = await adminCreateCommissionApi(token, {
          ...formState,
          amount: numericAmount,
        })
        setCommissions((prev) => [res.commission, ...prev])
        setFeedback({ type: 'success', text: res.message || 'Commission credited.' })
      }
      setIsFormOpen(false)
    } catch (err) {
      setFormError(err?.message || 'Failed to save commission.')
    } finally {
      setSaving(false)
    }
  }

  const handleSyncReferrals = async () => {
    if (!token) return
    setBusyId('sync')
    setFeedback(null)
    try {
      const res = await adminSyncReferralCommissionsApi(token)
      setCommissions(res.commissions || [])
      setFeedback({ type: 'success', text: res.message || 'Referral commissions synced.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Sync failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !itemToDelete) return
    setBusyId(itemToDelete._id)
    try {
      const res = await adminDeleteCommissionApi(token, itemToDelete._id)
      setCommissions((prev) => prev.filter((c) => c._id !== itemToDelete._id))
      if (selectedItem?._id === itemToDelete._id) setSelectedItem(null)
      setFeedback({ type: 'success', text: res.message || 'Commission deleted.' })
      setItemToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleExportCsv = () => {
    const rows = filtered.map((c) => [
      c.memberCode,
      `"${(c.memberName || '').replace(/"/g, '""')}"`,
      c.type,
      c.package,
      c.sourceMemberCode || '-',
      c.amount,
      c.status,
      c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '',
    ])
    const csv = [
      ['Member ID', 'Member Name', 'Income Type', 'Package', 'Source ID', 'Amount (INR)', 'Status', 'Date'],
      ...rows,
    ]
      .map((r) => r.join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'netgain-income-commissions.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Income &amp; Commissions
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Live MongoDB payouts linked to NetGain PDF Compensation Plan &amp; Package Tiers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyId === 'sync'}
            onClick={handleSyncReferrals}
            className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] font-medium text-sky-200 transition hover:bg-[#0d2a73]/80 disabled:opacity-50"
          >
            {busyId === 'sync' ? 'Syncing...' : 'Sync Referral Income'}
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
          >
            + Add Commission
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="cursor-pointer rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2 text-[12.5px] font-medium text-[#fbbf24] transition hover:bg-amber-400/25 disabled:opacity-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[12.5px] ${
            feedback.type === 'error'
              ? 'border-rose-400/45 bg-rose-500/15 text-rose-200'
              : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer text-xs opacity-75 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* 4 KPI Stat Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="mt-2.5 h-7 w-24" />
              </div>
            ))
          : kpis.map((stat, idx) => (
              <div
                key={stat.id}
                className={`rounded-2xl border p-4 backdrop-blur-md transition hover:-translate-y-0.5 ${
                  idx === 0
                    ? 'border-sky-400/55 bg-gradient-to-br from-[#0e3a99]/65 via-[#082261]/80 to-[#041238]/92 shadow-[0_0_24px_rgba(56,189,248,0.18)]'
                    : 'border-sky-400/40 bg-gradient-to-br from-[#0a2b75]/55 via-[#06194a]/75 to-[#041030]/90 shadow-[0_0_20px_rgba(37,99,235,0.14)]'
                }`}
              >
                <p className="text-[12px] font-normal text-sky-100/85">{stat.label}</p>
                <p className="mt-1 text-[23px] font-semibold leading-tight tabular-nums text-white">
                  {stat.value}
                </p>
                {stat.sub && (
                  <p className="mt-1 text-[11px] font-medium text-emerald-400">{stat.sub}</p>
                )}
              </div>
            ))}
      </section>

      {/* Income Breakdown + PDF Plan Eligibility */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-white">Income Breakdown</h2>
            <select
              value={timeRange}
              onChange={(e) => {
                setTimeRange(e.target.value)
                setNowMs(Date.now())
              }}
              aria-label="Select time range"
              className="cursor-pointer rounded-lg border border-sky-400/35 bg-[#081c4f]/90 px-2.5 py-1 text-[11.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              <option>All Time</option>
              <option>This Year</option>
              <option>Last 6 Months</option>
              <option>Last 30 Days</option>
            </select>
          </div>

          <div className="my-auto flex flex-col items-center justify-between gap-5 py-4 sm:flex-row lg:flex-col xl:flex-row">
            <IncomeDonut segments={breakdownSegments} />

            <div className="w-full flex-1 space-y-2.5">
              {breakdownSegments.map((item) => (
                <div
                  key={item.value}
                  className="flex items-center justify-between gap-2 text-[12.5px]"
                >
                  <span className="flex items-center gap-2 font-normal text-slate-200">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.value}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-white">
                    {item.percentage}% ({formatRupee(item.amount)})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* PDF Compensation Plan & Course Tiers */}
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-7">
          <h2 className="text-[16px] font-semibold text-white">
            PDF Compensation Plan &amp; Course Eligibility
          </h2>
          <p className="mt-0.5 text-[12px] text-sky-200/75">
            Official earning structure from NetGain Affiliate Program PDF
          </p>

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {COMMISSION_TYPES.map((ct) => (
              <div
                key={ct.value}
                className="flex items-center justify-between rounded-xl border border-sky-400/20 bg-[#081c4f]/65 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-[12.5px] font-medium text-white">{ct.value}</p>
                  <p className="text-[11px] text-sky-200/75">{ct.rate}</p>
                </div>
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: ct.color }}
                />
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2.5 text-center text-[11.5px]">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-2">
              <p className="font-semibold text-emerald-300">Basic (₹2,499)</p>
              <p className="text-slate-300">7 Levels • {courseCountsByTier.Basic} Courses</p>
            </div>
            <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-2">
              <p className="font-semibold text-sky-200">Standard (₹4,999)</p>
              <p className="text-slate-300">10 Levels • {courseCountsByTier.Standard} Courses</p>
            </div>
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-2">
              <p className="font-semibold text-[#fbbf24]">Premium (₹9,999)</p>
              <p className="text-slate-300">15 Levels • {courseCountsByTier.Premium} Courses</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 backdrop-blur-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by member name, ID (NGA...), source ID, or type..."
          className="min-w-[220px] flex-1 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
        />
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
        >
          <option value="All Types">All Income Types</option>
          {COMMISSION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.value}
            </option>
          ))}
        </select>
      </div>

      {/* Commission Ledger Table */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Member</th>
                <th className="px-2.5 py-3">Income Type</th>
                <th className="px-2.5 py-3">Package</th>
                <th className="px-2.5 py-3">Date</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-2.5 py-3 text-right">Amount</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-300">
                    No commission entries yet. Click <strong>Sync Referral Income</strong> or{' '}
                    <strong>+ Add Commission</strong>.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item._id} className="transition hover:bg-sky-400/10">
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <p className="font-medium text-white">{item.memberName}</p>
                      <p className="text-[10.5px] tabular-nums text-sky-300/80">
                        {item.memberCode}
                        {item.sourceMemberCode ? ` ← ${item.sourceMemberCode}` : ''}
                      </p>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">
                      {item.type}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-amber-300">
                      {item.package}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-300">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '-'}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                          item.status === 'Approved' || item.status === 'Paid'
                            ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                            : item.status === 'Pending'
                              ? 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                              : 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-right font-semibold tabular-nums text-emerald-400">
                      +{formatRupee(item.amount)}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemToDelete(item)}
                          className="cursor-pointer rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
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

      {/* View Commission Modal */}
      {selectedItem && (
        <div
          onClick={() => setSelectedItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <div className="flex items-start justify-between border-b border-sky-400/20 pb-3">
              <div>
                <h3 className="text-[18px] font-semibold text-white">{selectedItem.type}</h3>
                <p className="text-[12px] text-sky-200/80">
                  {selectedItem.memberName} ({selectedItem.memberCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-[#081c4f]/80 text-slate-300 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Amount</p>
                <p className="mt-0.5 text-[17px] font-semibold text-emerald-400">
                  +{formatRupee(selectedItem.amount)}
                </p>
              </div>
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Status</p>
                <p className="mt-0.5 text-[15px] font-semibold text-[#fbbf24]">
                  {selectedItem.status}
                </p>
              </div>
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Package Tier</p>
                <p className="mt-0.5 text-white">{selectedItem.package}</p>
              </div>
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Source Member</p>
                <p className="mt-0.5 text-white">{selectedItem.sourceMemberCode || 'Manual'}</p>
              </div>
              {selectedItem.note && (
                <div className="col-span-2 rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                  <p className="text-[11px] text-slate-400">Note</p>
                  <p className="mt-0.5 text-slate-200">{selectedItem.note}</p>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-5 py-2 text-[12.5px] font-semibold text-[#061233]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Commission Modal */}
      {isFormOpen && (
        <div
          onClick={() => setIsFormOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[470px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              {editingItem ? `Edit Commission — ${editingItem.memberName}` : 'Add Commission Entry'}
            </h2>
            <p className="mt-0.5 text-[12px] text-sky-200/80">
              Approved/Paid entries automatically sync with member wallet &amp; earnings.
            </p>

            {formError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              {!editingItem && (
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Member *</label>
                  <select
                    required
                    value={formState.memberId}
                    onChange={(e) => {
                      const m = members.find((x) => x._id === e.target.value)
                      const nextPkg = m?.package || formState.package
                      setFormState((p) => ({
                        ...p,
                        memberId: e.target.value,
                        package: nextPkg,
                        amount: suggestPdfAmount(p.type, nextPkg),
                      }))
                    }}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="">Select Member</option>
                    {members.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.memberCode}) — {m.package}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Income Type</label>
                  <select
                    value={formState.type}
                    onChange={(e) => {
                      const nextType = e.target.value
                      setFormState((p) => ({
                        ...p,
                        type: nextType,
                        amount: editingItem ? p.amount : suggestPdfAmount(nextType, p.package),
                      }))
                    }}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {COMMISSION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.value}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Package Tier</label>
                  <select
                    value={formState.package}
                    onChange={(e) => setFormState((p) => ({ ...p, package: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Basic">Basic (₹2,499)</option>
                    <option value="Standard">Standard (₹4,999)</option>
                    <option value="Premium">Premium (₹9,999)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formState.amount}
                    onChange={(e) => setFormState((p) => ({ ...p, amount: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={formState.sourceMemberCode}
                onChange={(e) => setFormState((p) => ({ ...p, sourceMemberCode: e.target.value.toUpperCase() }))}
                placeholder="Source Member ID (optional, e.g. NGA0002)"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] uppercase text-white placeholder:normal-case placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />

              <input
                type="text"
                value={formState.note}
                onChange={(e) => setFormState((p) => ({ ...p, note: e.target.value }))}
                placeholder="Note / Description (optional)"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200 hover:bg-[#0d2a73]/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] transition hover:brightness-105 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Credit Commission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div
          onClick={() => setItemToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Commission?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Delete <strong className="text-white">{formatRupee(itemToDelete.amount)}</strong> ({itemToDelete.type}) for{' '}
              <strong className="text-white">{itemToDelete.memberName}</strong>?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === itemToDelete._id}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === itemToDelete._id ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
