import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import {
  adminDeleteCommissionApi,
  adminDistributeBonusPoolApi,
  adminListCommissionsApi,
  adminUpdateCommissionApi,
} from '../services/commissionService'
import { adminListCoursesApi } from '../services/courseService'
import { adminListMembersApi } from '../services/memberService'

const BONUS_TABS = [
  {
    id: 'Weekly Bonus',
    label: 'Weekly Bonus (2% CTO)',
    title: 'Weekly Bonus Pool — 2% Company Turnover (CTO)',
    rule: 'PDF Rule: 2% CTO pool distributed among members completing 3 compulsory direct sales per week.',
  },
  {
    id: 'Leadership Bonus',
    label: 'Leadership Bonus (5% CTO)',
    title: 'Leadership Bonus Pool — 5% Company Turnover (CTO)',
    rule: 'PDF Rule: 5% CTO pool allocation for Rank 2 (Gold — 30:30 PV) and above qualifiers.',
  },
  {
    id: 'Travel Fund',
    label: 'Travel Fund',
    title: 'National & International Travel Fund',
    rule: 'Eligibility: Consistent Rank & PV milestone achievers across active tiers.',
  },
]

const STATUS_OPTIONS = ['Approved', 'Paid', 'Pending', 'Rejected']

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function isQualifiedForPool(member, poolId) {
  if (!member || member.status !== 'Active') return false
  if (poolId === 'Weekly Bonus') return Number(member.directs || 0) >= 3
  if (poolId === 'Leadership Bonus') {
    return (
      (Number(member.leftPv || 0) >= 30 && Number(member.rightPv || 0) >= 30) ||
      ['Gold', 'Platinum', 'Diamond', 'Crown', 'Ambassador', 'Director'].includes(member.rank)
    )
  }
  return Number(member.leftPv || 0) >= 10 && Number(member.rightPv || 0) >= 10
}

