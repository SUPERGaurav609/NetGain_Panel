import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import { adminListCoursesApi } from '../services/courseService'
import { adminListMembersApi } from '../services/memberService'
import {
  adminCreateTicketApi,
  adminDeleteTicketApi,
  adminListTicketsApi,
  adminUpdateTicketApi,
} from '../services/ticketService'

const CATEGORIES = ['Payment Issue', 'Commission Query', 'KYC Verification', 'Account / Login', 'Courses & Packages', 'General']
const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed']

const FAQ_ITEMS = [
  {
    q: 'What are the learning packages and course access?',
    a: 'Basic (₹2,499 • 1 PV • 7 Levels) unlocks 3 courses; Standard (₹4,999 • 2 PV • 10 Levels) unlocks 5 courses; Premium (₹9,999 • 4 PV • 15 Levels) unlocks all 9 PDF courses.',
  },
  {
    q: 'What is the minimum withdrawal and TDS rule?',
    a: 'Per NetGain Affiliate Program rules, minimum withdrawal is ₹100 with 2% TDS deduction.',
  },
  {
    q: 'How do Weekly Bonus and Rank Rewards work?',
    a: 'Weekly Bonus is a 2% CTO pool for members with 3 direct sales/week. Rank Rewards range from Silver (10:10 PV, ₹2,500) to Director (4,000:4,000 PV, ₹10 Lakh) with 10 Direct Sales qualification.',
  },
]

function getTicketStatusStyle(status) {
  if (status === 'Resolved' || status === 'Closed') {
    return 'border-emerald-400/45 bg-emerald-500/20 text-emerald-300'
  }
  if (status === 'In Progress') {
    return 'border-amber-400/45 bg-amber-500/20 text-amber-300'
  }
  return 'border-sky-400/45 bg-sky-500/20 text-sky-300'
}

