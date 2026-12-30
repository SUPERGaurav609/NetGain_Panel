import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import { adminListCommissionsApi } from '../services/commissionService'
import { adminListCoursesApi } from '../services/courseService'
import { adminListMembersApi } from '../services/memberService'
import {
  adminCreateWithdrawalApi,
  adminDeleteWithdrawalApi,
  adminListWithdrawalsApi,
  adminUpdateWithdrawalApi,
} from '../services/withdrawalService'

const STATUS_OPTIONS = ['Pending', 'Approved', 'Paid', 'Rejected']

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function WalletPage() {
  const { session } = useAppData()
  const token = session?.token

  const [withdrawals, setWithdrawals] = useState([])
  const [members, setMembers] = useState([])
  const [commissions, setCommissions] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [showAllTx, setShowAllTx] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    memberId: '',
    grossAmount: 1000,
    accountInfo: '',
    referenceId: '',
    status: 'Pending',
    note: '',
  })
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  const [viewingItem, setViewingItem] = useState(null)
  const [editingItem, setEditingItem] = useState(null)
  const [editForm, setEditForm] = useState({
    grossAmount: 100,
    accountInfo: '',
    referenceId: '',
    status: 'Pending',
    note: '',
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminListWithdrawalsApi(token),
      adminListMembersApi(token).catch(() => ({ members: [] })),
      adminListCommissionsApi(token).catch(() => ({ commissions: [] })),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([wRes, mRes, cRes, courseRes]) => {
        if (!active) return
        setWithdrawals(wRes.withdrawals || [])
        setMembers(mRes.members || [])
        setCommissions(cRes.commissions || [])
        setCourses(courseRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load wallet data.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const totalWalletBalance = useMemo(
    () => members.reduce((s, m) => s + Number(m.walletBalance || 0), 0),
    [members],
  )

  const summaryItems = useMemo(() => {
    const valid = commissions.filter((c) => c.status !== 'Rejected')
    const sumBy = (types) =>
      valid
        .filter((c) => types.includes(c.type))
        .reduce((s, c) => s + Number(c.amount || 0), 0)

    const direct = sumBy(['Direct Referral'])
    const matching = sumBy(['Matching Income'])
    const level = sumBy(['Level Income'])
    const bonus = sumBy(['Weekly Bonus', 'Leadership Bonus', 'Travel Fund', 'Rank & Bonus'])
    return [
      { label: 'Direct (20%)', amount: direct },
      { label: 'Matching (10%)', amount: matching },
      { label: 'Level Income', amount: level },
      { label: 'Bonuses & Rank', amount: bonus },
    ]
  }, [commissions])

  const barHeights = useMemo(() => {
    const vals = summaryItems.map((i) => i.amount)
    const maxVal = Math.max(1, ...vals)
    return vals.map((v) => Math.max(18, Math.round((v / maxVal) * 95)))
  }, [summaryItems])

  const recentTransactions = useMemo(() => {
    const commTx = commissions.map((c) => ({
      id: `c-${c._id}`,
      title: `${c.type} (${c.memberCode})`,
      amount: `+${formatRupee(c.amount)}`,
      date: c.createdAt
        ? new Date(c.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : '-',
      ts: new Date(c.createdAt || 0).getTime(),
      status: c.status,
      isCredit: true,
    }))
    const wTx = withdrawals.map((w) => ({
      id: `w-${w._id}`,
      title: `Withdrawal (${w.memberCode})`,
      amount: `-${formatRupee(w.grossAmount)}`,
      date: w.createdAt
        ? new Date(w.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : '-',
      ts: new Date(w.createdAt || 0).getTime(),
      status: w.status,
      isCredit: false,
    }))
    return [...commTx, ...wTx].sort((a, b) => b.ts - a.ts)
  }, [commissions, withdrawals])

  const visibleTx = showAllTx ? recentTransactions : recentTransactions.slice(0, 3)

  const filteredWithdrawals = useMemo(() => {
    const q = search.trim().toLowerCase()
    return withdrawals.filter((w) => {
      const matchesStatus = statusFilter === 'All Status' || w.status === statusFilter
      const matchesSearch =
        !q ||
        (w.memberName || '').toLowerCase().includes(q) ||
        (w.memberCode || '').toLowerCase().includes(q) ||
        (w.accountInfo || '').toLowerCase().includes(q) ||
        (w.referenceId || '').toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [withdrawals, search, statusFilter])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const openCreateModal = () => {
    const firstMember = members[0]
    setCreateError('')
    setCreateForm({
      memberId: firstMember?._id || '',
      grossAmount: 1000,
      accountInfo: firstMember?.bankName
        ? `${firstMember.bankName}${firstMember.accountNo ? ` •••• ${firstMember.accountNo.slice(-4)}` : ''}`
        : 'Bank / UPI',
      referenceId: '',
      status: 'Pending',
      note: '',
    })
    setIsCreateOpen(true)
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!token) return
    setCreateError('')
    const gross = Number(createForm.grossAmount)
    if (Number.isNaN(gross) || gross < 100) {
      setCreateError('Minimum withdrawal amount is ₹100 (per NetGain PDF).')
      return
    }
    if (!createForm.memberId) {
      setCreateError('Please select a member.')
      return
    }

    setCreating(true)
    try {
      const res = await adminCreateWithdrawalApi(token, {
        ...createForm,
        grossAmount: gross,
      })
      setWithdrawals((prev) => [res.withdrawal, ...prev])
      if (createForm.status !== 'Rejected') {
        setMembers((prev) =>
          prev.map((m) =>
            m._id === createForm.memberId
              ? { ...m, walletBalance: Number(m.walletBalance || 0) - gross }
              : m,
          ),
        )
      }
      setFeedback({ type: 'success', text: res.message || 'Withdrawal request created.' })
      setIsCreateOpen(false)
    } catch (err) {
      setCreateError(err?.message || 'Failed to create withdrawal.')
    } finally {
      setCreating(false)
    }
  }

  const handleQuickStatus = async (item, nextStatus) => {
    if (!token) return
    setBusyId(item._id)
    try {
      const res = await adminUpdateWithdrawalApi(token, item._id, { status: nextStatus })
      setWithdrawals((prev) =>
        prev.map((w) => (w._id === item._id ? res.withdrawal : w)),
      )
      if (item.status !== 'Rejected' && nextStatus === 'Rejected') {
        setMembers((prev) =>
          prev.map((m) =>
            m._id === item.memberId
              ? { ...m, walletBalance: Number(m.walletBalance || 0) + Number(item.grossAmount || 0) }
              : m,
          ),
        )
      }
      setFeedback({ type: 'success', text: res.message || `Updated to ${nextStatus}.` })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Status update failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const openEditModal = (item) => {
    setEditingItem(item)
    setEditForm({
      grossAmount: Number(item.grossAmount || 100),
      accountInfo: item.accountInfo || '',
      referenceId: item.referenceId || '',
      status: item.status || 'Pending',
      note: item.note || '',
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!token || !editingItem) return
    setSavingEdit(true)
    try {
      const res = await adminUpdateWithdrawalApi(token, editingItem._id, {
        ...editForm,
        grossAmount: Number(editForm.grossAmount || 100),
      })
      setWithdrawals((prev) =>
        prev.map((w) => (w._id === editingItem._id ? res.withdrawal : w)),
      )
      if (viewingItem?._id === editingItem._id) setViewingItem(res.withdrawal)
      setFeedback({ type: 'success', text: res.message || 'Withdrawal updated.' })
      setEditingItem(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Update failed.' })
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !itemToDelete) return
    setBusyId(itemToDelete._id)
    try {
      const res = await adminDeleteWithdrawalApi(token, itemToDelete._id)
      setWithdrawals((prev) => prev.filter((w) => w._id !== itemToDelete._id))
      if (viewingItem?._id === itemToDelete._id) setViewingItem(null)
      setFeedback({ type: 'success', text: res.message || 'Withdrawal deleted.' })
      setItemToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleExportCsv = () => {
    const rows = filteredWithdrawals.map((w) => [
      w.memberCode,
      `"${(w.memberName || '').replace(/"/g, '""')}"`,
      w.grossAmount,
      w.tdsAmount,
      w.netAmount,
      `"${(w.accountInfo || '').replace(/"/g, '""')}"`,
      w.referenceId || '-',
      w.status,
    ])
    const csv = [
      ['Member ID', 'Member Name', 'Gross (INR)', 'TDS 2% (INR)', 'Net (INR)', 'Account', 'Ref ID', 'Status'],
      ...rows,
    ]
      .map((r) => r.join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'netgain-withdrawals.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const createGross = Number(createForm.grossAmount || 0)
  const createTds = Math.round(createGross * 0.02)
  const createNet = Math.max(0, createGross - createTds)

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Wallet &amp; Withdrawals
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Live MongoDB member wallets, PDF rules (Min ₹100 • 2% TDS), and payout approvals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
          >
            <span>+ Withdraw Request</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredWithdrawals.length === 0}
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

      {/* Top Row: Available Balance + Wallet Summary */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col items-center gap-5 rounded-2xl border border-sky-400/45 bg-gradient-to-br from-[#0d3b9e]/65 via-[#07205d]/82 to-[#041238]/95 p-6 shadow-[0_0_26px_rgba(56,189,248,0.18)] backdrop-blur-md sm:flex-row lg:col-span-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-400/20 to-amber-700/15 shadow-[0_0_24px_rgba(251,191,36,0.25)]">
            <svg className="h-11 w-11 text-[#fbbf24]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2h-4a3 3 0 0 1 0-6h4V9a2 2 0 0 0-2-2Zm-2 7a1 1 0 1 0 0 2h4v-2h-4Z" />
            </svg>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <p className="text-[13px] font-normal text-sky-200/85">
              Total Member Wallet Balance
            </p>
            {loading ? (
              <Skeleton className="mt-2 h-8 w-36" />
            ) : (
              <p className="mt-1 text-[28px] font-semibold leading-tight tabular-nums text-white">
                {formatRupee(totalWalletBalance)}
              </p>
            )}
            <p className="mt-1 text-[11px] text-sky-200/75">
              PDF Courses: Basic ({courseCountsByTier.Basic}) • Standard ({courseCountsByTier.Standard}) • Premium ({courseCountsByTier.Premium})
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-7">
          <h2 className="text-[16px] font-semibold text-white">Wallet Summary (MongoDB Credits)</h2>

          <div className="mt-4 flex flex-col items-stretch justify-between gap-5 sm:flex-row sm:items-end">
            <div className="grid flex-1 grid-cols-2 gap-3">
              {summaryItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-4 py-2.5"
                >
                  <p className="text-[16px] font-semibold tabular-nums text-white">
                    {formatRupee(item.amount)}
                  </p>
                  <p className="text-[11.5px] font-normal text-sky-200/80">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="flex h-24 items-end justify-center gap-3 rounded-xl border border-sky-400/20 bg-[#051233]/70 px-4 py-3 sm:w-44">
              {barHeights.map((heightPct, idx) => (
                <div
                  key={idx}
                  className="w-5 rounded-t-md bg-gradient-to-t from-[#2563eb] via-[#0ea5e9] to-[#7dd3fc] shadow-[0_0_12px_rgba(56,189,248,0.4)]"
                  style={{ height: `${heightPct}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-white">Recent Wallet &amp; Commission Activity</h2>
          {recentTransactions.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllTx((prev) => !prev)}
              className="cursor-pointer text-[12.5px] font-medium text-sky-300 transition hover:text-[#fbbf24]"
            >
              {showAllTx ? 'Show Less ↑' : 'View All →'}
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))
          ) : visibleTx.length === 0 ? (
            <p className="col-span-3 py-4 text-center text-[13px] text-slate-300">
              No wallet transactions recorded in MongoDB yet.
            </p>
          ) : (
            visibleTx.map((tx) => (
              <div
                key={tx.id}
                className="flex flex-col justify-between rounded-xl border border-sky-400/25 bg-[#081c4f]/75 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-white">{tx.title}</p>
                    <p
                      className={`mt-1 text-[16px] font-semibold tabular-nums ${
                        tx.isCredit ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {tx.amount}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[10.5px] font-medium text-sky-200">
                    {tx.status}
                  </span>
                </div>
                <p className="mt-2.5 text-[11px] tabular-nums text-sky-200/70">{tx.date}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 backdrop-blur-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search withdrawal by member name, ID (NGA...), account, or ref..."
          className="min-w-[220px] flex-1 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
        >
          <option value="All Status">All Status</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Member Withdrawal Requests Table */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="border-b border-sky-400/20 px-5 py-3.5">
          <h2 className="text-[16px] font-semibold text-white">
            Member Withdrawal Requests &amp; Payouts (Min ₹100 • 2% TDS)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Member</th>
                <th className="px-2.5 py-3">Gross</th>
                <th className="px-2.5 py-3">TDS (2%)</th>
                <th className="px-2.5 py-3">Net Payable</th>
                <th className="px-2.5 py-3">Account / Ref</th>
                <th className="px-2.5 py-3">Date</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredWithdrawals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-300">
                    No withdrawal requests found. Click <strong>+ Withdraw Request</strong> to log one.
                  </td>
                </tr>
              ) : (
                filteredWithdrawals.map((req) => {
                  const isBusy = busyId === req._id
                  return (
                    <tr key={req._id} className="transition hover:bg-sky-400/10">
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <p className="font-medium text-white">{req.memberName}</p>
                        <p className="text-[10.5px] tabular-nums text-sky-300/80">
                          {req.memberCode}
                        </p>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-white">
                        {formatRupee(req.grossAmount)}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-rose-300">
                        -{formatRupee(req.tdsAmount)}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap font-semibold tabular-nums text-[#fbbf24]">
                        {formatRupee(req.netAmount)}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">
                        <span className="block max-w-[150px] truncate">{req.accountInfo}</span>
                        {req.referenceId && (
                          <span className="text-[10.5px] text-sky-300/75">Ref: {req.referenceId}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-300">
                        {req.createdAt
                          ? new Date(req.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '-'}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                            req.status === 'Paid' || req.status === 'Approved'
                              ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                              : req.status === 'Rejected'
                                ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                                : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {req.status === 'Pending' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickStatus(req, 'Paid')}
                              className="cursor-pointer rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                            >
                              Pay
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingItem(req)}
                            className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(req)}
                            className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setItemToDelete(req)}
                            className="cursor-pointer rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create Withdrawal Modal */}
      {isCreateOpen && (
        <div
          onClick={() => setIsCreateOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">New Withdrawal Request</h2>
            <p className="mt-0.5 text-[12px] text-sky-200/80">
              Minimum ₹100 • 2% TDS auto-calculated per NetGain PDF.
            </p>

            {createError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] text-sky-200">Member *</label>
                <select
                  required
                  value={createForm.memberId}
                  onChange={(e) => {
                    const m = members.find((x) => x._id === e.target.value)
                    setCreateForm((p) => ({
                      ...p,
                      memberId: e.target.value,
                      accountInfo: m?.bankName
                        ? `${m.bankName}${m.accountNo ? ` •••• ${m.accountNo.slice(-4)}` : ''}`
                        : p.accountInfo,
                    }))
                  }}
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="">Select Member</option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.memberCode}) — Bal: {formatRupee(m.walletBalance || 0)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Gross Amount (₹) *</label>
                  <input
                    type="number"
                    min="100"
                    required
                    value={createForm.grossAmount}
                    onChange={(e) => setCreateForm((p) => ({ ...p, grossAmount: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Status</label>
                  <select
                    value={createForm.status}
                    onChange={(e) => setCreateForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2 text-[12px]">
                <span className="text-rose-200">2% TDS: -{formatRupee(createTds)}</span>
                <span className="font-semibold text-[#fbbf24]">
                  Net Payable: {formatRupee(createNet)}
                </span>
              </div>

              <input
                type="text"
                value={createForm.accountInfo}
                onChange={(e) => setCreateForm((p) => ({ ...p, accountInfo: e.target.value }))}
                placeholder="Bank / UPI Account"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />

              <input
                type="text"
                value={createForm.referenceId}
                onChange={(e) => setCreateForm((p) => ({ ...p, referenceId: e.target.value }))}
                placeholder="Payment Reference / UTR (optional)"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {creating ? 'Submitting...' : 'Submit Withdrawal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewingItem && (
        <div
          onClick={() => setViewingItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Withdrawal Details</h3>
            <p className="text-[12px] text-sky-200/80">
              {viewingItem.memberName} ({viewingItem.memberCode})
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Gross / TDS (2%)</p>
                <p className="mt-0.5 text-white">
                  {formatRupee(viewingItem.grossAmount)} / -{formatRupee(viewingItem.tdsAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Net Payable</p>
                <p className="mt-0.5 text-[16px] font-semibold text-[#fbbf24]">
                  {formatRupee(viewingItem.netAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Account</p>
                <p className="mt-0.5 truncate text-white">{viewingItem.accountInfo}</p>
              </div>
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Status &amp; Ref</p>
                <p className="mt-0.5 text-emerald-300">
                  {viewingItem.status} {viewingItem.referenceId ? `• ${viewingItem.referenceId}` : ''}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-5 py-2 text-[12.5px] font-semibold text-[#061233]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div
          onClick={() => setEditingItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h3 className="text-[18px] font-semibold text-white">
              Edit Withdrawal — {editingItem.memberName}
            </h3>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Gross (₹)</label>
                  <input
                    type="number"
                    min="100"
                    required
                    value={editForm.grossAmount}
                    onChange={(e) => setEditForm((p) => ({ ...p, grossAmount: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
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
                value={editForm.accountInfo}
                onChange={(e) => setEditForm((p) => ({ ...p, accountInfo: e.target.value }))}
                placeholder="Account Info"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={editForm.referenceId}
                onChange={(e) => setEditForm((p) => ({ ...p, referenceId: e.target.value }))}
                placeholder="Payment Reference / UTR"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={editForm.note}
                onChange={(e) => setEditForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Note..."
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {itemToDelete && (
        <div
          onClick={() => setItemToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Withdrawal?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Delete <strong className="text-white">{formatRupee(itemToDelete.grossAmount)}</strong> withdrawal for{' '}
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
