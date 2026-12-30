import { useEffect, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { createMemberTicketApi, getMemberTicketsApi } from '../../services/memberService'

const FAQS = [
  { q: 'When is my withdrawal processed?', a: 'All verified withdrawals (min ₹100, 2% TDS) are processed within 24 hours.' },
  { q: 'How do I unlock all levels & ranks?', a: 'Complete 10 Direct Sales to unlock all level incomes and rank rewards.' },
]

export default function MemberSupportPage() {
  const { session } = useAppData()
  const token = session?.memberToken

  const [tickets, setTickets] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('General')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [selectedTicket, setSelectedTicket] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    getMemberTicketsApi(token)
      .then((res) => {
        if (active) setTickets(res.tickets || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!token || !subject.trim() || !message.trim()) return
    setSubmitting(true)
    setFeedback(null)
    try {
      const res = await createMemberTicketApi(token, {
        title: subject.trim(),
        category,
        message: message.trim(),
      })
      setTickets((p) => [res.ticket, ...p])
      setSubject('')
      setMessage('')
      setFeedback({ type: 'success', text: res.message || 'Ticket submitted.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to submit ticket.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold text-white">15. Help &amp; Support</h1>
          <p className="text-[12.5px] text-sky-200/80">
            Create support tickets synced with Super Admin Support Desk
          </p>
        </div>
        <div className="rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[12px] text-sky-200">
          Contact: <strong className="text-white">support@netgainaffiliate.com</strong> • +91 91409 12345
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-5">
          <h2 className="text-[15.5px] font-semibold text-white">Create Support Ticket</h2>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3.5 py-2.5 text-[13px] text-white"
          >
            <option>General</option>
            <option>Payment Issue</option>
            <option>Commission Query</option>
            <option>KYC Verification</option>
            <option>Courses &amp; Packages</option>
          </select>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            placeholder="Subject *"
            className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white"
          />
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your issue..."
            className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white"
          />
          {feedback && (
            <p className={`text-[12px] ${feedback.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
              {feedback.text}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] py-2 text-[13px] font-semibold text-[#061233] disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <div className="space-y-2.5 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5">
            <h2 className="text-[15.5px] font-semibold text-white">My Tickets</h2>
            {loading ? (
              <Skeleton className="h-16 w-full rounded-xl" />
            ) : tickets.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-slate-300">No tickets raised yet.</p>
            ) : (
              tickets.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setSelectedTicket(t)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-4 py-3 text-left text-[13px] transition hover:border-sky-300/60"
                >
                  <div>
                    <p className="font-medium text-white">{t.title}</p>
                    <p className="text-[11px] text-sky-300">
                      {t.ticketCode} •{' '}
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : '-'}
                    </p>
                  </div>
                  <span className="rounded-full border border-sky-400/35 bg-sky-400/15 px-2.5 py-0.5 text-[11px] text-sky-200">
                    {t.status}
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="space-y-2.5 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5">
            <h2 className="text-[15.5px] font-semibold text-white">Quick FAQs</h2>
            {FAQS.map((f) => (
              <div key={f.q} className="rounded-xl border border-sky-400/20 bg-[#051233]/70 p-3 text-[12.5px]">
                <p className="font-medium text-[#fbbf24]">{f.q}</p>
                <p className="mt-1 text-slate-300">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selectedTicket && (
        <div
          onClick={() => setSelectedTicket(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 to-[#030b22] p-6 text-white"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-sky-300">{selectedTicket.ticketCode}</span>
              <span className="text-[11px] text-emerald-300">{selectedTicket.status}</span>
            </div>
            <h3 className="mt-1 text-[17px] font-semibold">{selectedTicket.title}</h3>
            <p className="mt-2 whitespace-pre-wrap rounded-xl bg-[#081c4f]/70 p-3 text-[12.5px] text-slate-200">
              {selectedTicket.message}
            </p>
            {selectedTicket.adminReply && (
              <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-[12.5px]">
                <p className="text-[11px] font-semibold text-emerald-300">Admin Reply:</p>
                <p className="mt-0.5 text-slate-100">{selectedTicket.adminReply}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSelectedTicket(null)}
              className="mt-4 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] py-2 text-[12.5px] font-semibold text-[#061233]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