export default function SupportPage() {
  const { session } = useAppData()
  const token = session?.token

  const [tickets, setTickets] = useState([])
  const [members, setMembers] = useState([])
  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [showAll, setShowAll] = useState(false)
  const [activeModal, setActiveModal] = useState(null) // 'create' | 'kb'
  const [feedback, setFeedback] = useState(null)

  const [newTicket, setNewTicket] = useState({
    memberId: '',
    title: '',
    category: 'General',
    message: '',
  })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  const [selectedTicket, setSelectedTicket] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [editingTicket, setEditingTicket] = useState(null)
  const [editForm, setEditForm] = useState({
    title: '',
    category: 'General',
    message: '',
    adminReply: '',
    status: 'Open',
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [ticketToDelete, setTicketToDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminListTicketsApi(token),
      adminListMembersApi(token).catch(() => ({ members: [] })),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([tRes, mRes, cRes]) => {
        if (!active) return
        setTickets(tRes.tickets || [])
        setMembers(mRes.members || [])
        setCourses(cRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load support tickets.' })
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
    const total = tickets.length
    const open = tickets.filter((t) => t.status === 'Open').length
    const inProgress = tickets.filter((t) => t.status === 'In Progress').length
    const resolved = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length
    return { total, open, inProgress, resolved }
  }, [tickets])

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      const matchStatus = statusFilter === 'All Status' || t.status === statusFilter
      const matchSearch =
        !q ||
        (t.ticketCode || '').toLowerCase().includes(q) ||
        (t.title || '').toLowerCase().includes(q) ||
        (t.memberName || '').toLowerCase().includes(q) ||
        (t.memberCode || '').toLowerCase().includes(q)
      return matchStatus && matchSearch
    })
  }, [tickets, search, statusFilter])

  const visibleRecent = showAll ? tickets : tickets.slice(0, 3)

  const handleCreateTicket = async (e) => {
    e.preventDefault()
    if (!token) return
    setCreateError('')
    if (!newTicket.title.trim() || !newTicket.message.trim()) {
      setCreateError('Subject and message are required.')
      return
    }

    setCreating(true)
    try {
      const res = await adminCreateTicketApi(token, newTicket)
      setTickets((prev) => [res.ticket, ...prev])
      setNewTicket({ memberId: '', title: '', category: 'General', message: '' })
      setFeedback({ type: 'success', text: res.message || 'Ticket created.' })
      setActiveModal(null)
    } catch (err) {
      setCreateError(err?.message || 'Failed to create ticket.')
    } finally {
      setCreating(false)
    }
  }

  const handleResolveWithReply = async (ticket) => {
    if (!token || !ticket) return
    setBusyId(ticket._id)
    try {
      const res = await adminUpdateTicketApi(token, ticket._id, {
        status: 'Resolved',
        adminReply: replyText.trim() || ticket.adminReply || 'Resolved by Super Admin.',
      })
      setTickets((prev) => prev.map((t) => (t._id === ticket._id ? res.ticket : t)))
      setReplyText('')
      setSelectedTicket(null)
      setFeedback({ type: 'success', text: `Ticket ${ticket.ticketCode} marked Resolved.` })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to resolve ticket.' })
    } finally {
      setBusyId(null)
    }
  }

  const openEditModal = (t) => {
    setEditingTicket(t)
    setEditForm({
      title: t.title || '',
      category: t.category || 'General',
      message: t.message || '',
      adminReply: t.adminReply || '',
      status: t.status || 'Open',
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!token || !editingTicket) return
    setSavingEdit(true)
    try {
      const res = await adminUpdateTicketApi(token, editingTicket._id, editForm)
      setTickets((prev) =>
        prev.map((t) => (t._id === editingTicket._id ? res.ticket : t)),
      )
      if (selectedTicket?._id === editingTicket._id) setSelectedTicket(res.ticket)
      setFeedback({ type: 'success', text: res.message || 'Ticket updated.' })
      setEditingTicket(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Update failed.' })
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !ticketToDelete) return
    setBusyId(ticketToDelete._id)
    try {
      const res = await adminDeleteTicketApi(token, ticketToDelete._id)
      setTickets((prev) => prev.filter((t) => t._id !== ticketToDelete._id))
      if (selectedTicket?._id === ticketToDelete._id) setSelectedTicket(null)
      setFeedback({ type: 'success', text: res.message || 'Ticket deleted.' })
      setTicketToDelete(null)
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
            Support Center
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Live MongoDB support tickets, member assistance, and PDF knowledge base ({courses.length} Courses)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveModal('create')}
          className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
        >
          + Create Ticket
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

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-sky-200/80">Total Tickets</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-white">{kpis.total}</p>
        </div>
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-sky-200/80">Open</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-sky-300">{kpis.open}</p>
        </div>
        <div className="rounded-2xl border border-amber-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-amber-200/80">In Progress</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#fbbf24]">{kpis.inProgress}</p>
        </div>
        <div className="rounded-2xl border border-emerald-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-emerald-200/80">Resolved</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-300">{kpis.resolved}</p>
        </div>
      </section>

      {/* Main Grid */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-sky-400/40 bg-gradient-to-r from-[#0b2a75]/75 via-[#061845]/85 to-[#041030]/95 p-5 shadow-[0_0_24px_rgba(37,99,235,0.16)] backdrop-blur-md sm:flex-row">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#fbbf24] bg-gradient-to-br from-[#1e40af] to-[#081c4f] text-sky-200 shadow-[0_0_20px_rgba(251,191,36,0.3)]">
                <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                  <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                </svg>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Support Desk Online
                </span>
                <h2 className="mt-1.5 text-[17px] font-semibold text-white">
                  24/7 Member Assistance Desk
                </h2>
                <p className="text-[12.5px] text-sky-200/80">
                  Resolve payment, commission, KYC, and course queries in MongoDB.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setActiveModal('create')}
              className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0b2a75]/65 to-[#041030]/95 px-4 py-6 text-center shadow-[0_0_20px_rgba(37,99,235,0.14)] transition hover:-translate-y-0.5 hover:border-amber-400/60"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-300/45 bg-sky-400/15 text-sky-300">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                  <path d="M12 18v-6M9 15h6" />
                </svg>
              </div>
              <p className="mt-3 text-[14.5px] font-semibold text-white group-hover:text-[#fde047]">
                Create Support Ticket
              </p>
              <p className="mt-0.5 text-[11.5px] text-sky-200/75">Log member or admin query</p>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('kb')}
              className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0b2a75]/65 to-[#041030]/95 px-4 py-6 text-center shadow-[0_0_20px_rgba(37,99,235,0.14)] transition hover:-translate-y-0.5 hover:border-amber-400/60"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-300/45 bg-amber-400/15 text-[#fbbf24]">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                </svg>
              </div>
              <p className="mt-3 text-[14.5px] font-semibold text-white group-hover:text-[#fde047]">
                PDF Knowledge Base
              </p>
              <p className="mt-0.5 text-[11.5px] text-sky-200/75">Plans, TDS, Ranks &amp; Courses</p>
            </button>
          </div>
        </div>

        {/* Right: Recent Tickets */}
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-white">Recent Tickets</h2>
            {tickets.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="cursor-pointer text-[12.5px] font-medium text-sky-300 transition hover:text-[#fbbf24]"
              >
                {showAll ? 'Show Less ↑' : 'View All →'}
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))
            ) : visibleRecent.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-slate-300">
                No support tickets yet. Click <strong>+ Create Ticket</strong>.
              </p>
            ) : (
              visibleRecent.map((ticket) => (
                <button
                  key={ticket._id}
                  type="button"
                  onClick={() => {
                    setReplyText(ticket.adminReply || '')
                    setSelectedTicket(ticket)
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-sky-400/25 bg-[#081c4f]/75 px-4 py-3 text-left transition hover:border-sky-300/60 hover:bg-[#0b2566]/85"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium tabular-nums text-sky-300">
                      {ticket.ticketCode}
                    </p>
                    <p className="truncate text-[13.5px] font-medium text-white">
                      {ticket.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-slate-300/80">
                      {ticket.memberName} ({ticket.memberCode})
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-lg border px-2.5 py-0.5 text-[11px] font-medium ${getTicketStatusStyle(ticket.status)}`}
                  >
                    {ticket.status}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 backdrop-blur-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ticket by ID (#NGT...), subject, or member..."
          className="min-w-[220px] flex-1 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
        >
          <option value="All Status">All Status</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Tickets Table */}
      <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] font-medium whitespace-nowrap text-sky-200/85">
                <th className="px-3.5 py-3">Ticket ID</th>
                <th className="px-2.5 py-3">Member</th>
                <th className="px-2.5 py-3">Subject &amp; Category</th>
                <th className="px-2.5 py-3">Status</th>
                <th className="px-2.5 py-3">Date</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15 text-[12.5px]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-4 py-3">
                      <Skeleton className="h-8 w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-300">
                    No support tickets found.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr key={t._id} className="transition hover:bg-sky-400/10">
                    <td className="px-3.5 py-2.5 whitespace-nowrap font-medium tabular-nums text-sky-300">
                      {t.ticketCode}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <p className="font-medium text-white">{t.memberName}</p>
                      <p className="text-[10.5px] text-slate-400">{t.memberCode}</p>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <p className="max-w-[240px] truncate font-medium text-white">{t.title}</p>
                      <p className="text-[10.5px] text-amber-300">{t.category}</p>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${getTicketStatusStyle(t.status)}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums text-slate-300">
                      {t.createdAt
                        ? new Date(t.createdAt).toLocaleDateString('en-IN', {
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
                          onClick={() => {
                            setReplyText(t.adminReply || '')
                            setSelectedTicket(t)
                          }}
                          className="cursor-pointer rounded-md border border-sky-400/35 bg-[#081c4f]/80 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-400/20"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(t)}
                          className="cursor-pointer rounded-md border border-amber-400/45 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-[#fbbf24] hover:bg-amber-400/25"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setTicketToDelete(t)}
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

      {/* Create Ticket Modal */}
      {activeModal === 'create' && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">Create Support Ticket</h2>
            {createError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {createError}
              </div>
            )}
            <form onSubmit={handleCreateTicket} className="mt-4 space-y-3">
              <select
                value={newTicket.memberId}
                onChange={(e) => setNewTicket((p) => ({ ...p, memberId: e.target.value }))}
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="">Super Admin / Internal Ticket</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.memberCode})
                  </option>
                ))}
              </select>
              <select
                value={newTicket.category}
                onChange={(e) => setNewTicket((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newTicket.title}
                onChange={(e) => setNewTicket((p) => ({ ...p, title: e.target.value }))}
                placeholder="Subject *"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />
              <textarea
                rows={3}
                required
                value={newTicket.message}
                onChange={(e) => setNewTicket((p) => ({ ...p, message: e.target.value }))}
                placeholder="Describe the issue..."
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {creating ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Knowledge Base Modal */}
      {activeModal === 'kb' && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">PDF Knowledge Base &amp; FAQs</h2>
            <div className="mt-4 space-y-3">
              {FAQ_ITEMS.map((faq) => (
                <div
                  key={faq.q}
                  className="rounded-xl border border-sky-400/20 bg-[#081c4f]/70 p-3.5"
                >
                  <p className="text-[13.5px] font-medium text-[#fbbf24]">{faq.q}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-200">{faq.a}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="mt-4 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] py-2 text-[13px] font-semibold text-[#061233]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* View Ticket & Quick Reply Modal */}
      {selectedTicket && (
        <div
          onClick={() => setSelectedTicket(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-sky-300">
                {selectedTicket.ticketCode} • {selectedTicket.category}
              </span>
              <span className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-medium ${getTicketStatusStyle(selectedTicket.status)}`}>
                {selectedTicket.status}
              </span>
            </div>
            <h3 className="mt-2 text-[18px] font-semibold text-white">{selectedTicket.title}</h3>
            <p className="text-[12px] text-sky-200/80">
              {selectedTicket.memberName} ({selectedTicket.memberCode})
            </p>
            <p className="mt-3 rounded-xl border border-sky-400/20 bg-[#081c4f]/70 p-3 text-[13px] text-slate-200">
              {selectedTicket.message}
            </p>

            <textarea
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write admin reply..."
              className="mt-3 w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Close
              </button>
              <button
                type="button"
                disabled={busyId === selectedTicket._id}
                onClick={() => handleResolveWithReply(selectedTicket)}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
              >
                {busyId === selectedTicket._id ? 'Saving...' : 'Reply & Resolve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Ticket Modal */}
      {editingTicket && (
        <div
          onClick={() => setEditingTicket(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h3 className="text-[18px] font-semibold text-white">
              Edit Ticket — {editingTicket.ticketCode}
            </h3>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={editForm.title}
                onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editForm.category}
                  onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={editForm.adminReply}
                onChange={(e) => setEditForm((p) => ({ ...p, adminReply: e.target.value }))}
                placeholder="Admin reply..."
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTicket(null)}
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
      {ticketToDelete && (
        <div
          onClick={() => setTicketToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Ticket?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Permanently delete <strong className="text-white">{ticketToDelete.ticketCode}</strong> ({ticketToDelete.title})?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTicketToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === ticketToDelete._id}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === ticketToDelete._id ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
