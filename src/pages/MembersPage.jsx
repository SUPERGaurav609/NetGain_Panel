import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MemberFullViewModal from '../components/common/MemberFullViewModal'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'

const PAGE_SIZE = 10

function StatIcon({ id, theme }) {
  const color =
    theme === 'gold'
      ? 'text-[#fbbf24]'
      : theme === 'rose'
        ? 'text-rose-400'
        : 'text-[#38bdf8]'
  const cls = `h-6 w-6 ${color} drop-shadow-[0_0_8px_currentColor]`

  if (id === 'new') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
        <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2Z" />
      </svg>
    )
  }

  return (
    <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-3.87 0-7 2.02-7 4.5V20h14v-1.5c0-2.48-3.13-4.5-7-4.5Z" />
    </svg>
  )
}

function getPackageClass(pkg) {
  if (pkg === 'Premium') return 'text-[#fbbf24] font-medium'
  if (pkg === 'Basic') return 'text-sky-300 font-medium'
  return 'text-slate-100 font-medium'
}

function getStatusBadge(status) {
  if (status === 'Active') {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
  }
  if (status === 'Pending') {
    return 'bg-amber-500/20 text-amber-300 border-amber-400/40'
  }
  return 'bg-rose-500/20 text-rose-300 border-rose-400/40'
}

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function parseCsvLines(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) return []

  const splitRow = (line) => {
    const result = []
    let cur = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"'
          i += 1
        } else {
          inQuotes = !inQuotes
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(cur.trim())
        cur = ''
      } else {
        cur += ch
      }
    }
    result.push(cur.trim())
    return result
  }

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, ''))
  return lines.slice(1).map((line) => {
    const cols = splitRow(line)
    const row = {}
    headers.forEach((h, idx) => {
      row[h] = cols[idx] || ''
    })
    return row
  })
}

