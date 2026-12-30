import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import {
  adminDeleteCommissionApi,
  adminListCommissionsApi,
  adminUpdateCommissionApi,
} from '../services/commissionService'
import { adminListCoursesApi } from '../services/courseService'
import { adminListMembersApi } from '../services/memberService'
import {
  adminDeletePaymentApi,
  adminListPaymentsApi,
  adminUpdatePaymentApi,
} from '../services/paymentService'
import {
  adminDeleteWithdrawalApi,
  adminListWithdrawalsApi,
  adminUpdateWithdrawalApi,
} from '../services/withdrawalService'

const REPORT_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'sales', label: 'Sales Report' },
  { id: 'team', label: 'Team Report' },
  { id: 'income', label: 'Income Report' },
  { id: 'payouts', label: 'Payouts Report' },
]

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function buildMonthlyBars(items, getValue, nowMs) {
  const buckets = []
  const baseDate = new Date(nowMs)
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1)
    buckets.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      label: MONTH_NAMES[d.getMonth()],
      value: 0,
    })
  }
  items.forEach((item) => {
    if (!item.createdAt) return
    const dt = new Date(item.createdAt)
    const bucket = buckets.find(
      (b) => b.year === dt.getFullYear() && b.month === dt.getMonth(),
    )
    if (bucket) bucket.value += Number(getValue(item) || 0)
  })
  const maxVal = Math.max(...buckets.map((b) => b.value), 0)
  return buckets.map((b) => ({
    label: b.label,
    value: b.value,
    gold: maxVal > 0 && b.value === maxVal,
  }))
}

