import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { getMemberCommissionsApi, getMemberWithdrawalsApi } from '../../services/memberService'

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function MemberWalletPage() {
  const { session, currentMember } = useAppData()
  const token = session?.memberToken

  const [commissions, setCommissions] = useState([])
  const [withdrawals, setWithdrawals] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      getMemberCommissionsApi(token).catch(() => ({ commissions: [] })),
      getMemberWithdrawalsApi(token).catch(() => ({ withdrawals: [] })),
    ])
      .then(([cRes, wRes]) => {
        if (!active) return
        setCommissions(cRes.commissions || [])
        setWithdrawals(wRes.withdrawals || [])
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const stats = useMemo(() => {
    const totalCredits = commissions
      .filter((c) => c.status === 'Approved' || c.status === 'Paid')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    const pendingCredits = commissions
      .filter((c) => c.status === 'Pending')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    const totalDebits = withdrawals
      .filter((w) => w.status !== 'Rejected')
      .reduce((s, w) => s + Number(w.grossAmount || 0), 0)
    return {
      available: Number(currentMember?.walletBalance || 0),
      pending: pendingCredits,
      totalCredits,
      totalDebits,
    }
  }, [commissions, withdrawals, currentMember])

  const ledger = useMemo(() => {
    const cList = commissions.map((c) => ({
      id: `c-${c._id}`,
      desc: `${c.type}${c.sourceMemberCode ? ` (${c.sourceMemberCode})` : ''}`,
      date: c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
      ts: new Date(c.createdAt || 0).getTime(),
      type: 'Credit',
      amt: `+${formatRupee(c.amount)}`,
    }))
    const wList = withdrawals.map((w) => ({
      id: `w-${w._id}`,
      desc: `Withdrawal (${w.accountInfo || 'Bank'}) • ${w.status}`,
      date: w.createdAt ? new Date(w.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
      ts: new Date(w.createdAt || 0).getTime(),
      type: 'Debit',
      amt: `-${formatRupee(w.grossAmount)}`,
    }))
    return [...cList, ...wList].sort((a, b) => b.ts - a.ts)
  }, [commissions, withdrawals])

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">11. My Wallet</h1>
        <p className="text-[12.5px] text-sky-200/80">Live MongoDB wallet balance, income credits, and withdrawal debits</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)
        ) : (
          <>
            <div className="rounded-2xl border border-amber-400/50 bg-[#061742]/85 p-4"><p className="text-[12px] text-amber-200">Available Balance</p><p className="mt-1 text-[22px] font-semibold tabular-nums text-white">{formatRupee(stats.available)}</p></div>
            <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/85 p-4"><p className="text-[12px] text-sky-200">Pending Balance</p><p className="mt-1 text-[22px] font-semibold tabular-nums text-[#fbbf24]">{formatRupee(stats.pending)}</p></div>
            <div className="rounded-2xl border border-emerald-400/40 bg-[#061742]/85 p-4"><p className="text-[12px] text-emerald-200">Total Credits</p><p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-400">{formatRupee(stats.totalCredits)}</p></div>
            <div className="rounded-2xl border border-rose-400/40 bg-[#061742]/85 p-4"><p className="text-[12px] text-rose-200">Total Debits</p><p className="mt-1 text-[22px] font-semibold tabular-nums text-rose-300">{formatRupee(stats.totalDebits)}</p></div>
          </>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[12px] text-sky-200/85">
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15">
              {loading ? (
                <tr><td colSpan={4} className="p-4"><Skeleton className="h-8 w-full" /></td></tr>
              ) : ledger.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-300">No wallet transactions yet.</td></tr>
              ) : (
                ledger.map((l) => (
                  <tr key={l.id} className="hover:bg-sky-400/10">
                    <td className="px-4 py-3 font-medium text-white">{l.desc}</td>
                    <td className="px-4 py-3 text-slate-300">{l.date}</td>
                    <td className="px-4 py-3 text-sky-200">{l.type}</td>
                    <td className={`px-4 py-3 text-right font-semibold tabular-nums ${l.type === 'Credit' ? 'text-emerald-400' : 'text-rose-300'}`}>
                      {l.amt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
