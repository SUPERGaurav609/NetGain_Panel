import { useEffect, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import {
  createMemberWithdrawalApi,
  getMemberWithdrawalsApi,
} from '../../services/memberService'

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function MemberWithdrawalsPage() {
  const { session, currentMember, refreshCurrentMember } = useAppData()
  const token = session?.memberToken

  const defaultBank = currentMember?.bankName
    ? `${currentMember.bankName}${currentMember.accountNo ? ` •••• ${currentMember.accountNo.slice(-4)}` : ''}`
    : 'Linked Bank Account'

  const [amount, setAmount] = useState('500')
  const [bank, setBank] = useState(defaultBank)
  const [history, setHistory] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    getMemberWithdrawalsApi(token)
      .then((res) => {
        if (active) setHistory(res.withdrawals || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const balance = Number(currentMember?.walletBalance || 0)
  const numericAmt = Number(amount) || 0
  const tds = Math.round(numericAmt * 0.02)
  const netPayable = Math.max(0, numericAmt - tds)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!token) return
    setFeedback(null)
    if (numericAmt < 100) {
      setFeedback({ type: 'error', text: 'Minimum withdrawal amount is ₹100 per PDF rules.' })
      return
    }
    if (numericAmt > balance) {
      setFeedback({ type: 'error', text: 'Insufficient available wallet balance.' })
      return
    }

    setSubmitting(true)
    try {
      const res = await createMemberWithdrawalApi(token, {
        grossAmount: numericAmt,
        accountInfo: bank,
      })
      setHistory((prev) => [res.withdrawal, ...prev])
      await refreshCurrentMember?.()
      setFeedback({ type: 'success', text: res.message || 'Withdrawal request submitted!' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Withdrawal failed.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">12. Withdrawals</h1>
        <p className="text-[12.5px] text-sky-200/80">
          Minimum withdrawal: ₹100 • 2% TDS applicable • Saved directly to MongoDB
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-5">
          <p className="text-[12.5px] text-sky-200">
            Available Balance: <strong className="text-[17px] text-[#fbbf24]">{formatRupee(balance)}</strong>
          </p>

          <div>
            <label className="mb-1 block text-[11.5px] text-slate-300">Withdrawal Amount (Min ₹100)</label>
            <input
              type="number"
              min="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11.5px] text-slate-300">Select Bank / UPI</label>
            <input
              type="text"
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3.5 py-2.5 text-[13px] text-white"
            />
          </div>

          <div className="space-y-1 rounded-xl border border-sky-400/20 bg-[#051233]/75 p-3 text-[12px]">
            <div className="flex justify-between"><span className="text-slate-400">2% TDS</span><span className="text-rose-300">-{formatRupee(tds)}</span></div>
            <div className="flex justify-between font-semibold"><span className="text-slate-200">Net Payable</span><span className="text-emerald-400">{formatRupee(netPayable)}</span></div>
          </div>

          {feedback && (
            <p className={`text-[12px] ${feedback.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] py-2.5 text-[13px] font-semibold text-[#061233] disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Withdrawal Request'}
          </button>
        </form>

        <div className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 lg:col-span-7">
          <div className="border-b border-sky-400/20 px-5 py-3.5">
            <h2 className="text-[15.5px] font-semibold text-white">Withdrawal History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[11.5px] text-sky-200/85">
                  <th className="px-3.5 py-3">Date</th>
                  <th className="px-2.5 py-3">Gross</th>
                  <th className="px-2.5 py-3">2% TDS</th>
                  <th className="px-2.5 py-3">Net</th>
                  <th className="px-3.5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/15">
                {loading ? (
                  <tr><td colSpan={5} className="p-4"><Skeleton className="h-8 w-full" /></td></tr>
                ) : history.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-300">No withdrawal requests yet.</td></tr>
                ) : (
                  history.map((h) => (
                    <tr key={h._id} className="hover:bg-sky-400/10">
                      <td className="px-3.5 py-3 text-slate-300">
                        {h.createdAt ? new Date(h.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                      </td>
                      <td className="px-2.5 py-3 tabular-nums text-white">{formatRupee(h.grossAmount)}</td>
                      <td className="px-2.5 py-3 tabular-nums text-rose-300">-{formatRupee(h.tdsAmount)}</td>
                      <td className="px-2.5 py-3 font-semibold tabular-nums text-[#fbbf24]">{formatRupee(h.netAmount)}</td>
                      <td className="px-3.5 py-3 text-right text-sky-200">{h.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
