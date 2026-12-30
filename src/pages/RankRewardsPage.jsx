import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import {
  adminCreateCommissionApi,
  adminDeleteCommissionApi,
  adminListCommissionsApi,
  adminUpdateCommissionApi,
} from '../services/commissionService'
import { adminListCoursesApi } from '../services/courseService'
import { adminListMembersApi, adminUpdateMemberApi } from '../services/memberService'

const RANKS = [
  { id: 'silver', name: 'Silver', ratio: '10 : 10', targetPv: 10, rewardAmount: 2500, tier: 'silver' },
  { id: 'gold', name: 'Gold', ratio: '30 : 30', targetPv: 30, rewardAmount: 7500, tier: 'gold' },
  { id: 'platinum', name: 'Platinum', ratio: '100 : 100', targetPv: 100, rewardAmount: 25000, tier: 'silver' },
  { id: 'diamond', name: 'Diamond', ratio: '200 : 200', targetPv: 200, rewardAmount: 50000, tier: 'gold' },
  { id: 'crown', name: 'Crown', ratio: '600 : 600', targetPv: 600, rewardAmount: 150000, tier: 'gold' },
  { id: 'ambassador', name: 'Ambassador', ratio: '2,000 : 2,000', targetPv: 2000, rewardAmount: 500000, tier: 'gold' },
  { id: 'director', name: 'Director', ratio: '4,000 : 4,000', targetPv: 4000, rewardAmount: 1000000, tier: 'gold' },
]

const STATUS_OPTIONS = ['Approved', 'Paid', 'Pending', 'Rejected']

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