export default function MembersPage() {
  const navigate = useNavigate()
  const {
    members,
    membersLoading,
    fetchAdminMembers,
    addMemberByAdmin,
    updateMember,
    impersonateMember,
    deleteMemberByAdmin,
  } = useAppData()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [packageFilter, setPackageFilter] = useState('All Packages')
  const [onlyThisMonth, setOnlyThisMonth] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)
  const [modalInitialTab, setModalInitialTab] = useState('overview')
  const [memberToDelete, setMemberToDelete] = useState(null)

  const [busyId, setBusyId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const [newMember, setNewMember] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    package: 'Standard',
    referralId: '',
    placement: 'L1 - Left',
  })
  const [addLoading, setAddLoading] = useState(false)
  const [addError, setAddError] = useState('')

  const [importRows, setImportRows] = useState([])
  const [importFileName, setImportFileName] = useState('')
  const [importLoading, setImportLoading] = useState(false)
  const [importSummary, setImportSummary] = useState(null)

  useEffect(() => {
    fetchAdminMembers().catch(() => {})
  }, [fetchAdminMembers])

  const memberStats = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    const total = members.length
    const active = members.filter((m) => m.status === 'Active').length
    const inactive = members.filter((m) => m.status !== 'Active').length
    const newThisMonth = members.filter((m) => {
      if (!m.createdAt) return false
      const d = new Date(m.createdAt)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    }).length

    return [
      { id: 'total', label: 'Total Members', value: total.toLocaleString('en-IN'), theme: 'blue' },
      { id: 'active', label: 'Active Members', value: active.toLocaleString('en-IN'), theme: 'gold' },
      { id: 'inactive', label: 'Inactive / Pending', value: inactive.toLocaleString('en-IN'), theme: 'rose' },
      { id: 'new', label: 'New This Month', value: newThisMonth.toLocaleString('en-IN'), theme: 'blue' },
    ]
  }, [members])

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase()
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    return members.filter((m) => {
      const matchesSearch =
        !query ||
        (m.name || '').toLowerCase().includes(query) ||
        (m.id || '').toLowerCase().includes(query) ||
        (m.email || '').toLowerCase().includes(query) ||
        (m.mobile || '').toLowerCase().includes(query) ||
        (m.sponsor || '').toLowerCase().includes(query) ||
        (m.parentCode || '').toLowerCase().includes(query)

      const matchesStatus =
        statusFilter === 'All Status'
          ? true
          : statusFilter === 'Non-Active'
            ? m.status !== 'Active'
            : m.status === statusFilter

      const matchesPkg =
        packageFilter === 'All Packages' || m.package === packageFilter

      const matchesMonth = !onlyThisMonth
        ? true
        : Boolean(
            m.createdAt &&
              new Date(m.createdAt).getMonth() === currentMonth &&
              new Date(m.createdAt).getFullYear() === currentYear,
          )

      return matchesSearch && matchesStatus && matchesPkg && matchesMonth
    })
  }, [members, search, statusFilter, packageFilter, onlyThisMonth])

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredMembers.slice(start, start + PAGE_SIZE)
  }, [filteredMembers, safePage])

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const start = Math.max(1, Math.min(safePage - 1, totalPages - 2))
    return [start, start + 1, start + 2].filter((p) => p <= totalPages)
  }, [totalPages, safePage])

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'All Status' ||
    packageFilter !== 'All Packages' ||
    onlyThisMonth

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('All Status')
    setPackageFilter('All Packages')
    setOnlyThisMonth(false)
    setCurrentPage(1)
  }

  const handleStatClick = (statId) => {
    setCurrentPage(1)
    if (statId === 'total') {
      setStatusFilter('All Status')
      setOnlyThisMonth(false)
    } else if (statId === 'active') {
      setStatusFilter('Active')
      setOnlyThisMonth(false)
    } else if (statId === 'inactive') {
      setStatusFilter('Non-Active')
      setOnlyThisMonth(false)
    } else if (statId === 'new') {
      setStatusFilter('All Status')
      setOnlyThisMonth((prev) => !prev)
    }
  }

  const handleLoginAsMember = async (memberDbId) => {
    setBusyId(memberDbId)
    setFeedback(null)
    try {
      await impersonateMember(memberDbId)
      navigate('/member/dashboard')
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to login to member panel.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleAddMember = async (e) => {
    e.preventDefault()
    setAddError('')
    if (!newMember.fullName.trim() || !newMember.email.trim() || !newMember.mobile.trim()) {
      setAddError('Full Name, Email, and Mobile Number are required.')
      return
    }

    setAddLoading(true)
    try {
      const created = await addMemberByAdmin({
        fullName: newMember.fullName.trim(),
        email: newMember.email.trim(),
        mobile: newMember.mobile.trim(),
        password: newMember.password.trim() || undefined,
        package: newMember.package,
        referralId: newMember.referralId.trim(),
        placement: newMember.placement,
      })
      setNewMember({
        fullName: '',
        email: '',
        mobile: '',
        password: '',
        package: 'Standard',
        referralId: '',
        placement: 'L1 - Left',
      })
      setIsAddModalOpen(false)
      setCurrentPage(1)
      setFeedback({
        type: 'success',
        text: `Member ${created?.name || ''} (${created?.id || ''}) created and activated.`,
      })
    } catch (err) {
      setAddError(err?.message || 'Failed to create member.')
    } finally {
      setAddLoading(false)
    }
  }

  const handleExportCsv = () => {
    const headers = [
      'Member ID',
      'Full Name',
      'Email',
      'Mobile',
      'Package',
      'Parent / Sponsor',
      'Parent ID',
      'Placement',
      'Status',
      'KYC Status',
      'Directs',
      'Joined On',
    ]
    const rows = filteredMembers.map((m) => [
      m.id,
      m.name,
      m.email,
      m.mobile,
      m.package,
      m.sponsor || 'Direct (No Sponsor)',
      m.parentCode || '',
      m.placement,
      m.status,
      m.kycStatus || 'Pending',
      m.directs ?? 0,
      m.joinedOn,
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map(escapeCsvCell).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `netgain-members-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadTemplate = () => {
    const sample = [
      ['fullName', 'email', 'mobile', 'package', 'referralId', 'placement'],
      ['Aarav Sharma', 'aarav@example.com', '9876543210', 'Standard', '', 'L1 - Left'],
    ]
      .map((r) => r.join(','))
      .join('\n')
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'netgain-members-template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImportFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportFileName(file.name)
    setImportSummary(null)
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseCsvLines(String(reader.result || ''))
      setImportRows(parsed)
    }
    reader.readAsText(file)
  }

  const handleRunImport = async () => {
    if (!importRows.length) return
    setImportLoading(true)
    let createdCount = 0
    const errors = []

    for (let i = 0; i < importRows.length; i += 1) {
      const row = importRows[i]
      const fullName = row.fullname || row.name || ''
      const email = row.email || ''
      const mobile = row.mobile || row.phone || ''
      if (!fullName || !email || !mobile) {
        errors.push(`Row ${i + 2}: fullName, email, and mobile are required.`)
        continue
      }
      try {
        await addMemberByAdmin({
          fullName,
          email,
          mobile,
          package: ['Basic', 'Standard', 'Premium'].includes(row.package) ? row.package : 'Standard',
          referralId: row.referralid || row.sponsorid || '',
          placement: row.placement || 'L1 - Left',
        })
        createdCount += 1
      } catch (err) {
        errors.push(`Row ${i + 2} (${email}): ${err?.message || 'Failed'}`)
      }
    }

    setImportLoading(false)
    setImportSummary({ createdCount, errors })
    if (createdCount > 0) {
      setFeedback({
        type: 'success',
        text: `Imported ${createdCount} member(s) into MongoDB.`,
      })
    }
  }

  const handleBlockToggle = async (member) => {
    const targetId = member._id || member.id
    const nextStatus = member.status === 'Blocked' ? 'Active' : 'Blocked'
    setBusyId(targetId)
    setFeedback(null)
    try {
      await updateMember(targetId, { status: nextStatus })
      setFeedback({
        type: 'success',
        text: `${member.name} (${member.id}) is now ${nextStatus}.`,
      })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Status update failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return
    const targetId = memberToDelete._id
    setBusyId(targetId)
    setFeedback(null)
    try {
      await deleteMemberByAdmin(targetId)
      setFeedback({
        type: 'success',
        text: `Deleted ${memberToDelete.name} (${memberToDelete.id}) from database.`,
      })
      setMemberToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const showingFrom = filteredMembers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1
  const showingTo = Math.min(safePage * PAGE_SIZE, filteredMembers.length)

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Members Management
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Manage all registered members, sponsors, referrals, and account access
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setImportRows([])
              setImportFileName('')
              setImportSummary(null)
              setIsImportModalOpen(true)
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 transition hover:border-sky-300/60 hover:bg-[#0d2a73]/80"
          >
            <svg className="h-4 w-4 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span>Import</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredMembers.length === 0}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 transition hover:border-sky-300/60 hover:bg-[#0d2a73]/80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="h-4 w-4 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAddError('')
              setIsAddModalOpen(true)
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[12.5px] ${
            feedback.type === 'error'
              ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
              : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer text-xs opacity-80 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* 4 Dynamic Stat Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {memberStats.map((stat) => {
          const isSelected =
            (stat.id === 'total' && statusFilter === 'All Status' && !onlyThisMonth) ||
            (stat.id === 'active' && statusFilter === 'Active' && !onlyThisMonth) ||
            (stat.id === 'inactive' && statusFilter === 'Non-Active' && !onlyThisMonth) ||
            (stat.id === 'new' && onlyThisMonth)

          const cardStyle =
            stat.theme === 'gold'
              ? 'border-amber-400/55 bg-gradient-to-br from-[#784d0e]/55 via-[#3d2809]/75 to-[#171109]/90 shadow-[0_0_20px_rgba(251,191,36,0.14)]'
              : stat.theme === 'rose'
                ? 'border-rose-400/50 bg-gradient-to-br from-[#7f1d1d]/45 via-[#450a0a]/65 to-[#1a080d]/90 shadow-[0_0_20px_rgba(244,63,94,0.14)]'
                : 'border-sky-400/50 bg-gradient-to-br from-[#0e3a99]/60 via-[#082261]/75 to-[#041238]/90 shadow-[0_0_20px_rgba(56,189,248,0.16)]'

          const iconBoxStyle =
            stat.theme === 'gold'
              ? 'border-amber-300/45 bg-amber-400/15'
              : stat.theme === 'rose'
                ? 'border-rose-300/45 bg-rose-400/15'
                : 'border-sky-300/45 bg-sky-400/15'

          return (
            <button
              key={stat.id}
              type="button"
              onClick={() => handleStatClick(stat.id)}
              className={`flex cursor-pointer items-center gap-3.5 rounded-2xl border p-3.5 text-left backdrop-blur-md transition hover:brightness-110 ${cardStyle} ${
                isSelected ? 'ring-2 ring-amber-400/70' : ''
              }`}
            >
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${iconBoxStyle}`}>
                <StatIcon id={stat.id} theme={stat.theme} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-normal text-slate-200/85">
                  {stat.label}
                </p>
                {membersLoading ? (
                  <Skeleton className="mt-1.5 h-6 w-16" />
                ) : (
                  <p className="mt-0.5 text-[21px] font-semibold leading-tight tabular-nums text-white">
                    {stat.value}
                  </p>
                )}
              </div>
            </button>
          )
        })}
      </section>

      {/* Search & Filter Bar */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 shadow-[0_0_20px_rgba(37,99,235,0.14)] backdrop-blur-md">
        <div className="flex min-w-[220px] flex-1 items-center gap-2.5 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2">
          <svg className="h-4 w-4 shrink-0 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1)
            }}
            placeholder="Search by name, ID, email, mobile, or parent ID..."
            className="w-full bg-transparent text-[13px] text-white placeholder:text-slate-300/70 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setCurrentPage(1)
          }}
          aria-label="Filter by status"
          className="cursor-pointer rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
        >
          <option value="All Status">All Status</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
          <option value="Inactive">Inactive</option>
          <option value="Blocked">Blocked</option>
          <option value="Non-Active">All Non-Active</option>
        </select>

        <select
          value={packageFilter}
          onChange={(e) => {
            setPackageFilter(e.target.value)
            setCurrentPage(1)
          }}
          aria-label="Filter by package"
          className="cursor-pointer rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
        >
          <option value="All Packages">All Packages</option>
          <option value="Basic">Basic</option>
          <option value="Standard">Standard</option>
          <option value="Premium">Premium</option>
        </select>

        <button
          type="button"
          onClick={() => (hasActiveFilters ? resetFilters() : fetchAdminMembers().catch(() => {}))}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-xs transition hover:brightness-105"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>{hasActiveFilters ? 'Reset' : 'Refresh'}</span>
        </button>
      </section>

      {/* Members Table */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1140px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[12px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">#</th>
                <th className="px-3.5 py-3">Member Details</th>
                <th className="px-3.5 py-3">Package</th>
                <th className="px-3.5 py-3">Parent / Sponsor</th>
                <th className="px-3.5 py-3">Placement</th>
                <th className="px-3.5 py-3">Status</th>
                <th className="px-3.5 py-3">Joined On</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[13px]">
              {membersLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`sk-${i}`}>
                    <td colSpan={8} className="px-3.5 py-3">
                      <Skeleton className="h-9 w-full" />
                    </td>
                  </tr>
                ))
              ) : paginatedMembers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[13px] text-slate-300">
                    {members.length === 0
                      ? 'No members registered yet. Click "Add Member" or share the registration link.'
                      : 'No members match your current search or filter.'}
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((member, index) => {
                  const initials = (member.name || 'U')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                  const rowKey = member._id || member.id
                  const isBusy = busyId === rowKey

                  return (
                    <tr key={rowKey} className="transition hover:bg-sky-400/10">
                      <td className="px-3.5 py-3 whitespace-nowrap tabular-nums text-slate-300">
                        {(safePage - 1) * PAGE_SIZE + index + 1}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {member.profileImage ? (
                            <img
                              src={member.profileImage}
                              alt={member.name}
                              className="h-9 w-9 shrink-0 rounded-full border border-sky-300/40 object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sky-300/40 bg-gradient-to-br from-[#1e40af] to-[#081c4f] text-[11px] font-semibold text-white">
                              {initials}
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-white">
                              {member.name}
                            </p>
                            <p className="text-[11px] font-normal tabular-nums text-sky-300/80">
                              ID: {member.id} • {member.mobile}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={`px-3.5 py-3 whitespace-nowrap ${getPackageClass(member.package)}`}>
                        {member.package}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <p className="font-medium text-slate-100">
                          {member.sponsor || 'Direct (No Sponsor)'}
                        </p>
                        {member.parentCode && (
                          <p className="text-[11px] tabular-nums text-[#fbbf24]">
                            Parent ID: {member.parentCode}
                          </p>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-200">
                        {member.placement}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStatusBadge(member.status)}`}
                          >
                            {member.status}
                          </span>
                          {member.kycStatus && member.kycStatus !== 'Verified' && (
                            <span className="text-[10px] text-amber-300/85">
                              KYC: {member.kycStatus}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap tabular-nums text-slate-300">
                        {member.joinedOn}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleLoginAsMember(rowKey)}
                            title="Login to Member Panel"
                            className="cursor-pointer whitespace-nowrap rounded-lg border border-amber-400/45 bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-medium text-[#fbbf24] transition hover:bg-amber-400/25 disabled:opacity-50"
                          >
                            Login Panel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModalInitialTab('network')
                              setSelectedMember(member)
                            }}
                            title="View Network & Referrals"
                            className="cursor-pointer whitespace-nowrap rounded-lg border border-sky-400/40 bg-sky-400/15 px-2.5 py-1.5 text-[11px] font-medium text-sky-200 transition hover:bg-sky-400/25"
                          >
                            Network ({member.directs ?? 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModalInitialTab('overview')
                              setSelectedMember(member)
                            }}
                            title="View Details"
                            aria-label={`View ${member.name}`}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-sky-400/35 bg-[#081c4f]/80 text-sky-300 transition hover:border-sky-300 hover:bg-sky-400/20"
                          >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleBlockToggle(member)}
                            title={member.status === 'Blocked' ? 'Unblock Member' : 'Block Member'}
                            className={`cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition disabled:opacity-50 ${
                              member.status === 'Blocked'
                                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                                : 'border-amber-400/45 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                            }`}
                          >
                            {member.status === 'Blocked' ? 'Unblock' : 'Block'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setMemberToDelete(member)}
                            title="Delete Member"
                            aria-label={`Delete ${member.name}`}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                          >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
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

        {/* Dynamic Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sky-400/20 bg-[#051338]/70 px-4 py-3 text-[12px] text-slate-300">
          <p className="tabular-nums">
            Showing {showingFrom}-{showingTo} of {filteredMembers.length} filtered ({members.length} total) members
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-[#081c4f]/80 text-slate-200 transition hover:border-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ‹
            </button>
            {pageNumbers.map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`flex h-7 min-w-[28px] cursor-pointer items-center justify-center rounded-lg px-2 text-[12px] tabular-nums transition ${
                  safePage === page
                    ? 'bg-gradient-to-r from-[#f8d568] to-[#eab308] font-semibold text-[#061233]'
                    : 'border border-sky-400/30 bg-[#081c4f]/80 text-slate-200 hover:border-sky-300'
                }`}
              >
                {page}
              </button>
            ))}
            {totalPages > 5 && safePage < totalPages - 1 && (
              <>
                <span className="px-1 text-slate-400">...</span>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  className="flex h-7 min-w-[34px] cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-[#081c4f]/80 px-2 text-[12px] tabular-nums text-slate-200 transition hover:border-sky-300"
                >
                  {totalPages}
                </button>
              </>
            )}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-[#081c4f]/80 text-slate-200 transition hover:border-sky-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <div
          onClick={() => setIsAddModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/95 via-[#06153d]/95 to-[#030b22]/98 p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">Add New Member</h2>
            <p className="mt-0.5 text-[12.5px] text-sky-200/80">
              Creates an Active, KYC-verified member directly in MongoDB.
            </p>

            {addError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddMember} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={newMember.fullName}
                onChange={(e) => setNewMember((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="Full Name *"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  required
                  value={newMember.email}
                  onChange={(e) => setNewMember((p) => ({ ...p, email: e.target.value }))}
                  placeholder="Email Address *"
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  value={newMember.mobile}
                  onChange={(e) => setNewMember((p) => ({ ...p, mobile: e.target.value }))}
                  placeholder="Mobile Number *"
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newMember.package}
                  onChange={(e) => setNewMember((p) => ({ ...p, package: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="Basic">Basic (₹2,499)</option>
                  <option value="Standard">Standard (₹4,999)</option>
                  <option value="Premium">Premium (₹9,999)</option>
                </select>
                <select
                  value={newMember.placement}
                  onChange={(e) => setNewMember((p) => ({ ...p, placement: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                >
                  <option>L1 - Left</option>
                  <option>L1 - Right</option>
                  <option>L2 - Left</option>
                  <option>L2 - Right</option>
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={newMember.referralId}
                  onChange={(e) => setNewMember((p) => ({ ...p, referralId: e.target.value }))}
                  placeholder="Sponsor / Referral ID (e.g. NGA0001)"
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="password"
                  value={newMember.password}
                  onChange={(e) => setNewMember((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Password (default: member123)"
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200 transition hover:bg-[#0d2a73]/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] transition hover:brightness-105 disabled:opacity-60"
                >
                  {addLoading ? 'Creating...' : 'Save Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Members CSV Modal */}
      {isImportModalOpen && (
        <div
          onClick={() => setIsImportModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/95 via-[#06153d]/95 to-[#030b22]/98 p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-semibold text-white">Import Members (CSV)</h2>
                <p className="mt-0.5 text-[12.5px] text-sky-200/80">
                  Bulk-create members into MongoDB using a CSV file.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="cursor-pointer rounded-lg border border-sky-400/35 bg-[#081c4f]/80 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-[#0d2a73]/80"
              >
                Sample CSV
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-sky-400/45 bg-[#081c4f]/60 p-5 text-center transition hover:border-amber-400/60">
                <span className="text-[13px] font-medium text-white">
                  {importFileName || 'Click to choose a .csv file'}
                </span>
                <span className="mt-1 text-[11px] text-sky-200/75">
                  Columns: fullName, email, mobile, package, referralId, placement
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
              </label>

              {importRows.length > 0 && (
                <p className="text-[12px] text-emerald-300">
                  Ready to import {importRows.length} row(s).
                </p>
              )}

              {importSummary && (
                <div className="max-h-32 overflow-y-auto rounded-xl border border-sky-400/30 bg-[#051233]/80 p-3 text-[12px]">
                  <p className="font-medium text-emerald-300">
                    Created: {importSummary.createdCount}
                  </p>
                  {importSummary.errors.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-rose-300">
                      {importSummary.errors.map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!importRows.length || importLoading}
                  onClick={handleRunImport}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-50"
                >
                  {importLoading ? 'Importing...' : 'Start Import'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Full View Modal */}
      <MemberFullViewModal
        member={selectedMember}
        initialTab={modalInitialTab}
        onClose={() => setSelectedMember(null)}
      />

      {/* Delete Member Confirmation Modal */}
      {memberToDelete && (
        <div
          onClick={() => setMemberToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Member?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Permanently delete <strong className="text-white">{memberToDelete.name}</strong> ({memberToDelete.id}) from MongoDB?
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
