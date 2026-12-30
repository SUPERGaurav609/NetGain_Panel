import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import { adminListCoursesApi } from '../services/courseService'
import { adminListMembersApi } from '../services/memberService'
import {
  adminCreatePaymentApi,
  adminDeletePaymentApi,
  adminListPaymentsApi,
  adminSyncMemberPaymentsApi,
  adminUpdatePaymentApi,
} from '../services/paymentService'

const PACKAGE_PRICES = { Basic: 2499, Standard: 4999, Premium: 9999 }
const METHODS = ['UPI', 'Razorpay', 'NetBanking', 'Card', 'Bank Transfer']
const STATUSES = ['Success', 'Pending', 'Failed', 'Refunded']

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function getStatusBadge(status) {
  if (status === 'Success') return 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
  if (status === 'Pending') return 'border-amber-400/40 bg-amber-500/20 text-amber-300'
  return 'border-rose-400/40 bg-rose-500/20 text-rose-300'
}

export default function PaymentsPage() {
  const { session } = useAppData()
  const token = session?.token

  const [payments, setPayments] = useState([])
  const [members, setMembers] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [methodFilter, setMethodFilter] = useState('All Methods')
  const [feedback, setFeedback] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState(null)
  const [formState, setFormState] = useState({
    memberId: '',
    package: 'Standard',
    method: 'UPI',
    amount: 4999,
    utr: '',
    status: 'Success',
    note: '',
  })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminListPaymentsApi(token),
      adminListMembersApi(token).catch(() => ({ members: [] })),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([payRes, memRes, courseRes]) => {
        if (!active) return
        setPayments(payRes.payments || [])
        setMembers(memRes.members || [])
        setCourses(courseRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load payments.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const kpis = useMemo(() => {
    const success = payments.filter((p) => p.status === 'Success')
    const pending = payments.filter((p) => p.status === 'Pending')
    const failed = payments.filter((p) => p.status === 'Failed' || p.status === 'Refunded')

    const totalCollected = success.reduce((s, p) => s + Number(p.amount || 0), 0)
    const pendingAmt = pending.reduce((s, p) => s + Number(p.amount || 0), 0)
    const failedAmt = failed.reduce((s, p) => s + Number(p.amount || 0), 0)
    const rate = payments.length > 0 ? Math.round((success.length / payments.length) * 100) : 0

    return [
      { id: 'collected', label: 'Total Collected', value: formatRupee(totalCollected), sub: `${success.length} verified txns`, theme: 'blue' },
      { id: 'success', label: 'Successful Payments', value: String(success.length), sub: `${rate}% success rate`, theme: 'gold' },
      { id: 'pending', label: 'Pending Settlements', value: formatRupee(pendingAmt), sub: `${pending.length} txns`, theme: 'blue' },
      { id: 'failed', label: 'Failed / Refunded', value: formatRupee(failedAmt), sub: `${failed.length} txns`, theme: 'rose' },
    ]
  }, [payments])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return payments.filter((p) => {
      const matchSearch =
        !q ||
        (p.txnId || '').toLowerCase().includes(q) ||
        (p.memberName || '').toLowerCase().includes(q) ||
        (p.memberCode || '').toLowerCase().includes(q) ||
        (p.utr || '').toLowerCase().includes(q)
      const matchStatus = statusFilter === 'All Status' || p.status === statusFilter
      const matchMethod = methodFilter === 'All Methods' || p.method === methodFilter
      return matchSearch && matchStatus && matchMethod
    })
  }, [payments, search, statusFilter, methodFilter])

  const openAddModal = () => {
    const first = members[0]
    const pkg = first?.package || 'Standard'
    setEditingPayment(null)
    setFormError('')
    setFormState({
      memberId: first?._id || '',
      package: pkg,
      method: 'UPI',
      amount: PACKAGE_PRICES[pkg] || 4999,
      utr: '',
      status: 'Success',
      note: `${pkg} Package Purchase`,
    })
    setIsFormOpen(true)
  }

  const openEditModal = (p) => {
    setEditingPayment(p)
    setFormError('')
    setFormState({
      memberId: p.memberId || '',
      package: p.package || 'Standard',
      method: p.method || 'UPI',
      amount: Number(p.amount || 0),
      utr: p.utr === '-' ? '' : p.utr || '',
      status: p.status || 'Success',
      note: p.note || '',
    })
    setIsFormOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token) return
    setFormError('')
    const amt = Number(formState.amount)
    if (Number.isNaN(amt) || amt <= 0) {
      setFormError('Amount must be greater than 0.')
      return
    }

    setSaving(true)
    try {
      if (editingPayment) {
        const res = await adminUpdatePaymentApi(token, editingPayment._id, {
          package: formState.package,
          method: formState.method,
          amount: amt,
          utr: formState.utr,
          status: formState.status,
          note: formState.note,
        })
        setPayments((prev) =>
          prev.map((x) => (x._id === editingPayment._id ? res.payment : x)),
        )
        if (selectedReceipt?._id === editingPayment._id) setSelectedReceipt(res.payment)
        setFeedback({ type: 'success', text: res.message || 'Payment updated.' })
      } else {
        if (!formState.memberId) {
          setFormError('Please select a member.')
          setSaving(false)
          return
        }
        const res = await adminCreatePaymentApi(token, {
          ...formState,
          amount: amt,
        })
        setPayments((prev) => [res.payment, ...prev])
        setFeedback({ type: 'success', text: res.message || 'Payment recorded.' })
      }
      setIsFormOpen(false)
    } catch (err) {
      setFormError(err?.message || 'Failed to save payment.')
    } finally {
      setSaving(false)
    }
  }

  const handleSyncMembers = async () => {
    if (!token) return
    setBusyId('sync')
    setFeedback(null)
    try {
      const res = await adminSyncMemberPaymentsApi(token)
      setPayments(res.payments || [])
      setFeedback({ type: 'success', text: res.message || 'Member payments synced.' })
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
      const res = await adminDeletePaymentApi(token, itemToDelete._id)
      setPayments((prev) => prev.filter((x) => x._id !== itemToDelete._id))
      if (selectedReceipt?._id === itemToDelete._id) setSelectedReceipt(null)
      setFeedback({ type: 'success', text: res.message || 'Payment deleted.' })
      setItemToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleExport = () => {
    const headers = ['Txn ID', 'UTR', 'Member', 'Member ID', 'Package', 'Method', 'Amount', 'Status', 'Date']
    const rows = filtered.map((p) => [
      p.txnId,
      p.utr,
      `"${(p.memberName || '').replace(/"/g, '""')}"`,
      p.memberCode,
      p.package,
      p.method,
      p.amount,
      p.status,
      p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : '',
    ])
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'netgain-payments.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Payments Management
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Live MongoDB package purchases • Basic ₹2,499 ({courseCountsByTier.Basic} Courses) • Standard ₹4,999 ({courseCountsByTier.Standard}) • Premium ₹9,999 ({courseCountsByTier.Premium})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyId === 'sync'}
            onClick={handleSyncMembers}
            className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] font-medium text-sky-200 transition hover:bg-[#0d2a73]/80 disabled:opacity-50"
          >
            {busyId === 'sync' ? 'Syncing...' : 'Sync Member Payments'}
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
          >
            + Record Payment
          </button>

          <button
            type="button"
            onClick={handleExport}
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

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="mt-2.5 h-7 w-24" />
              </div>
            ))
          : kpis.map((stat) => {
              const cardStyle =
                stat.theme === 'gold'
                  ? 'border-amber-400/55 bg-gradient-to-br from-[#784d0e]/55 via-[#3d2809]/75 to-[#171109]/90 shadow-[0_0_20px_rgba(251,191,36,0.14)]'
                  : stat.theme === 'rose'
                    ? 'border-rose-400/50 bg-gradient-to-br from-[#7f1d1d]/45 via-[#450a0a]/65 to-[#1a080d]/90 shadow-[0_0_20px_rgba(244,63,94,0.14)]'
                    : 'border-sky-400/50 bg-gradient-to-br from-[#0e3a99]/60 via-[#082261]/75 to-[#041238]/90 shadow-[0_0_20px_rgba(56,189,248,0.16)]'

              return (
                <div key={stat.id} className={`rounded-2xl border p-4 backdrop-blur-md ${cardStyle}`}>
                  <p className="text-[12px] font-normal text-slate-200/85">{stat.label}</p>
                  <p className="mt-1 text-[22px] font-semibold leading-tight tabular-nums text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-sky-200/80">{stat.sub}</p>
                </div>
              )
            })}
      </section>

      {/* Filter Bar */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 shadow-[0_0_20px_rgba(37,99,235,0.14)] backdrop-blur-md">
        <div className="flex min-w-[220px] flex-1 items-center gap-2.5 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2">
          <svg className="h-4 w-4 shrink-0 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Txn ID, UTR, member name, or ID..."
            className="w-full bg-transparent text-[13px] text-white placeholder:text-slate-300/70 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
        >
          <option value="All Status">All Status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="cursor-pointer rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
        >
          <option value="All Methods">All Methods</option>
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </section>

      {/* Payments Table */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Transaction ID</th>
                <th className="px-2.5 py-3">Member</th>
                <th className="px-2.5 py-3">Course Plan</th>
                <th className="px-2.5 py-3">Method</th>
                <th className="px-2.5 py-3">Amount</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-2.5 py-3">Date</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-300">
                    No payment records found. Click <strong>Sync Member Payments</strong> or{' '}
                    <strong>+ Record Payment</strong>.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p._id} className="transition hover:bg-sky-400/10">
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <p className="font-medium tabular-nums text-white">{p.txnId}</p>
                      <p className="text-[10.5px] tabular-nums text-sky-300/80">{p.utr}</p>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <p className="font-medium text-white">{p.memberName}</p>
                      <p className="text-[10.5px] tabular-nums text-slate-400">{p.memberCode}</p>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-amber-300">
                      {p.package} ({courseCountsByTier[p.package] ?? 0} Courses)
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">{p.method}</td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap font-semibold tabular-nums text-white">
                      {formatRupee(p.amount)}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${getStatusBadge(p.status)}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-300">
                      {p.createdAt
                        ? new Date(p.createdAt).toLocaleDateString('en-IN', {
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
                          onClick={() => setSelectedReceipt(p)}
                          className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemToDelete(p)}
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

      {/* Receipt / View Modal */}
      {selectedReceipt && (
        <div
          onClick={() => setSelectedReceipt(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <div className="flex items-start justify-between border-b border-sky-400/20 pb-3.5">
              <div>
                <h3 className="text-[18px] font-semibold text-white">Payment Receipt</h3>
                <p className="text-[12px] text-sky-300/80">{selectedReceipt.txnId}</p>
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStatusBadge(selectedReceipt.status)}`}>
                {selectedReceipt.status}
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Member</span>
                <span className="font-medium text-white">
                  {selectedReceipt.memberName} ({selectedReceipt.memberCode})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Package</span>
                <span className="text-amber-300">{selectedReceipt.package}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Method</span>
                <span className="text-white">{selectedReceipt.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">UTR / Ref</span>
                <span className="tabular-nums text-sky-200">{selectedReceipt.utr}</span>
              </div>
              <div className="flex justify-between border-t border-sky-400/15 pt-2.5">
                <span className="text-slate-300">Amount Paid</span>
                <span className="text-[16px] font-semibold text-[#fbbf24]">
                  {formatRupee(selectedReceipt.amount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedReceipt(null)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] py-2 text-[13px] font-semibold text-[#061233]"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Payment Modal */}
      {isFormOpen && (
        <div
          onClick={() => setIsFormOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              {editingPayment ? `Edit Payment — ${editingPayment.txnId}` : 'Record Package Payment'}
            </h2>
            <p className="mt-0.5 text-[12px] text-sky-200/80">
              Saved directly to MongoDB with PDF package pricing.
            </p>

            {formError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              {!editingPayment && (
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Member *</label>
                  <select
                    required
                    value={formState.memberId}
                    onChange={(e) => {
                      const m = members.find((x) => x._id === e.target.value)
                      const pkg = m?.package || formState.package
                      setFormState((p) => ({
                        ...p,
                        memberId: e.target.value,
                        package: pkg,
                        amount: PACKAGE_PRICES[pkg] || 4999,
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
                  <label className="mb-1 block text-[11.5px] text-sky-200">Package</label>
                  <select
                    value={formState.package}
                    onChange={(e) => {
                      const pkg = e.target.value
                      setFormState((p) => ({
                        ...p,
                        package: pkg,
                        amount: editingPayment ? p.amount : (PACKAGE_PRICES[pkg] || 4999),
                      }))
                    }}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Basic">Basic (₹2,499)</option>
                    <option value="Standard">Standard (₹4,999)</option>
                    <option value="Premium">Premium (₹9,999)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Method</label>
                  <select
                    value={formState.method}
                    onChange={(e) => setFormState((p) => ({ ...p, method: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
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
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={formState.utr}
                onChange={(e) => setFormState((p) => ({ ...p, utr: e.target.value }))}
                placeholder="UTR / Gateway Reference (optional)"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingPayment ? 'Save Changes' : 'Record Payment'}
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
            <h3 className="text-[18px] font-semibold text-white">Delete Payment?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Delete payment <strong className="text-white">{itemToDelete.txnId}</strong> ({formatRupee(itemToDelete.amount)})?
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