function KpiBadge({ color }) {
  const styles =
    color === 'emerald'
      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-400'
      : color === 'sky'
        ? 'border-sky-300/45 bg-sky-400/15 text-sky-300'
        : 'border-blue-400/45 bg-blue-500/15 text-blue-400'

  return (
    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${styles}`}>
      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-3.87 0-7 2.02-7 4.5V20h14v-1.5c0-2.48-3.13-4.5-7-4.5Z" />
      </svg>
    </div>
  )
}

export default function ReportsPage() {
  const { session } = useAppData()
  const token = session?.token

  const [members, setMembers] = useState([])
  const [payments, setPayments] = useState([])
  const [commissions, setCommissions] = useState([])
  const [withdrawals, setWithdrawals] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [activeTab, setActiveTab] = useState('overview')
  const [timeRange, setTimeRange] = useState('All Time')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const [search, setSearch] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [viewingRow, setViewingRow] = useState(null)
  const [editingRow, setEditingRow] = useState(null)
  const [editStatus, setEditStatus] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [rowToDelete, setRowToDelete] = useState(null)
  const [busyDelete, setBusyDelete] = useState(false)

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
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load reports.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const cutoffMs = useMemo(() => {
    if (timeRange === 'All Time') return 0
    const days = timeRange === 'This Month' ? 30 : timeRange === 'Last 3 Months' ? 90 : 365
    return nowMs - days * 24 * 60 * 60 * 1000
  }, [timeRange, nowMs])

  const rangedMembers = useMemo(
    () => (cutoffMs === 0 ? members : members.filter((i) => new Date(i.createdAt || 0).getTime() >= cutoffMs)),
    [members, cutoffMs],
  )
  const rangedPayments = useMemo(
    () => (cutoffMs === 0 ? payments : payments.filter((i) => new Date(i.createdAt || 0).getTime() >= cutoffMs)),
    [payments, cutoffMs],
  )
  const rangedCommissions = useMemo(
    () => (cutoffMs === 0 ? commissions : commissions.filter((i) => new Date(i.createdAt || 0).getTime() >= cutoffMs)),
    [commissions, cutoffMs],
  )
  const rangedWithdrawals = useMemo(
    () => (cutoffMs === 0 ? withdrawals : withdrawals.filter((i) => new Date(i.createdAt || 0).getTime() >= cutoffMs)),
    [withdrawals, cutoffMs],
  )

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const tabReport = useMemo(() => {
    const successPays = rangedPayments.filter((p) => p.status === 'Success')
    const totalSales = successPays.reduce((s, p) => s + Number(p.amount || 0), 0)
    const paidWithdrawals = rangedWithdrawals.filter((w) => w.status === 'Paid' || w.status === 'Approved')
    const totalPayouts = paidWithdrawals.reduce((s, w) => s + Number(w.netAmount || 0), 0)

    if (activeTab === 'sales') {
      const avgOrder = successPays.length > 0 ? Math.round(totalSales / successPays.length) : 0
      return {
        kpis: [
          { label: 'Package Revenue', value: formatRupee(totalSales), sub: `${successPays.length} successful`, color: 'blue' },
          { label: 'Published PDF Courses', value: String(courseCountsByTier.Premium), sub: `Basic ${courseCountsByTier.Basic} • Std ${courseCountsByTier.Standard}`, color: 'emerald' },
          { label: 'Avg Order Value', value: formatRupee(avgOrder), sub: 'Per enrollment', color: 'sky' },
        ],
        bars: buildMonthlyBars(successPays, (p) => p.amount, nowMs),
        rows: rangedPayments.map((p) => ({
          kind: 'payment',
          raw: p,
          id: p._id,
          ref: p.txnId,
          title: `${p.memberName} (${p.memberCode})`,
          sub: `${p.package} • ${p.method}`,
          amount: formatRupee(p.amount),
          status: p.status,
          date: p.createdAt,
        })),
      }
    }

    if (activeTab === 'team') {
      const leftPv = rangedMembers.reduce((s, m) => s + Number(m.leftPv || 0), 0)
      const rightPv = rangedMembers.reduce((s, m) => s + Number(m.rightPv || 0), 0)
      const activeCount = rangedMembers.filter((m) => m.status === 'Active').length
      return {
        kpis: [
          { label: 'Left Team PV', value: `${leftPv.toLocaleString('en-IN')} PV`, sub: 'Binary Left Leg', color: 'blue' },
          { label: 'Right Team PV', value: `${rightPv.toLocaleString('en-IN')} PV`, sub: 'Binary Right Leg', color: 'emerald' },
          { label: 'Active Members', value: String(activeCount), sub: `${rangedMembers.length} total`, color: 'sky' },
        ],
        bars: buildMonthlyBars(rangedMembers, () => 1, nowMs),
        rows: rangedMembers.map((m) => ({
          kind: 'member',
          raw: m,
          id: m._id,
          ref: m.memberCode,
          title: m.name,
          sub: `${m.package} • L:${m.leftPv} R:${m.rightPv} PV`,
          amount: `${m.directs || 0} Directs`,
          status: m.status,
          date: m.createdAt,
        })),
      }
    }

    if (activeTab === 'income') {
      const valid = rangedCommissions.filter((c) => c.status !== 'Rejected')
      const direct = valid.filter((c) => c.type === 'Direct Referral').reduce((s, c) => s + Number(c.amount || 0), 0)
      const matching = valid.filter((c) => c.type === 'Matching Income').reduce((s, c) => s + Number(c.amount || 0), 0)
      const levelBonus = valid.reduce((s, c) => s + Number(c.amount || 0), 0) - direct - matching
      return {
        kpis: [
          { label: 'Direct Referral (20%)', value: formatRupee(direct), sub: 'PDF 20% rate', color: 'blue' },
          { label: 'Matching Income (10%)', value: formatRupee(matching), sub: '2:1 then 1:1', color: 'emerald' },
          { label: 'Level & CTO Bonuses', value: formatRupee(levelBonus), sub: `${valid.length} total entries`, color: 'sky' },
        ],
        bars: buildMonthlyBars(valid, (c) => c.amount, nowMs),
        rows: rangedCommissions.map((c) => ({
          kind: 'commission',
          raw: c,
          id: c._id,
          ref: c.memberCode,
          title: `${c.memberName} (${c.type})`,
          sub: `${c.package} • ${c.note || '-'}`,
          amount: formatRupee(c.amount),
          status: c.status,
          date: c.createdAt,
        })),
      }
    }

    if (activeTab === 'payouts') {
      const pending = rangedWithdrawals.filter((w) => w.status === 'Pending')
      const pendingAmt = pending.reduce((s, w) => s + Number(w.grossAmount || 0), 0)
      const tdsTotal = rangedWithdrawals.reduce((s, w) => s + Number(w.tdsAmount || 0), 0)
      return {
        kpis: [
          { label: 'Disbursed Payouts', value: formatRupee(totalPayouts), sub: `${paidWithdrawals.length} payouts`, color: 'blue' },
          { label: 'Pending Requests', value: formatRupee(pendingAmt), sub: `${pending.length} requests`, color: 'emerald' },
          { label: 'TDS Deducted (2%)', value: formatRupee(tdsTotal), sub: 'PDF 2% TDS slab', color: 'sky' },
        ],
        bars: buildMonthlyBars(rangedWithdrawals, (w) => w.grossAmount, nowMs),
        rows: rangedWithdrawals.map((w) => ({
          kind: 'withdrawal',
          raw: w,
          id: w._id,
          ref: w.memberCode,
          title: w.memberName,
          sub: `${w.accountInfo} • TDS: ${formatRupee(w.tdsAmount)}`,
          amount: formatRupee(w.netAmount),
          status: w.status,
          date: w.createdAt,
        })),
      }
    }

    return {
      kpis: [
        { label: 'Total Sales', value: formatRupee(totalSales), sub: `${successPays.length} orders`, color: 'blue' },
        { label: 'Total Payouts', value: formatRupee(totalPayouts), sub: `${paidWithdrawals.length} settled`, color: 'emerald' },
        { label: 'Network Members', value: String(rangedMembers.length), sub: `${courseCountsByTier.Premium} PDF courses`, color: 'sky' },
      ],
      bars: buildMonthlyBars(successPays, (p) => p.amount, nowMs),
      rows: rangedPayments.map((p) => ({
        kind: 'payment',
        raw: p,
        id: p._id,
        ref: p.txnId,
        title: `${p.memberName} (${p.memberCode})`,
        sub: `${p.package} • ${p.method}`,
        amount: formatRupee(p.amount),
        status: p.status,
        date: p.createdAt,
      })),
    }
  }, [activeTab, rangedMembers, rangedPayments, rangedCommissions, rangedWithdrawals, courseCountsByTier, nowMs])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return tabReport.rows
    return tabReport.rows.filter(
      (r) =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.ref || '').toLowerCase().includes(q) ||
        (r.sub || '').toLowerCase().includes(q),
    )
  }, [tabReport.rows, search])

  const maxBar = Math.max(10, ...tabReport.bars.map((b) => b.value))
  const yTicks = [maxBar, Math.round((maxBar * 2) / 3), Math.round(maxBar / 3), 0]

  const openEditRow = (row) => {
    if (row.kind === 'member') {
      setFeedback({ type: 'error', text: 'Edit member details from Members or Genealogy page.' })
      return
    }
    setEditingRow(row)
    setEditStatus(row.status)
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!token || !editingRow) return
    setSavingEdit(true)
    try {
      if (editingRow.kind === 'payment') {
        const res = await adminUpdatePaymentApi(token, editingRow.id, { status: editStatus })
        setPayments((prev) => prev.map((p) => (p._id === editingRow.id ? res.payment : p)))
      } else if (editingRow.kind === 'commission') {
        const res = await adminUpdateCommissionApi(token, editingRow.id, { status: editStatus })
        setCommissions((prev) => prev.map((c) => (c._id === editingRow.id ? res.commission : c)))
      } else if (editingRow.kind === 'withdrawal') {
        const res = await adminUpdateWithdrawalApi(token, editingRow.id, { status: editStatus })
        setWithdrawals((prev) => prev.map((w) => (w._id === editingRow.id ? res.withdrawal : w)))
      }
      setFeedback({ type: 'success', text: 'Record status updated in MongoDB.' })
      setEditingRow(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Update failed.' })
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !rowToDelete) return
    setBusyDelete(true)
    try {
      if (rowToDelete.kind === 'payment') {
        await adminDeletePaymentApi(token, rowToDelete.id)
        setPayments((prev) => prev.filter((p) => p._id !== rowToDelete.id))
      } else if (rowToDelete.kind === 'commission') {
        await adminDeleteCommissionApi(token, rowToDelete.id)
        setCommissions((prev) => prev.filter((c) => c._id !== rowToDelete.id))
      } else if (rowToDelete.kind === 'withdrawal') {
        await adminDeleteWithdrawalApi(token, rowToDelete.id)
        setWithdrawals((prev) => prev.filter((w) => w._id !== rowToDelete.id))
      }
      setFeedback({ type: 'success', text: 'Record deleted from MongoDB.' })
      setRowToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyDelete(false)
    }
  }

  const handleExportCsv = () => {
    const rows = filteredRows.map((r) => [
      r.ref,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${(r.sub || '').replace(/"/g, '""')}"`,
      `"${r.amount}"`,
      r.status,
      r.date ? new Date(r.date).toLocaleDateString('en-IN') : '',
    ])
    const csv = [['Reference', 'Title', 'Details', 'Value', 'Status', 'Date'], ...rows]
      .map((r) => r.join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `netgain-${activeTab}-report.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Reports &amp; Analytics
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Live MongoDB insights across sales, team PV, commissions, and payouts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => {
              setTimeRange(e.target.value)
              setNowMs(Date.now())
            }}
            aria-label="Select report range"
            className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
          >
            <option>All Time</option>
            <option>This Year</option>
            <option>Last 3 Months</option>
            <option>This Month</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRows.length === 0}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105 disabled:opacity-50"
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

      {/* Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-2 backdrop-blur-md">
        {REPORT_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer rounded-xl px-4 py-2 text-[12.5px] transition ${
                isActive
                  ? 'bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] font-semibold text-[#061233] shadow-[0_4px_14px_rgba(234,179,8,0.3)]'
                  : 'font-medium text-slate-200/85 hover:bg-sky-400/10 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* 3 KPI Stat Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-2 h-7 w-24" />
              </div>
            ))
          : tabReport.kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="flex items-center gap-4 rounded-2xl border border-sky-400/40 bg-gradient-to-br from-[#0b2a75]/65 via-[#061845]/85 to-[#041030]/95 p-4 shadow-[0_0_24px_rgba(37,99,235,0.16)] backdrop-blur-md"
              >
                <KpiBadge color={kpi.color} />
                <div>
                  <p className="text-[12px] font-normal text-sky-200/85">{kpi.label}</p>
                  <p className="mt-0.5 text-[23px] font-semibold leading-tight tabular-nums text-white">
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-emerald-400">{kpi.sub}</p>
                </div>
              </div>
            ))}
      </section>

      {/* Bar Chart Card */}
      <section className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold text-white">
            {REPORT_TABS.find((t) => t.id === activeTab)?.label} — Last 6 Months ({timeRange})
          </h2>
          {hoveredIdx !== null && tabReport.bars[hoveredIdx] && (
            <span className="rounded-lg border border-sky-400/40 bg-[#041030] px-3 py-1 text-[12px] font-medium tabular-nums text-sky-200">
              {tabReport.bars[hoveredIdx].label}: {tabReport.bars[hoveredIdx].value.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        <div className="flex gap-3">
          <div className="flex h-[200px] flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-slate-400">
            {yTicks.map((t, idx) => (
              <span key={idx}>{t.toLocaleString('en-IN')}</span>
            ))}
          </div>

          <div className="relative flex h-[200px] flex-1 items-end justify-between gap-2 border-b border-l border-sky-400/20 px-3 pb-6 sm:gap-4 sm:px-6">
            {tabReport.bars.map((bar, idx) => {
              const heightPct = Math.max(4, Math.round((bar.value / maxBar) * 100))
              return (
                <div
                  key={bar.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
                >
                  <div
                    className={`w-full max-w-[38px] rounded-t-lg transition-all duration-300 ${
                      bar.gold
                        ? 'bg-gradient-to-t from-[#b45309] via-[#eab308] to-[#fef08a] shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                        : 'bg-gradient-to-t from-[#1d4ed8] via-[#0ea5e9] to-[#7dd3fc] shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                    } ${hoveredIdx === idx ? 'brightness-115 scale-x-105' : ''}`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="absolute -bottom-5 text-[11px] font-medium text-slate-300">
                    {bar.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Detailed Report Table */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/20 px-5 py-3.5">
          <h2 className="text-[15.5px] font-semibold text-white">
            Detailed {REPORT_TABS.find((t) => t.id === activeTab)?.label} Ledger
          </h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, member, or details..."
            className="w-full max-w-[260px] rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3 py-1.5 text-[12.5px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Reference</th>
                <th className="px-2.5 py-3">Member / Entry</th>
                <th className="px-2.5 py-3">Details</th>
                <th className="px-2.5 py-3">Value</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-2.5 py-3">Date</th>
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
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-300">
                    No records found for this report view.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={`${row.kind}-${row.id}`} className="transition hover:bg-sky-400/10">
                    <td className="px-3.5 py-2.5 whitespace-nowrap font-medium tabular-nums text-sky-300">
                      {row.ref}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap font-medium text-white">
                      {row.title}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-300">
                      {row.sub}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap font-semibold tabular-nums text-[#fbbf24]">
                      {row.amount}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className="inline-block rounded-full border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[10.5px] font-medium text-sky-200">
                        {row.status}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-300">
                      {row.date
                        ? new Date(row.date).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '-'}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingRow(row)}
                          className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
                        >
                          View
                        </button>
                        {row.kind !== 'member' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditRow(row)}
                              className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setRowToDelete(row)}
                              className="cursor-pointer rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* View Modal */}
      {viewingRow && (
        <div
          onClick={() => setViewingRow(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <h3 className="text-[18px] font-semibold text-white">{viewingRow.title}</h3>
            <p className="text-[12px] text-sky-200/80">Ref: {viewingRow.ref}</p>
            <div className="mt-4 space-y-2 rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-4 text-[13px]">
              <p><span className="text-slate-400">Details:</span> {viewingRow.sub}</p>
              <p><span className="text-slate-400">Value:</span> <strong className="text-[#fbbf24]">{viewingRow.amount}</strong></p>
              <p><span className="text-slate-400">Status:</span> {viewingRow.status}</p>
            </div>
            <button
              type="button"
              onClick={() => setViewingRow(null)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] py-2 text-[12.5px] font-semibold text-[#061233]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingRow && (
        <div
          onClick={() => setEditingRow(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Update Status ({editingRow.ref})</h3>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              >
                {(editingRow.kind === 'payment'
                  ? ['Success', 'Pending', 'Failed', 'Refunded']
                  : ['Approved', 'Paid', 'Pending', 'Rejected']
                ).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {rowToDelete && (
        <div
          onClick={() => setRowToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Record?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Permanently delete <strong className="text-white">{rowToDelete.ref}</strong> ({rowToDelete.amount}) from MongoDB?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRowToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyDelete}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyDelete ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
