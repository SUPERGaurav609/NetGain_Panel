import { useEffect, useMemo, useState } from 'react'
import MemberFullViewModal from '../components/common/MemberFullViewModal'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import { adminListCoursesApi } from '../services/courseService'
import {
  adminDeleteMemberApi,
  adminListMembersApi,
  adminUpdateMemberApi,
} from '../services/memberService'

const PACKAGE_META = {
  Basic: { price: 2499, pv: 1, dailyCap: 2499, levels: 7 },
  Standard: { price: 4999, pv: 2, dailyCap: 4999, levels: 10 },
  Premium: { price: 9999, pv: 4, dailyCap: 9999, levels: 15 },
}

const PACKAGE_OPTIONS = ['Basic', 'Standard', 'Premium']
const STATUS_OPTIONS = ['Active', 'Pending', 'Inactive', 'Blocked']

function getInitials(name) {
  return String(name || 'U')
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getCarryForwardText(leftPv, rightPv) {
  const diff = Number(leftPv || 0) - Number(rightPv || 0)
  if (diff > 0) return `${diff} PV (Left)`
  if (diff < 0) return `${Math.abs(diff)} PV (Right)`
  return '0 PV (Balanced)'
}

export default function TeamBusinessPage() {
  const { session } = useAppData()
  const token = session?.token

  const [members, setMembers] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [search, setSearch] = useState('')
  const [packageFilter, setPackageFilter] = useState('All Packages')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [refreshing, setRefreshing] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const [selectedMember, setSelectedMember] = useState(null)
  const [editingMember, setEditingMember] = useState(null)
  const [editForm, setEditForm] = useState({
    leftPv: 0,
    rightPv: 0,
    package: 'Standard',
    status: 'Active',
  })
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState('')

  const [memberToDelete, setMemberToDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const syncData = async (silent = false) => {
    if (!token) return
    if (!silent) setRefreshing(true)
    try {
      const [memberRes, courseRes] = await Promise.all([
        adminListMembersApi(token),
        adminListCoursesApi(token).catch(() => ({ courses: [] })),
      ])
      setMembers(memberRes.members || [])
      if (courseRes.courses?.length) setCourses(courseRes.courses)
    } catch (err) {
      if (!silent) {
        setFeedback({ type: 'error', text: err?.message || 'Failed to sync team business data.' })
      }
    } finally {
      if (!silent) setRefreshing(false)
    }
  }

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminListMembersApi(token),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([memberRes, courseRes]) => {
        if (!active) return
        setMembers(memberRes.members || [])
        setCourses(courseRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load team business data.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const kpis = useMemo(() => {
    const totalLeftPv = members.reduce((sum, m) => sum + Number(m.leftPv || 0), 0)
    const totalRightPv = members.reduce((sum, m) => sum + Number(m.rightPv || 0), 0)
    const matchedPairs = members.reduce(
      (sum, m) => sum + Math.min(Number(m.leftPv || 0), Number(m.rightPv || 0)),
      0,
    )
    const totalBusinessVolume = members.reduce(
      (sum, m) => sum + (PACKAGE_META[m.package]?.price || 2499),
      0,
    )
    const leftPct =
      totalLeftPv + totalRightPv > 0
        ? Math.round((totalLeftPv / (totalLeftPv + totalRightPv)) * 100)
        : 50
    return {
      totalLeftPv,
      totalRightPv,
      matchedPairs,
      carryForward: getCarryForwardText(totalLeftPv, totalRightPv),
      totalBusinessVolume,
      leftPct,
      rightPct: 100 - leftPct,
    }
  }, [members])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return members.filter((m) => {
      const matchesSearch =
        !q ||
        (m.name || '').toLowerCase().includes(q) ||
        (m.memberCode || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q)
      const matchesPkg = packageFilter === 'All Packages' || m.package === packageFilter
      const matchesStatus = statusFilter === 'All Status' || m.status === statusFilter
      return matchesSearch && matchesPkg && matchesStatus
    })
  }, [members, search, packageFilter, statusFilter])

  const openEditModal = (member) => {
    setEditingMember(member)
    setEditError('')
    setEditForm({
      leftPv: Number(member.leftPv || 0),
      rightPv: Number(member.rightPv || 0),
      package: member.package || 'Standard',
      status: member.status || 'Active',
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!token || !editingMember) return
    setEditError('')
    setSaving(true)
    try {
      const res = await adminUpdateMemberApi(token, editingMember._id, {
        leftPv: Math.max(0, Number(editForm.leftPv || 0)),
        rightPv: Math.max(0, Number(editForm.rightPv || 0)),
        package: editForm.package,
        status: editForm.status,
      })
      setMembers((prev) =>
        prev.map((m) => (m._id === editingMember._id ? res.member : m)),
      )
      if (selectedMember?._id === editingMember._id) {
        setSelectedMember(res.member)
      }
      setFeedback({ type: 'success', text: res.message || 'Member PV & package updated.' })
      setEditingMember(null)
    } catch (err) {
      setEditError(err?.message || 'Failed to update member business.')
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !memberToDelete) return
    setBusyId(memberToDelete._id)
    try {
      const res = await adminDeleteMemberApi(token, memberToDelete._id)
      setMembers((prev) => prev.filter((m) => m._id !== memberToDelete._id))
      if (selectedMember?._id === memberToDelete._id) {
        setSelectedMember(null)
      }
      setFeedback({ type: 'success', text: res.message || 'Member deleted.' })
      setMemberToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleExportCsv = () => {
    const rows = filtered.map((m) => {
      const meta = PACKAGE_META[m.package] || PACKAGE_META.Standard
      const left = Number(m.leftPv || 0)
      const right = Number(m.rightPv || 0)
      const matched = Math.min(left, right)
      return [
        m.memberCode,
        `"${(m.name || '').replace(/"/g, '""')}"`,
        m.package,
        meta.price,
        left,
        right,
        matched,
        getCarryForwardText(left, right),
        `₹${meta.dailyCap}`,
        m.status,
      ]
    })
    const csv = [
      ['Member ID', 'Name', 'Package', 'Package Value', 'Left PV', 'Right PV', 'Matched PV', 'Carry Forward', 'Daily Capping', 'Status'],
      ...rows,
    ]
      .map((r) => r.join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'netgain-team-business-pv.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Team Business &amp; PV Ledger
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Live MongoDB Left vs Right PV volume, matched pairs, PDF package tiers, and capping logs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => syncData(false)}
            className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] font-medium text-sky-200 transition hover:bg-[#0d2a73]/80 disabled:opacity-50"
          >
            {refreshing ? 'Syncing...' : 'Sync PV'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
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

      {/* 4 Live PV KPIs */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="mt-2.5 h-7 w-24" />
            </div>
          ))
        ) : (
          <>
            <div className="rounded-2xl border border-sky-400/50 bg-gradient-to-br from-[#0e3a99]/60 to-[#041238]/90 p-4">
              <p className="text-[12px] text-sky-200/85">Total Left PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-white">
                {kpis.totalLeftPv.toLocaleString('en-IN')} PV
              </p>
            </div>
            <div className="rounded-2xl border border-amber-400/55 bg-gradient-to-br from-[#784d0e]/55 to-[#171109]/90 p-4">
              <p className="text-[12px] text-amber-100/85">Total Right PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-white">
                {kpis.totalRightPv.toLocaleString('en-IN')} PV
              </p>
            </div>
            <div className="rounded-2xl border border-sky-400/50 bg-gradient-to-br from-[#0e3a99]/60 to-[#041238]/90 p-4">
              <p className="text-[12px] text-sky-200/85">Total Matched PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-400">
                {kpis.matchedPairs.toLocaleString('en-IN')} Pairs
              </p>
            </div>
            <div className="rounded-2xl border border-amber-400/55 bg-gradient-to-br from-[#784d0e]/55 to-[#171109]/90 p-4">
              <p className="text-[12px] text-amber-100/85">Net Carry Forward PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#fbbf24]">
                {kpis.carryForward}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Left vs Right PV Balance + Package Volume Strip */}
      {!loading && (
        <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4 lg:col-span-2">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-sky-200">
                Left Leg ({kpis.leftPct}% • {kpis.totalLeftPv} PV)
              </span>
              <span className="font-medium text-amber-300">
                Right Leg ({kpis.rightPct}% • {kpis.totalRightPv} PV)
              </span>
            </div>
            <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-[#081c4f]">
              <div
                style={{ width: `${kpis.leftPct}%` }}
                className="bg-gradient-to-r from-[#0ea5e9] to-[#38bdf8] transition-all duration-300"
              />
              <div
                style={{ width: `${kpis.rightPct}%` }}
                className="bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] transition-all duration-300"
              />
            </div>
            <p className="mt-2 text-[11.5px] text-slate-300/80">
              Total Active Package Volume:{' '}
              <strong className="text-white">
                ₹{kpis.totalBusinessVolume.toLocaleString('en-IN')}
              </strong>{' '}
              across {members.length} members
            </p>
          </div>

          <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4">
            <p className="text-[12px] font-medium text-sky-200/85">PDF Course &amp; Tier Mix</p>
            <div className="mt-2 space-y-1 text-[12px]">
              {PACKAGE_OPTIONS.map((pkg) => {
                const count = members.filter((m) => m.package === pkg).length
                return (
                  <div key={pkg} className="flex items-center justify-between">
                    <span className="text-slate-200">
                      {pkg} ({courseCountsByTier[pkg]} Courses • {PACKAGE_META[pkg].pv} PV)
                    </span>
                    <span className="font-semibold tabular-nums text-[#fbbf24]">{count}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 backdrop-blur-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search member by name, ID (NGA...), or email..."
          className="min-w-[220px] flex-1 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
        />
        <select
          value={packageFilter}
          onChange={(e) => setPackageFilter(e.target.value)}
          className="rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
        >
          <option value="All Packages">All Course Plans</option>
          {PACKAGE_OPTIONS.map((pkg) => (
            <option key={pkg} value={pkg}>
              {pkg} ({courseCountsByTier[pkg]} Courses)
            </option>
          ))}
        </select>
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

      {/* Matching Ledger Table */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Member</th>
                <th className="px-2.5 py-3">Course Plan</th>
                <th className="px-2.5 py-3">Left PV</th>
                <th className="px-2.5 py-3">Right PV</th>
                <th className="px-2.5 py-3">Matched</th>
                <th className="px-2.5 py-3">Carry Forward</th>
                <th className="px-2.5 py-3">Daily Cap</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={9} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-300">
                    No members match your search or filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const meta = PACKAGE_META[m.package] || PACKAGE_META.Standard
                  const left = Number(m.leftPv || 0)
                  const right = Number(m.rightPv || 0)
                  const matched = Math.min(left, right)
                  return (
                    <tr key={m._id} className="transition hover:bg-sky-400/10">
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          {m.profileImage ? (
                            <img
                              src={m.profileImage}
                              alt={m.name}
                              className="h-8 w-8 shrink-0 rounded-full border border-amber-400/60 object-cover"
                            />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-400/60 bg-[#081c4f] text-[10.5px] font-semibold text-white">
                              {getInitials(m.name)}
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-white">{m.name}</p>
                            <p className="text-[10.5px] tabular-nums text-sky-300/80">
                              {m.memberCode}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span className="font-medium text-amber-300">{m.package}</span>
                        <span className="block text-[10.5px] text-slate-300/80">
                          ₹{meta.price.toLocaleString('en-IN')} • {courseCountsByTier[m.package] ?? 0} Courses
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-sky-300">
                        {left} PV
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-amber-300">
                        {right} PV
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap font-semibold tabular-nums text-emerald-400">
                        {matched}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">
                        {getCarryForwardText(left, right)}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-300">
                        ₹{meta.dailyCap.toLocaleString('en-IN')}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                            m.status === 'Active'
                              ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                              : m.status === 'Pending'
                                ? 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                                : 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedMember(m)}
                            className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setMemberToDelete(m)}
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

      {/* Member Full View Modal */}
      <MemberFullViewModal
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />

      {/* Edit PV & Package Modal */}
      {editingMember && (
        <div
          onClick={() => setEditingMember(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              Edit Business PV — {editingMember.name}
            </h2>
            <p className="mt-0.5 text-[12px] text-sky-200/80">
              {editingMember.memberCode} • Saved directly to MongoDB
            </p>

            {editError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Left PV</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.leftPv}
                    onChange={(e) => setEditForm((p) => ({ ...p, leftPv: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Right PV</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.rightPv}
                    onChange={(e) => setEditForm((p) => ({ ...p, rightPv: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Package Tier</label>
                  <select
                    value={editForm.package}
                    onChange={(e) => setEditForm((p) => ({ ...p, package: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                  >
                    {PACKAGE_OPTIONS.map((pkg) => (
                      <option key={pkg} value={pkg}>
                        {pkg} ({courseCountsByTier[pkg]} Courses)
                      </option>
                    ))}
                  </select>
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

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200 hover:bg-[#0d2a73]/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] transition hover:brightness-105 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {memberToDelete && (
        <div
          onClick={() => setMemberToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Member?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Permanently delete <strong className="text-white">{memberToDelete.name}</strong> ({memberToDelete.memberCode}) from MongoDB?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === memberToDelete._id}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === memberToDelete._id ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