function RankMiniIcon({ tier }) {
  const color = tier === 'silver' ? 'text-sky-300' : 'text-[#fbbf24]'
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
        tier === 'silver'
          ? 'border-sky-300/40 bg-sky-400/15'
          : 'border-amber-300/40 bg-amber-400/15'
      } ${color}`}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="m2 6 5 4 5-6 5 6 5-4-2 12H4L2 6Z" />
      </svg>
    </span>
  )
}

export default function RankRewardsPage() {
  const { session } = useAppData()
  const token = session?.token

  const [members, setMembers] = useState([])
  const [commissions, setCommissions] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [selectedRank, setSelectedRank] = useState(RANKS[0])
  const [focusMemberId, setFocusMemberId] = useState('ALL')
  const [search, setSearch] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [isAwardOpen, setIsAwardOpen] = useState(false)
  const [awardForm, setAwardForm] = useState({
    memberId: '',
    rankName: 'Silver',
    amount: 2500,
    status: 'Approved',
    note: '',
  })
  const [awardError, setAwardError] = useState('')
  const [savingAward, setSavingAward] = useState(false)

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
      adminListMembersApi(token),
      adminListCommissionsApi(token).catch(() => ({ commissions: [] })),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([memberRes, commRes, courseRes]) => {
        if (!active) return
        setMembers(memberRes.members || [])
        setCommissions(commRes.commissions || [])
        setCourses(courseRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load rank & rewards.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const memberMap = useMemo(() => {
    const map = new Map()
    members.forEach((m) => map.set(m._id, m))
    return map
  }, [members])

  const activeProgress = useMemo(() => {
    if (focusMemberId !== 'ALL' && memberMap.has(focusMemberId)) {
      const m = memberMap.get(focusMemberId)
      return {
        label: `${m.name} (${m.memberCode})`,
        currentRank: m.rank || 'Starter',
        leftPv: Number(m.leftPv || 0),
        rightPv: Number(m.rightPv || 0),
        directs: Number(m.directs || 0),
      }
    }
    const totalLeft = members.reduce((s, m) => s + Number(m.leftPv || 0), 0)
    const totalRight = members.reduce((s, m) => s + Number(m.rightPv || 0), 0)
    const totalDirects = members.reduce((s, m) => s + Number(m.directs || 0), 0)
    return {
      label: 'All Network Totals',
      currentRank: 'Network Overview',
      leftPv: totalLeft,
      rightPv: totalRight,
      directs: totalDirects,
    }
  }, [focusMemberId, memberMap, members])

  const progressPct = Math.min(
    100,
    Math.round(
      (Math.min(activeProgress.leftPv, activeProgress.rightPv) / selectedRank.targetPv) * 100,
    ),
  )

  const rankAchievers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return commissions
      .filter((c) => c.type === 'Rank & Bonus')
      .filter(
        (c) =>
          !q ||
          (c.memberName || '').toLowerCase().includes(q) ||
          (c.memberCode || '').toLowerCase().includes(q) ||
          (c.note || '').toLowerCase().includes(q),
      )
  }, [commissions, search])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const openAwardModal = () => {
    const firstMember =
      focusMemberId !== 'ALL' && memberMap.has(focusMemberId)
        ? memberMap.get(focusMemberId)
        : members[0]
    setAwardError('')
    setAwardForm({
      memberId: firstMember?._id || '',
      rankName: selectedRank.name,
      amount: selectedRank.rewardAmount,
      status: 'Approved',
      note: `${selectedRank.name} Rank Reward (${selectedRank.ratio} PV)`,
    })
    setIsAwardOpen(true)
  }

  const handleAwardSubmit = async (e) => {
    e.preventDefault()
    if (!token) return
    setAwardError('')
    if (!awardForm.memberId) {
      setAwardError('Please select a member.')
      return
    }
    const amt = Number(awardForm.amount)
    if (Number.isNaN(amt) || amt <= 0) {
      setAwardError('Reward amount must be greater than 0.')
      return
    }

    setSavingAward(true)
    try {
      const targetMember = memberMap.get(awardForm.memberId)
      const [commRes, memberRes] = await Promise.all([
        adminCreateCommissionApi(token, {
          memberId: awardForm.memberId,
          type: 'Rank & Bonus',
          package: targetMember?.package || 'Standard',
          amount: amt,
          status: awardForm.status,
          note: awardForm.note || `${awardForm.rankName} Rank Reward`,
        }),
        adminUpdateMemberApi(token, awardForm.memberId, {
          rank: awardForm.rankName,
        }),
      ])
      setCommissions((prev) => [commRes.commission, ...prev])
      if (memberRes?.member) {
        setMembers((prev) =>
          prev.map((m) => (m._id === awardForm.memberId ? memberRes.member : m)),
        )
      }
      setFeedback({
        type: 'success',
        text: `${awardForm.rankName} Rank & ${formatRupee(amt)} reward saved in MongoDB.`,
      })
      setIsAwardOpen(false)
    } catch (err) {
      setAwardError(err?.message || 'Failed to award rank reward.')
    } finally {
      setSavingAward(false)
    }
  }

  const handleQuickDisburse = async (item) => {
    if (!token) return
    setBusyId(item._id)
    try {
      const res = await adminUpdateCommissionApi(token, item._id, { status: 'Paid' })
      setCommissions((prev) =>
        prev.map((c) => (c._id === item._id ? res.commission : c)),
      )
      setFeedback({ type: 'success', text: `Reward marked Paid for ${item.memberName}.` })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to disburse reward.' })
    } finally {
      setBusyId(null)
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
      setFeedback({ type: 'success', text: res.message || 'Rank reward updated.' })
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
      setFeedback({ type: 'success', text: res.message || 'Rank reward deleted.' })
      setItemToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Rank &amp; Rewards
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            PDF 7-Rank progression (Silver to Director • 10 Direct Sales qualification)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={focusMemberId}
            onChange={(e) => setFocusMemberId(e.target.value)}
            aria-label="Inspect member rank progress"
            className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="ALL">All Network Totals</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.memberCode}) — {m.rank || 'Starter'}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openAwardModal}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
          >
            + Award Rank Reward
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

      {/* 3-Column Main Grid */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Selected Rank Showcase */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0b2a75]/75 via-[#061845]/90 to-[#041030]/95 p-6 text-center shadow-[0_0_28px_rgba(37,99,235,0.18)] backdrop-blur-md lg:col-span-3">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-amber-400/40 bg-gradient-to-b from-amber-400/20 to-amber-600/5 shadow-[0_0_32px_rgba(251,191,36,0.28)]">
            <svg
              className="h-14 w-14 text-[#fbbf24] drop-shadow-[0_0_14px_rgba(251,191,36,0.7)]"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="m2 6 5 4 5-6 5 6 5-4-2 12H4L2 6Z" />
            </svg>
          </div>

          <h2 className="mt-4 text-[21px] font-semibold text-white">
            {selectedRank.name} Rank
          </h2>
          <p className="mt-0.5 text-[12px] font-normal text-sky-200/80">
            {activeProgress.label}
          </p>
          <span className="mt-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-0.5 text-[11px] font-medium text-[#fbbf24]">
            Current: {activeProgress.currentRank}
          </span>
        </div>

        {/* Middle: Qualification Progress + Reward Amount */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="flex-1 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
            <h2 className="text-[16px] font-semibold text-white">
              Qualification Progress
            </h2>

            {loading ? (
              <div className="mt-4 space-y-3">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-full" />
              </div>
            ) : (
              <>
                <div className="mt-4 space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between">
                    <span className="text-sky-200/85">Left PV</span>
                    <span className="font-semibold tabular-nums text-white">
                      {activeProgress.leftPv} / {selectedRank.targetPv}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sky-200/85">Right PV</span>
                    <span className="font-semibold tabular-nums text-white">
                      {activeProgress.rightPv} / {selectedRank.targetPv}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sky-200/85">Direct Sales (PDF Req)</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        activeProgress.directs >= 10 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {activeProgress.directs} / 10 Directs
                    </span>
                  </div>
                </div>

                {/* Gold Progress Bar */}
                <div className="mt-4">
                  <div className="relative h-5 w-full overflow-hidden rounded-full border border-amber-400/40 bg-[#041030]">
                    <div
                      className="flex h-full items-center justify-end rounded-full bg-gradient-to-r from-[#d97706] via-[#eab308] to-[#fde047] px-2.5 text-[11px] font-semibold tabular-nums text-[#061233] transition-all duration-300"
                      style={{ width: `${Math.max(12, progressPct)}%` }}
                    >
                      {progressPct}%
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-[#52350b]/50 via-[#2a1c08]/75 to-[#061742]/90 p-5 shadow-[0_0_24px_rgba(251,191,36,0.14)] backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] text-amber-100/85">Reward Amount</p>
                <p className="mt-0.5 text-[28px] font-semibold leading-tight tabular-nums text-[#fbbf24]">
                  {formatRupee(selectedRank.rewardAmount)}
                </p>
              </div>
              <div className="text-right text-[11px] text-sky-200/80">
                <p>PDF Courses:</p>
                <p>Basic {courseCountsByTier.Basic} • Std {courseCountsByTier.Standard} • Prem {courseCountsByTier.Premium}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Rank Structure */}
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-5">
          <h2 className="text-[16px] font-semibold text-white">
            PDF Rank Structure (7 Ranks)
          </h2>

          <div className="mt-3.5 space-y-2">
            {RANKS.map((rank) => {
              const isSelected = selectedRank.id === rank.id
              return (
                <button
                  key={rank.id}
                  type="button"
                  onClick={() => setSelectedRank(rank)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2 text-left text-[13px] transition ${
                    isSelected
                      ? 'border-amber-400/65 bg-amber-400/15 shadow-[0_0_16px_rgba(251,191,36,0.15)]'
                      : 'border-sky-400/20 bg-[#081c4f]/65 hover:border-sky-300/45 hover:bg-[#0b2566]/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <RankMiniIcon tier={rank.tier} />
                    <span className="font-medium text-white">{rank.name}</span>
                  </div>

                  <span className="tabular-nums text-sky-200/85">
                    {rank.ratio}
                  </span>

                  <span className="font-semibold tabular-nums text-[#fbbf24]">
                    {formatRupee(rank.rewardAmount)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Rank Achievers & Reward Disbursement */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/20 px-5 py-3.5">
          <h2 className="text-[16px] font-semibold text-white">
            Rank Achievers &amp; Reward Disbursement
          </h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search achiever or rank..."
            className="w-full max-w-[260px] rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3 py-1.5 text-[12.5px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Member</th>
                <th className="px-2.5 py-3">Rank / Note</th>
                <th className="px-2.5 py-3">PV (L / R)</th>
                <th className="px-2.5 py-3">Directs</th>
                <th className="px-2.5 py-3">Reward</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : rankAchievers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-300">
                    No rank rewards awarded yet. Click <strong>+ Award Rank Reward</strong> to credit an achiever.
                  </td>
                </tr>
              ) : (
                rankAchievers.map((item) => {
                  const m = memberMap.get(item.memberId)
                  const isBusy = busyId === item._id
                  return (
                    <tr key={item._id} className="transition hover:bg-sky-400/10">
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <p className="font-medium text-white">{item.memberName}</p>
                        <p className="text-[10.5px] tabular-nums text-sky-300/80">
                          {item.memberCode}
                        </p>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap text-sky-200">
                        <span className="font-medium text-white">{m?.rank || 'Rank Reward'}</span>
                        {item.note && (
                          <span className="block max-w-[180px] truncate text-[10.5px] text-slate-300/75">
                            {item.note}
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-200">
                        {m ? `${m.leftPv || 0} / ${m.rightPv || 0}` : '-'}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-200">
                        {m ? `${m.directs || 0} / 10` : '-'}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap font-semibold tabular-nums text-[#fbbf24]">
                        {formatRupee(item.amount)}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                            item.status === 'Paid' || item.status === 'Approved'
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
                          {item.status !== 'Paid' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickDisburse(item)}
                              className="cursor-pointer rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                            >
                              Disburse
                            </button>
                          )}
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

      {/* Award Rank Reward Modal */}
      {isAwardOpen && (
        <div
          onClick={() => setIsAwardOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">Award Rank &amp; Reward</h2>
            <p className="mt-0.5 text-[12px] text-sky-200/80">
              Updates member rank and credits reward in MongoDB.
            </p>

            {awardError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {awardError}
              </div>
            )}

            <form onSubmit={handleAwardSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11.5px] text-sky-200">Member *</label>
                <select
                  required
                  value={awardForm.memberId}
                  onChange={(e) => setAwardForm((p) => ({ ...p, memberId: e.target.value }))}
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="">Select Member</option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.memberCode}) — {m.leftPv}:{m.rightPv} PV
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Rank</label>
                  <select
                    value={awardForm.rankName}
                    onChange={(e) => {
                      const r = RANKS.find((x) => x.name === e.target.value)
                      setAwardForm((p) => ({
                        ...p,
                        rankName: e.target.value,
                        amount: r ? r.rewardAmount : p.amount,
                        note: r ? `${r.name} Rank Reward (${r.ratio} PV)` : p.note,
                      }))
                    }}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {RANKS.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} ({r.ratio})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Reward (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={awardForm.amount}
                    onChange={(e) => setAwardForm((p) => ({ ...p, amount: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Status</label>
                  <select
                    value={awardForm.status}
                    onChange={(e) => setAwardForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Note</label>
                  <input
                    type="text"
                    value={awardForm.note}
                    onChange={(e) => setAwardForm((p) => ({ ...p, note: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAwardOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAward}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {savingAward ? 'Saving...' : 'Award Reward'}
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
            <h3 className="text-[18px] font-semibold text-white">Rank Reward Details</h3>
            <p className="text-[12px] text-sky-200/80">
              {viewingItem.memberName} ({viewingItem.memberCode})
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/65 p-3">
                <p className="text-[11px] text-slate-400">Reward Amount</p>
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
              Edit Reward — {editingItem.memberName}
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
            <h3 className="text-[18px] font-semibold text-white">Delete Rank Reward?</h3>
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