export default function BonusPoolsPage() {
  const { session } = useAppData()
  const token = session?.token

  const [activeTab, setActiveTab] = useState('Weekly Bonus')
  const [commissions, setCommissions] = useState([])
  const [members, setMembers] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [search, setSearch] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [isDistributeOpen, setIsDistributeOpen] = useState(false)
  const [poolAmount, setPoolAmount] = useState(50000)
  const [selectedMemberIds, setSelectedMemberIds] = useState([])
  const [poolNote, setPoolNote] = useState('')
  const [distributing, setDistributing] = useState(false)
  const [distributeError, setDistributeError] = useState('')

  const [viewingItem, setViewingItem] = useState(null)
  const [editingItem, setEditingItem] = useState(null)
  const [editForm, setEditForm] = useState({ amount: 0, status: 'Approved', note: '' })
  const [savingEdit, setSavingEdit] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)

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
          setFeedback({ type: 'error', text: err?.message || 'Failed to load bonus pools.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const currentTabMeta = BONUS_TABS.find((t) => t.id === activeTab) || BONUS_TABS[0]

  const memberMap = useMemo(() => {
    const map = new Map()
    members.forEach((m) => map.set(m._id, m))
    return map
  }, [members])

  const poolEntries = useMemo(() => {
    const q = search.trim().toLowerCase()
    return commissions
      .filter((c) => c.type === activeTab)
      .filter(
        (c) =>
          !q ||
          (c.memberName || '').toLowerCase().includes(q) ||
          (c.memberCode || '').toLowerCase().includes(q),
      )
  }, [commissions, activeTab, search])

  const qualifiedMembers = useMemo(
    () => members.filter((m) => isQualifiedForPool(m, activeTab)),
    [members, activeTab],
  )

  const kpis = useMemo(() => {
    const valid = poolEntries.filter((c) => c.status !== 'Rejected')
    const totalPool = valid.reduce((s, c) => s + Number(c.amount || 0), 0)
    const avgShare = valid.length > 0 ? Math.round(totalPool / valid.length) : 0
    return {
      totalPool,
      entriesCount: valid.length,
      qualifiedCount: qualifiedMembers.length,
      avgShare,
    }
  }, [poolEntries, qualifiedMembers])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const openDistributeModal = () => {
    setDistributeError('')
    const defaults =
      qualifiedMembers.length > 0
        ? qualifiedMembers.map((m) => m._id)
        : members.filter((m) => m.status === 'Active').map((m) => m._id)
    setSelectedMemberIds(defaults)
    setPoolNote(`${activeTab} distribution`)
    setIsDistributeOpen(true)
  }

  const toggleMemberSelection = (id) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const handleDistribute = async (e) => {
    e.preventDefault()
    if (!token) return
    setDistributeError('')
    const amt = Number(poolAmount)
    if (Number.isNaN(amt) || amt <= 0) {
      setDistributeError('Pool amount must be greater than 0.')
      return
    }
    if (selectedMemberIds.length === 0) {
      setDistributeError('Select at least one active member to distribute this pool.')
      return
    }

    setDistributing(true)
    try {
      const res = await adminDistributeBonusPoolApi(token, {
        poolType: activeTab,
        poolAmount: amt,
        memberIds: selectedMemberIds,
        note: poolNote,
      })
      setCommissions((prev) => [...(res.commissions || []), ...prev])
      setFeedback({ type: 'success', text: res.message || 'Bonus pool distributed.' })
      setIsDistributeOpen(false)
    } catch (err) {
      setDistributeError(err?.message || 'Pool distribution failed.')
    } finally {
      setDistributing(false)
    }
  }

  const openEditModal = (item) => {
    setEditingItem(item)
    setEditForm({
      amount: Number(item.amount || 0),
      status: item.status || 'Approved',
      note: item.note || '',
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!token || !editingItem) return
    setSavingEdit(true)
    try {
      const res = await adminUpdateCommissionApi(token, editingItem._id, {
        amount: Number(editForm.amount || 0),
        status: editForm.status,
        note: editForm.note,
      })
      setCommissions((prev) =>
        prev.map((c) => (c._id === editingItem._id ? res.commission : c)),
      )
      if (viewingItem?._id === editingItem._id) setViewingItem(res.commission)
      setFeedback({ type: 'success', text: res.message || 'Bonus entry updated.' })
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
      const res = await adminDeleteCommissionApi(token, itemToDelete._id)
      setCommissions((prev) => prev.filter((c) => c._id !== itemToDelete._id))
      if (viewingItem?._id === itemToDelete._id) setViewingItem(null)
      setFeedback({ type: 'success', text: res.message || 'Bonus entry deleted.' })
      setItemToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-white sm:text-[23px]">
            Bonus Pools &amp; Funds
          </h1>
          <p className="mt-0.5 text-[12px] font-normal text-sky-200/80 sm:text-[12.5px]">
            Weekly Bonus (2% CTO), Leadership Bonus (5% CTO), and Travel Fund from MongoDB
          </p>
        </div>

        <button
          type="button"
          onClick={openDistributeModal}
          className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105 sm:w-auto"
        >
          Distribute Pool Now
        </button>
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

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-1.5 backdrop-blur-md sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:p-2">
        {BONUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`cursor-pointer rounded-xl px-2 py-2 text-center text-[11px] leading-tight transition sm:px-4 sm:text-[12.5px] ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] font-semibold text-[#061233]'
                : 'font-medium text-slate-200/85 hover:bg-sky-400/10 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Rule Banner */}
      <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-[#4a310a]/50 via-[#081c4f]/80 to-[#061742]/85 px-4 py-3 text-[12px] text-amber-200 sm:px-5 sm:py-3.5 sm:text-[12.5px]">
        <strong className="font-semibold text-[#fbbf24]">{currentTabMeta.title}:</strong>{' '}
        {currentTabMeta.rule}
      </div>

      {/* 3 Pool KPIs */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-2.5 h-7 w-20" />
            </div>
          ))
        ) : (
          <>
            <div className="rounded-2xl border border-sky-400/45 bg-gradient-to-br from-[#0e3a99]/60 to-[#041238]/90 p-3.5 sm:p-4">
              <p className="text-[11.5px] text-sky-200/85 sm:text-[12px]">Distributed Pool</p>
              <p className="mt-1 text-[21px] font-semibold tabular-nums text-white sm:text-[23px]">
                {formatRupee(kpis.totalPool)}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#784d0e]/55 to-[#171109]/90 p-3.5 sm:p-4">
              <p className="text-[11.5px] text-amber-100/85 sm:text-[12px]">Pool Payouts</p>
              <p className="mt-1 text-[21px] font-semibold tabular-nums text-white sm:text-[23px]">
                {kpis.entriesCount}
              </p>
            </div>
            <div className="rounded-2xl border border-sky-400/45 bg-gradient-to-br from-[#0e3a99]/60 to-[#041238]/90 p-3.5 sm:p-4">
              <p className="text-[11.5px] text-sky-200/85 sm:text-[12px]">Eligible Qualifiers</p>
              <p className="mt-1 text-[21px] font-semibold tabular-nums text-emerald-300 sm:text-[23px]">
                {kpis.qualifiedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#784d0e]/55 to-[#171109]/90 p-3.5 sm:p-4">
              <p className="text-[11.5px] text-amber-100/85 sm:text-[12px]">Avg Share</p>
              <p className="mt-1 text-[21px] font-semibold tabular-nums text-[#fbbf24] sm:text-[23px]">
                {formatRupee(kpis.avgShare)}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 backdrop-blur-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search qualifier by name or member ID..."
          className="min-w-[200px] flex-1 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
        />
        <span className="text-[11.5px] text-sky-200/80">
          PDF Courses: Basic ({courseCountsByTier.Basic}) • Standard ({courseCountsByTier.Standard}) • Premium ({courseCountsByTier.Premium})
        </span>
      </div>

      {/* Mobile Qualifier Cards */}
      <section className="space-y-2.5 md:hidden">
        {loading ? (
          <Skeleton className="h-28 w-full rounded-2xl" />
        ) : poolEntries.length === 0 ? (
          <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-6 text-center text-[13px] text-slate-300">
            No {activeTab} distributions yet. Click <strong>Distribute Pool Now</strong>.
          </div>
        ) : (
          poolEntries.map((item) => {
            const m = memberMap.get(item.memberId)
            return (
              <div
                key={item._id}
                className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4 backdrop-blur-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-white">{item.memberName}</p>
                    <p className="text-[11px] tabular-nums text-sky-300/80">
                      {item.memberCode} • {item.package}
                    </p>
                  </div>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      item.status === 'Approved' || item.status === 'Paid'
                        ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                        : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-sky-400/20 bg-[#041030]/75 p-2.5 text-[11.5px]">
                  <div>
                    <p className="text-slate-400">PV (L/R)</p>
                    <p className="font-medium text-white">
                      {m ? `${m.leftPv}/${m.rightPv}` : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Rank</p>
                    <p className="font-medium text-white">{m?.rank || 'Starter'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400">Share</p>
                    <p className="font-semibold tabular-nums text-[#fbbf24]">
                      {formatRupee(item.amount)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewingItem(item)}
                    className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2.5 py-1 text-[11px] text-sky-200"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2.5 py-1 text-[11px] text-[#fbbf24]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="cursor-pointer rounded-md border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] text-rose-200"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })
        )}
      </section>

      {/* Desktop Qualifiers Table */}
      <section className="hidden overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Member</th>
                <th className="px-2.5 py-3">Package</th>
                <th className="px-2.5 py-3">PV (L / R)</th>
                <th className="px-2.5 py-3">Rank</th>
                <th className="px-2.5 py-3">Pool Share</th>
                <th className="px-2.5 py-3">Status</th>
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
              ) : poolEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-300">
                    No {activeTab} distributions yet. Click <strong>Distribute Pool Now</strong> to credit qualifiers.
                  </td>
                </tr>
              ) : (
                poolEntries.map((item) => {
                  const m = memberMap.get(item.memberId)
                  return (
                    <tr key={item._id} className="transition hover:bg-sky-400/10">
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <p className="font-medium text-white">{item.memberName}</p>
                        <p className="text-[10.5px] tabular-nums text-sky-300/80">
                          {item.memberCode}
                        </p>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap text-sky-200">
                        {item.package} ({courseCountsByTier[item.package] ?? 0} Courses)
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-200">
                        {m ? `${m.leftPv || 0} / ${m.rightPv || 0}` : '-'}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">
                        {m?.rank || 'Starter'}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap font-semibold tabular-nums text-[#fbbf24]">
                        {formatRupee(item.amount)}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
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
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingItem(item)}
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
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Distribute Pool Modal */}
      {isDistributeOpen && (
        <div
          onClick={() => setIsDistributeOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[490px] overflow-y-auto rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              Distribute {activeTab}
            </h2>
            <p className="mt-0.5 text-[12px] text-sky-200/80">
              Splits pool amount equally among selected active members in MongoDB.
            </p>

            {distributeError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {distributeError}
              </div>
            )}

            <form onSubmit={handleDistribute} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] text-sky-200">Total Pool Amount (₹) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={poolAmount}
                  onChange={(e) => setPoolAmount(e.target.value)}
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11.5px] text-sky-200">
                  Select Recipients ({selectedMemberIds.length} selected •{' '}
                  {selectedMemberIds.length > 0
                    ? formatRupee(Math.round(Number(poolAmount || 0) / selectedMemberIds.length))
                    : '₹0'}{' '}
                  each)
                </label>
                <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-sky-400/25 bg-[#081c4f]/60 p-2.5">
                  {members
                    .filter((m) => m.status === 'Active')
                    .map((m) => (
                      <label
                        key={m._id}
                        className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-[12px] hover:bg-sky-400/10"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedMemberIds.includes(m._id)}
                            onChange={() => toggleMemberSelection(m._id)}
                            className="accent-amber-400"
                          />
                          <span>
                            {m.name} ({m.memberCode})
                          </span>
                        </span>
                        <span className="text-[11px] text-sky-300/80">
                          {isQualifiedForPool(m, activeTab) ? 'Qualified ✓' : m.package}
                        </span>
                      </label>
                    ))}
                </div>
              </div>

              <input
                type="text"
                value={poolNote}
                onChange={(e) => setPoolNote(e.target.value)}
                placeholder="Distribution note..."
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDistributeOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={distributing}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {distributing ? 'Distributing...' : 'Distribute Pool'}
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
            className="w-full max-w-[420px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <h3 className="text-[18px] font-semibold text-white">{viewingItem.type}</h3>
            <p className="text-[12px] text-sky-200/80">
              {viewingItem.memberName} ({viewingItem.memberCode})
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Share Amount</p>
                <p className="mt-0.5 text-[16px] font-semibold text-[#fbbf24]">
                  {formatRupee(viewingItem.amount)}
                </p>
              </div>
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Status</p>
                <p className="mt-0.5 text-[15px] font-semibold text-emerald-300">
                  {viewingItem.status}
                </p>
              </div>
              {viewingItem.note && (
                <div className="col-span-2 rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                  <p className="text-[11px] text-slate-400">Note</p>
                  <p className="mt-0.5 text-slate-200">{viewingItem.note}</p>
                </div>
              )}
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
            className="w-full max-w-[420px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h3 className="text-[18px] font-semibold text-white">
              Edit Bonus — {editingItem.memberName}
            </h3>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] text-sky-200">Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editForm.amount}
                  onChange={(e) => setEditForm((p) => ({ ...p, amount: e.target.value }))}
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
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
            <h3 className="text-[18px] font-semibold text-white">Delete Bonus Entry?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Delete <strong className="text-white">{formatRupee(itemToDelete.amount)}</strong> for{' '}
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
