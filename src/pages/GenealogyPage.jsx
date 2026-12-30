import { useEffect, useMemo, useState } from 'react'
import MemberFullViewModal from '../components/common/MemberFullViewModal'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import { adminListCoursesApi } from '../services/courseService'
import {
  adminCreateMemberApi,
  adminDeleteMemberApi,
  adminListMembersApi,
  adminUpdateMemberApi,
} from '../services/memberService'

const PLACEMENT_OPTIONS = ['L1 - Left', 'L1 - Right', 'L2 - Left', 'L2 - Right']
const PACKAGE_OPTIONS = ['Basic', 'Standard', 'Premium']
const STATUS_OPTIONS = ['Active', 'Pending', 'Inactive', 'Blocked']

const EMPTY_MEMBER_FORM = {
  fullName: '',
  email: '',
  mobile: '',
  password: '',
  referralId: '',
  placement: 'L1 - Left',
  package: 'Standard',
  status: 'Active',
}

function getInitials(name) {
  return String(name || 'U')
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getPackageMeta(pkg) {
  if (pkg === 'Premium') return { price: '₹9,999', pv: '4 PV', levels: '15 Levels' }
  if (pkg === 'Standard') return { price: '₹4,999', pv: '2 PV', levels: '10 Levels' }
  return { price: '₹2,499', pv: '1 PV', levels: '7 Levels' }
}

function MemberAvatar({ member, sizeClass = 'h-12 w-12 text-[13px]' }) {
  if (member?.profileImage) {
    return (
      <img
        src={member.profileImage}
        alt={member.name || member.fullName}
        className={`${sizeClass} rounded-full border-2 border-[#fbbf24] object-cover shadow-[0_0_14px_rgba(251,191,36,0.4)]`}
      />
    )
  }
  return (
    <div
      className={`${sizeClass} flex items-center justify-center rounded-full border-2 border-[#fbbf24] bg-gradient-to-br from-[#1e40af] to-[#081c4f] font-semibold text-white shadow-[0_0_14px_rgba(251,191,36,0.4)]`}
    >
      {getInitials(member?.name || member?.fullName)}
    </div>
  )
}

function buildNetworkTree(members, focusMemberId) {
  const nodeMap = new Map()
  members.forEach((m) => {
    nodeMap.set(m._id, { ...m, children: [] })
  })

  const codeToId = new Map()
  members.forEach((m) => {
    if (m.memberCode) codeToId.set(m.memberCode.toUpperCase(), m._id)
    if (m.referralCode) codeToId.set(m.referralCode.toUpperCase(), m._id)
  })

  const topLevel = []
  nodeMap.forEach((node) => {
    const resolvedParentId =
      node.parentId && nodeMap.has(node.parentId)
        ? node.parentId
        : node.parentCode && codeToId.has(node.parentCode.toUpperCase())
          ? codeToId.get(node.parentCode.toUpperCase())
          : null

    if (resolvedParentId && resolvedParentId !== node._id) {
      nodeMap.get(resolvedParentId).children.push(node)
    } else {
      topLevel.push(node)
    }
  })

  // Sort children: Left placements first, then newest
  nodeMap.forEach((node) => {
    node.children.sort((a, b) => {
      const aLeft = String(a.placement || '').includes('Left') ? 0 : 1
      const bLeft = String(b.placement || '').includes('Left') ? 0 : 1
      if (aLeft !== bLeft) return aLeft - bLeft
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    })
  })

  if (focusMemberId && nodeMap.has(focusMemberId)) {
    return nodeMap.get(focusMemberId)
  }

  const totalLeftPv = members.reduce((s, m) => s + Number(m.leftPv || 0), 0)
  const totalRightPv = members.reduce((s, m) => s + Number(m.rightPv || 0), 0)
  const totalDirects = topLevel.length

  return {
    _id: 'SUPERADMIN_ROOT',
    id: 'NETGAIN-ROOT',
    memberCode: 'NETGAIN-ROOT',
    name: 'NetGain Network',
    fullName: 'NetGain Super Admin Root',
    package: 'Premium',
    rank: 'Founder Crown',
    status: 'Active',
    placement: 'Root',
    sponsor: 'System Root',
    leftPv: totalLeftPv,
    rightPv: totalRightPv,
    directs: totalDirects,
    isVirtualRoot: true,
    children: topLevel,
  }
}

function flattenTree(node, level = 0, visited = new Set()) {
  if (!node || visited.has(node._id)) return []
  visited.add(node._id)
  const list = node.isVirtualRoot ? [] : [{ ...node, level }]
  const nextLevel = node.isVirtualRoot ? 0 : level + 1
  if (Array.isArray(node.children)) {
    node.children.forEach((child) => {
      list.push(...flattenTree(child, nextLevel, visited))
    })
  }
  return list
}

export default function GenealogyPage() {
  const { session } = useAppData()
  const token = session?.token

  const [members, setMembers] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [viewMode, setViewMode] = useState('binary')
  const [focusMemberId, setFocusMemberId] = useState(null)
  const [search, setSearch] = useState('')
  const [packageFilter, setPackageFilter] = useState('All Packages')
  const [statusFilter, setStatusFilter] = useState('All Status')

  const [selectedUser, setSelectedUser] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingMember, setEditingMember] = useState(null)
  const [formState, setFormState] = useState(EMPTY_MEMBER_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [memberToDelete, setMemberToDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const [refreshing, setRefreshing] = useState(false)

  const syncNetwork = async (silent = false) => {
    if (!token) return
    if (!silent) setRefreshing(true)
    try {
      const [memberRes, courseRes] = await Promise.all([
        adminListMembersApi(token),
        adminListCoursesApi(token).catch(() => ({ courses: [] })),
      ])
      setMembers(memberRes.members || [])
      if (courseRes.courses?.length) {
        setCourses(courseRes.courses)
      }
    } catch (err) {
      if (!silent) {
        setFeedback({ type: 'error', text: err?.message || 'Failed to refresh network.' })
      }
    } finally {
      if (!silent) setRefreshing(false)
    }
  }

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([adminListMembersApi(token), adminListCoursesApi(token).catch(() => ({ courses: [] }))])
      .then(([memberRes, courseRes]) => {
        if (!active) return
        setMembers(memberRes.members || [])
        setCourses(courseRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load network members.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })

    const handleFocus = () => {
      adminListMembersApi(token)
        .then((res) => {
          if (active && res.members) setMembers(res.members)
        })
        .catch(() => {})
    }
    window.addEventListener('focus', handleFocus)
    const timer = window.setInterval(handleFocus, 15000)

    return () => {
      active = false
      window.removeEventListener('focus', handleFocus)
      window.clearInterval(timer)
    }
  }, [token])

  const rootNode = useMemo(
    () => buildNetworkTree(members, focusMemberId),
    [members, focusMemberId],
  )

  const flattenedList = useMemo(() => flattenTree(rootNode), [rootNode])

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase()
    return flattenedList.filter((m) => {
      const matchesSearch =
        !q ||
        (m.name || '').toLowerCase().includes(q) ||
        (m.memberCode || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q) ||
        (m.parentCode || '').toLowerCase().includes(q)
      const matchesPkg = packageFilter === 'All Packages' || m.package === packageFilter
      const matchesStatus = statusFilter === 'All Status' || m.status === statusFilter
      return matchesSearch && matchesPkg && matchesStatus
    })
  }, [flattenedList, search, packageFilter, statusFilter])

  const searchQuickMatches = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return members
      .filter(
        (m) =>
          (m.name || '').toLowerCase().includes(q) ||
          (m.memberCode || '').toLowerCase().includes(q) ||
          (m.email || '').toLowerCase().includes(q),
      )
      .slice(0, 6)
  }, [members, search])

  const stats = useMemo(() => {
    const total = members.length
    const active = members.filter((m) => m.status === 'Active').length
    const pendingOrBlocked = members.filter((m) => m.status !== 'Active').length
    const totalPv = members.reduce(
      (sum, m) => sum + Number(m.leftPv || 0) + Number(m.rightPv || 0),
      0,
    )
    return { total, active, pendingOrBlocked, totalPv }
  }, [members])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    const basic = published.filter((c) => c.package === 'Basic').length
    const standard = published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length
    const premium = published.length
    return { Basic: basic, Standard: standard, Premium: premium }
  }, [courses])

  const openAddModal = (defaultReferralId = '') => {
    setEditingMember(null)
    setFormError('')
    setFormState({ ...EMPTY_MEMBER_FORM, referralId: defaultReferralId })
    setIsFormOpen(true)
  }

  const openEditModal = (member, e) => {
    e?.stopPropagation()
    if (member.isVirtualRoot) return
    setEditingMember(member)
    setFormError('')
    setFormState({
      fullName: member.fullName || member.name || '',
      email: member.email || '',
      mobile: member.mobile || '',
      password: '',
      referralId: member.parentCode || '',
      placement: member.placement || 'L1 - Left',
      package: member.package || 'Standard',
      status: member.status || 'Active',
    })
    setIsFormOpen(true)
  }

  const handleSaveMember = async (e) => {
    e.preventDefault()
    if (!token) return
    setFormError('')
    if (!formState.fullName.trim() || !formState.mobile.trim()) {
      setFormError('Full name and mobile number are required.')
      return
    }
    if (!editingMember && !formState.email.trim()) {
      setFormError('Email address is required for new members.')
      return
    }

    setSaving(true)
    try {
      if (editingMember) {
        const res = await adminUpdateMemberApi(token, editingMember._id, {
          fullName: formState.fullName.trim(),
          mobile: formState.mobile.trim(),
          referralId: formState.referralId.trim(),
          placement: formState.placement,
          package: formState.package,
          status: formState.status,
        })
        setMembers((prev) =>
          prev.map((m) => (m._id === editingMember._id ? res.member : m)),
        )
        if (selectedUser?._id === editingMember._id) {
          setSelectedUser(res.member)
        }
        setFeedback({ type: 'success', text: res.message || 'Member updated.' })
      } else {
        const res = await adminCreateMemberApi(token, {
          fullName: formState.fullName.trim(),
          email: formState.email.trim(),
          mobile: formState.mobile.trim(),
          password: formState.password.trim() || 'member123',
          referralId: formState.referralId.trim(),
          placement: formState.placement,
          package: formState.package,
        })
        setMembers((prev) => [res.member, ...prev])
        setFeedback({ type: 'success', text: res.message || 'Member added to network.' })
      }
      setIsFormOpen(false)
      await syncNetwork(true)
    } catch (err) {
      setFormError(err?.message || 'Failed to save member.')
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !memberToDelete) return
    setBusyId(memberToDelete._id)
    try {
      const res = await adminDeleteMemberApi(token, memberToDelete._id)
      setMembers((prev) =>
        prev
          .filter((m) => m._id !== memberToDelete._id)
          .map((m) =>
            m.parentId === memberToDelete._id
              ? { ...m, parentId: null, parentCode: '', sponsor: 'Direct (No Sponsor)' }
              : m,
          ),
      )
      if (focusMemberId === memberToDelete._id) {
        setFocusMemberId(null)
      }
      if (selectedUser?._id === memberToDelete._id) {
        setSelectedUser(null)
      }
      setFeedback({ type: 'success', text: res.message || 'Member deleted.' })
      setMemberToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleDownload = () => {
    const rows = flattenedList.map((n) => [
      n.memberCode || n.id,
      `"${(n.name || '').replace(/"/g, '""')}"`,
      `Level ${n.level}`,
      n.parentCode || 'ROOT',
      n.placement || 'L1 - Left',
      n.package || 'Standard',
      n.leftPv || 0,
      n.rightPv || 0,
      n.status || 'Active',
    ])
    const csv = [
      ['Member Code', 'Name', 'Level', 'Sponsor Code', 'Placement', 'Package', 'Left PV', 'Right PV', 'Status'],
      ...rows,
    ]
      .map((r) => r.join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `netgain-genealogy-${rootNode.memberCode || 'network'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFocusTree = (member) => {
    if (!member || member.isVirtualRoot) return
    setFocusMemberId(member._id)
    setViewMode('binary')
    setSelectedUser(null)
  }

  const visibleChildren = useMemo(() => {
    if (!rootNode?.children) return []
    return rootNode.children.slice(0, 12)
  }, [rootNode])

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
              Genealogy Network
            </h1>
            {focusMemberId && (
              <button
                type="button"
                onClick={() => setFocusMemberId(null)}
                className="cursor-pointer rounded-lg border border-sky-400/35 bg-sky-400/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 transition hover:bg-sky-400/25"
              >
                ← Back to Root
              </button>
            )}
          </div>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Live MongoDB member binary & referral hierarchy • View, Edit, Focus, or Delete any member
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => syncNetwork(false)}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[12.5px] font-medium text-sky-200 transition hover:bg-[#0d2a73]/80 disabled:opacity-50"
          >
            <span>{refreshing ? 'Syncing...' : 'Sync Tree'}</span>
          </button>

          <button
            type="button"
            onClick={() => openAddModal(rootNode && !rootNode.isVirtualRoot ? rootNode.memberCode : '')}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-3.5 py-2 text-[12.5px] font-medium text-emerald-200 transition hover:bg-emerald-500/30"
          >
            <span>+ Add Member</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('binary')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-medium transition ${
              viewMode === 'binary'
                ? 'border border-sky-300/60 bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] text-white shadow-[0_0_18px_rgba(14,165,233,0.4)]'
                : 'border border-sky-400/35 bg-[#081c4f]/80 text-slate-200 hover:bg-[#0d2a73]/80'
            }`}
          >
            <span>Tree View</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-medium transition ${
              viewMode === 'list'
                ? 'border border-sky-300/60 bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] text-white shadow-[0_0_18px_rgba(14,165,233,0.4)]'
                : 'border border-sky-400/35 bg-[#081c4f]/80 text-slate-200 hover:bg-[#0d2a73]/80'
            }`}
          >
            <span>List View</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={flattenedList.length === 0}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105 disabled:opacity-50"
          >
            <span>Export CSV</span>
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

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-2.5 h-7 w-16" />
            </div>
          ))
        ) : (
          <>
            <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4">
              <p className="text-[11.5px] font-medium text-sky-200/75">Total Network Members</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-white">{stats.total}</p>
            </div>
            <div className="rounded-2xl border border-emerald-400/35 bg-[#061742]/80 p-4">
              <p className="text-[11.5px] font-medium text-emerald-200/80">Active Members</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-300">{stats.active}</p>
            </div>
            <div className="rounded-2xl border border-amber-400/35 bg-[#061742]/80 p-4">
              <p className="text-[11.5px] font-medium text-amber-200/80">Total Network PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#fbbf24]">{stats.totalPv} PV</p>
            </div>
            <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4">
              <p className="text-[11.5px] font-medium text-sky-200/80">Pending / Inactive</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-sky-200">{stats.pendingOrBlocked}</p>
            </div>
          </>
        )}
      </section>

      {/* Search & Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3.5 backdrop-blur-md">
        <div className="relative min-w-[220px] flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member by name, ID (NGA...), email, or sponsor..."
            className="w-full rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/65 focus:border-amber-400 focus:outline-none"
          />
        </div>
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
      </section>

      {/* Quick Jump Pills when Searching in Binary View */}
      {viewMode === 'binary' && searchQuickMatches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-400/25 bg-[#061742]/70 px-3.5 py-2.5 text-[12px]">
          <span className="text-sky-200/80">Quick Focus:</span>
          {searchQuickMatches.map((m) => (
            <button
              key={m._id}
              type="button"
              onClick={() => handleFocusTree(m)}
              className="cursor-pointer rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-[11.5px] font-medium text-[#fde047] transition hover:bg-amber-400/25"
            >
              {m.name} ({m.memberCode})
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-8">
          <div className="flex flex-col items-center space-y-5">
            <Skeleton className="h-28 w-48 rounded-2xl" />
            <div className="grid w-full max-w-2xl grid-cols-2 gap-6">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-10 text-center">
          <p className="text-[14px] text-slate-200">No members in MongoDB yet.</p>
          <button
            type="button"
            onClick={() => openAddModal('')}
            className="mt-3 cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233]"
          >
            + Add First Network Member
          </button>
        </div>
      ) : viewMode === 'binary' ? (
        /* Dynamic Tree View */
        <div className="relative overflow-hidden rounded-2xl border border-sky-400/35 bg-gradient-to-b from-[#061847]/90 via-[#041133]/95 to-[#02091f] px-3 py-6 shadow-[0_0_32px_rgba(37,99,235,0.2)] sm:px-5 sm:py-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(56,189,248,0.16),transparent_60%)]" />

          <div className="relative z-10 mx-auto flex w-full max-w-[1060px] flex-col items-center">
            {/* Level 0: Root Node */}
            <div className="relative flex flex-col items-center">
              <svg
                className="-mb-1.5 h-6 w-6 text-[#fbbf24] drop-shadow-[0_0_10px_rgba(251,191,36,0.75)] sm:h-7 sm:w-7"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="m2 6 5 4 5-6 5 6 5-4-2 12H4L2 6Z" />
              </svg>

              <div
                onClick={() => !rootNode.isVirtualRoot && setSelectedUser(rootNode)}
                className={`group relative flex w-[210px] flex-col items-center rounded-2xl border border-[#fbbf24]/75 bg-gradient-to-b from-[#0c2766]/90 to-[#041133]/95 px-4 pb-3.5 pt-8 text-center shadow-[0_0_26px_rgba(251,191,36,0.25)] transition sm:w-[240px] ${
                  rootNode.isVirtualRoot ? '' : 'cursor-pointer hover:-translate-y-0.5 hover:border-[#fde047]'
                }`}
              >
                <div className="absolute -top-6">
                  <MemberAvatar member={rootNode} sizeClass="h-12 w-12 text-[13px] sm:h-14 sm:w-14 sm:text-[15px]" />
                </div>
                <p className="w-full truncate text-[14px] font-semibold text-white sm:text-[15px]">
                  {rootNode.name}
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-sky-200/80">
                  ID: {rootNode.memberCode || rootNode.id}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                  <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[#fbbf24]">
                    {rootNode.package} ({courseCountsByTier[rootNode.package] ?? 0} Courses)
                  </span>
                </div>
                <p className="mt-1.5 text-[11.5px] font-medium tabular-nums text-sky-200/90">
                  L: {rootNode.leftPv || 0} PV • R: {rootNode.rightPv || 0} PV
                </p>

                {!rootNode.isVirtualRoot && (
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => openEditModal(rootNode, e)}
                      className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-0.5 text-[10.5px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        openAddModal(rootNode.memberCode)
                      }}
                      className="cursor-pointer rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-medium text-emerald-300 hover:bg-emerald-500/25"
                    >
                      + Referral
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Level 1 Children */}
            {visibleChildren.length === 0 ? (
              <>
                <div className="h-6 w-0.5 bg-gradient-to-b from-[#fbbf24]/70 to-sky-400/40" />
                <div className="rounded-2xl border border-dashed border-sky-400/35 bg-[#081c4f]/55 px-6 py-4 text-center">
                  <p className="text-[12.5px] font-medium text-sky-200">
                    No referrals under <span className="text-[#fbbf24]">{rootNode.memberCode}</span> yet.
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-300/75">
                    Any member registering with Referral ID <strong className="text-white">{rootNode.memberCode}</strong> will automatically appear here.
                  </p>
                  {!rootNode.isVirtualRoot && (
                    <button
                      type="button"
                      onClick={() => openAddModal(rootNode.memberCode)}
                      className="mt-2.5 cursor-pointer rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-[11.5px] font-medium text-emerald-200 hover:bg-emerald-500/30"
                    >
                      + Add Referral Under {rootNode.memberCode}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="h-6 w-0.5 bg-gradient-to-b from-[#fbbf24] to-[#fbbf24]/70 shadow-[0_0_8px_#fbbf24]" />
                {visibleChildren.length > 1 && (
                  <div className="relative hidden h-4 w-[66%] sm:block">
                    <div className="absolute inset-x-0 top-0 h-0.5 bg-[#fbbf24]/75 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
                    <div className="absolute left-0 top-0 h-4 w-0.5 bg-[#fbbf24]/75" />
                    <div className="absolute right-0 top-0 h-4 w-0.5 bg-[#fbbf24]/75" />
                  </div>
                )}

                <div
                  className={`mt-2 grid w-full gap-4 ${
                    visibleChildren.length === 1
                      ? 'max-w-[260px] grid-cols-1'
                      : visibleChildren.length === 2
                        ? 'max-w-[640px] grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  {visibleChildren.map((child) => (
                    <div key={child._id} className="flex flex-col items-center">
                      <div
                        onClick={() => setSelectedUser(child)}
                        className="group relative mt-5 flex w-full max-w-[240px] cursor-pointer flex-col items-center rounded-2xl border border-[#fbbf24]/60 bg-gradient-to-b from-[#0b235c]/90 to-[#041030]/95 px-3.5 pb-3 pt-7 text-center shadow-[0_0_20px_rgba(251,191,36,0.18)] transition hover:-translate-y-0.5 hover:border-[#fde047]"
                      >
                        <div className="absolute -top-5">
                          <MemberAvatar member={child} sizeClass="h-11 w-11 text-[12px]" />
                        </div>
                        <p className="w-full truncate text-[13.5px] font-semibold text-white group-hover:text-[#fde047]">
                          {child.name}
                        </p>
                        <p className="mt-0.5 text-[10.5px] tabular-nums text-sky-200/80">
                          {child.memberCode} • {child.placement || 'L1 - Left'}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px]">
                          <span className="rounded-full border border-sky-400/35 bg-sky-400/15 px-2 py-0.5 text-sky-200">
                            {child.package}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 ${
                              child.status === 'Active'
                                ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                                : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {child.status}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleFocusTree(child)
                            }}
                            className="cursor-pointer rounded-md border border-sky-400/40 bg-sky-400/15 px-2 py-0.5 text-[10.5px] font-medium text-sky-200 hover:bg-sky-400/25"
                          >
                            Focus ({child.children?.length || 0})
                          </button>
                          <button
                            type="button"
                            onClick={(e) => openEditModal(child, e)}
                            className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-0.5 text-[10.5px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setMemberToDelete(child)
                            }}
                            className="cursor-pointer rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-[10.5px] font-medium text-rose-200 hover:bg-rose-500/25"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {/* Level 2 Leaf Nodes */}
                      {child.children && child.children.length > 0 && (
                        <>
                          <div className="h-4 w-0.5 bg-[#fbbf24]/65" />
                          <div className="mt-1 flex flex-wrap justify-center gap-2.5">
                            {child.children.slice(0, 4).map((leaf) => (
                              <button
                                key={leaf._id}
                                type="button"
                                onClick={() => setSelectedUser(leaf)}
                                title={`${leaf.name} (${leaf.memberCode})`}
                                className="group flex w-16 cursor-pointer flex-col items-center text-center"
                              >
                                <MemberAvatar member={leaf} sizeClass="h-10 w-10 text-[10.5px]" />
                                <span className="mt-1 w-full truncate text-[10px] font-medium text-slate-200 group-hover:text-[#fde047]">
                                  {leaf.name.split(' ')[0]}
                                </span>
                                <span className="text-[9px] text-sky-300/75">{leaf.memberCode}</span>
                              </button>
                            ))}
                            {child.children.length > 4 && (
                              <button
                                type="button"
                                onClick={() => handleFocusTree(child)}
                                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-sky-400/45 bg-sky-400/15 text-[11px] font-semibold text-sky-200 hover:bg-sky-400/25"
                              >
                                +{child.children.length - 4}
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {rootNode.children.length > 12 && (
                  <p className="mt-5 text-[12px] text-sky-200/80">
                    Showing first 12 direct branches. Switch to{' '}
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className="cursor-pointer font-semibold text-[#fbbf24] underline"
                    >
                      List View
                    </button>{' '}
                    to inspect all {rootNode.children.length} direct members.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        /* Dynamic List View */
        <div className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                  <th className="px-3 py-3">Member</th>
                  <th className="px-2.5 py-3">Level</th>
                  <th className="px-2.5 py-3">Sponsor</th>
                  <th className="px-2.5 py-3">Placement</th>
                  <th className="px-2.5 py-3">Package</th>
                  <th className="px-2.5 py-3">PV (L/R)</th>
                  <th className="px-2.5 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-300">
                      No members match your search or filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => {
                    const pkgMeta = getPackageMeta(item.package)
                    return (
                      <tr key={item._id} className="transition hover:bg-sky-400/10">
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="shrink-0">
                              <MemberAvatar member={item} sizeClass="h-8 w-8 text-[10.5px]" />
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[140px] truncate font-medium text-white">{item.name}</p>
                              <p className="text-[10.5px] tabular-nums text-sky-300/80">
                                {item.memberCode}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">
                          Level {item.level}
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-200">
                          <span className="block max-w-[130px] truncate text-[12px]">
                            {item.sponsor || 'Direct'}
                          </span>
                          {item.parentCode && (
                            <span className="text-[10px] text-sky-300/75">{item.parentCode}</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap text-sky-200">
                          {item.placement || 'L1 - Left'}
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap">
                          <span className="font-medium text-amber-300">{item.package}</span>
                          <span className="block text-[10.5px] text-slate-300/80">
                            {pkgMeta.price} • {courseCountsByTier[item.package] ?? 0} Courses
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap font-medium tabular-nums text-white">
                          {item.leftPv || 0} / {item.rightPv || 0}
                        </td>
                        <td className="px-2.5 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                              item.status === 'Active'
                                ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                                : item.status === 'Pending'
                                  ? 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                                  : 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedUser(item)
                              }}
                              className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleFocusTree(item)
                              }}
                              className="cursor-pointer rounded-md border border-indigo-400/35 bg-indigo-500/15 px-2 py-1 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25"
                            >
                              Tree
                            </button>
                            <button
                              type="button"
                              onClick={(e) => openEditModal(item, e)}
                              className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setMemberToDelete(item)
                              }}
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
        </div>
      )}

      {/* User Full View Modal */}
      <MemberFullViewModal
        member={selectedUser}
        onClose={() => setSelectedUser(null)}
        onFocusTree={selectedUser && !selectedUser.isVirtualRoot ? handleFocusTree : undefined}
      />

      {/* Add / Edit Member Modal */}
      {isFormOpen && (
        <div
          onClick={() => setIsFormOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[490px] overflow-y-auto rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              {editingMember ? `Edit ${editingMember.name} (${editingMember.memberCode})` : 'Add Network Member'}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-sky-200/80">
              Updates sponsor link, binary placement, and PDF course tier in MongoDB.
            </p>

            {formError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveMember} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={formState.fullName}
                onChange={(e) => setFormState((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Full Name *"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />

              {!editingMember && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="email"
                    required
                    value={formState.email}
                    onChange={(e) => setFormState((p) => ({ ...p, email: e.target.value }))}
                    placeholder="Email Address *"
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                  />
                  <input
                    type="password"
                    value={formState.password}
                    onChange={(e) => setFormState((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Password (default: member123)"
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="tel"
                  required
                  value={formState.mobile}
                  onChange={(e) => setFormState((p) => ({ ...p, mobile: e.target.value }))}
                  placeholder="Mobile Number *"
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={formState.referralId}
                  onChange={(e) => setFormState((p) => ({ ...p, referralId: e.target.value.toUpperCase() }))}
                  placeholder="Sponsor ID (e.g. NGA001)"
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] uppercase text-white placeholder:normal-case placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <select
                  value={formState.placement}
                  onChange={(e) => setFormState((p) => ({ ...p, placement: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  {PLACEMENT_OPTIONS.map((pl) => (
                    <option key={pl} value={pl}>
                      {pl}
                    </option>
                  ))}
                </select>

                <select
                  value={formState.package}
                  onChange={(e) => setFormState((p) => ({ ...p, package: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  {PACKAGE_OPTIONS.map((pkg) => (
                    <option key={pkg} value={pkg}>
                      {pkg} ({courseCountsByTier[pkg]} Courses)
                    </option>
                  ))}
                </select>

                <select
                  value={formState.status}
                  onChange={(e) => setFormState((p) => ({ ...p, status: e.target.value }))}
                  disabled={!editingMember}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none disabled:opacity-60"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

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
                  {saving ? 'Saving...' : editingMember ? 'Save Changes' : 'Create Member'}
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
