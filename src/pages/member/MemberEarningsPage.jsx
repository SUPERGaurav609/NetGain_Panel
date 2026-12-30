import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { getMemberCommissionsApi } from '../../services/memberService'

const INCOME_TYPES = [
  { type: 'Direct Referral', structure: '20% per sale' },
  { type: 'Matching Income', structure: '10% (2:1 then 1:1)' },
  { type: 'Level Income', structure: 'Up to 10% (7/10/15 Lvls)' },
  { type: 'Weekly Bonus', structure: '2% CTO pool (3 directs/wk)' },
  { type: 'Leadership Bonus', structure: '5% CTO pool (Rank 2+)' },
  { type: 'Rank & Bonus', structure: '₹2,500 – ₹10L rewards' },
]

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function MemberEarningsPage() {
  const { session } = useAppData()
  const token = session?.memberToken

  const [commissions, setCommissions] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)
  const [catFilter, setCatFilter] = useState('All')

  useEffect(() => {
    if (!token) return undefined
    let active = true
    getMemberCommissionsApi(token)
      .then((res) => {
        if (active) setCommissions(res.commissions || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const summary = useMemo(() => {
    const sum = (list) => list.reduce((s, c) => s + Number(c.amount || 0), 0)
    return {
      total: sum(commissions.filter((c) => c.status !== 'Rejected')),
      pending: sum(commissions.filter((c) => c.status === 'Pending')),
      approved: sum(commissions.filter((c) => c.status === 'Approved')),
      paid: sum(commissions.filter((c) => c.status === 'Paid')),
    }
  }, [commissions])

  const categoryTotals = useMemo(
    () =>
      INCOME_TYPES.map((item) => ({
        ...item,
        earned: commissions
          .filter((c) => c.type === item.type && c.status !== 'Rejected')
          .reduce((s, c) => s + Number(c.amount || 0), 0),
      })),
    [commissions],
  )

  const filtered = useMemo(
    () => commissions.filter((c) => catFilter === 'All' || c.type === catFilter),
    [commissions, catFilter],
  )

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold text-white">08. My Earnings</h1>
          <p className="text-[12.5px] text-sky-200/80">
            Live MongoDB earnings &amp; PDF compensation plan breakdown
          </p>
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] text-white"
        >
          <option value="All">All Categories</option>
          {INCOME_TYPES.map((i) => (
            <option key={i.type} value={i.type}>{i.type}</option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)
        ) : (
          <>
            <div className="rounded-2xl border border-sky-400/45 bg-[#061742]/85 p-4"><p className="text-[12px] text-sky-200/80">Total Earnings</p><p className="mt-1 text-[21px] font-semibold text-white">{formatRupee(summary.total)}</p></div>
            <div className="rounded-2xl border border-amber-400/45 bg-[#061742]/85 p-4"><p className="text-[12px] text-amber-200/80">Pending</p><p className="mt-1 text-[21px] font-semibold text-[#fbbf24]">{formatRupee(summary.pending)}</p></div>
            <div className="rounded-2xl border border-sky-400/45 bg-[#061742]/85 p-4"><p className="text-[12px] text-sky-200/80">Approved</p><p className="mt-1 text-[21px] font-semibold text-sky-300">{formatRupee(summary.approved)}</p></div>
            <div className="rounded-2xl border border-emerald-400/45 bg-[#061742]/85 p-4"><p className="text-[12px] text-emerald-200/80">Paid Earnings</p><p className="mt-1 text-[21px] font-semibold text-emerald-400">{formatRupee(summary.paid)}</p></div>
          </>
        )}
      </div>

      {/* 6 Income Categories */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categoryTotals.map((item) => (
          <div key={item.type} className="flex items-center justify-between rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-4">
            <div>
              <p className="text-[14px] font-semibold text-white">{item.type}</p>
              <p className="text-[11.5px] text-sky-300">{item.structure}</p>
            </div>
            <p className="text-[16px] font-semibold tabular-nums text-[#fbbf24]">{formatRupee(item.earned)}</p>
          </div>
        ))}
      </div>

      {/* History */}
      <div className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[12px] text-sky-200/85">
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15">
              {loading ? (
                <tr><td colSpan={4} className="p-4"><Skeleton className="h-8 w-full" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-300">No commission entries yet.</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c._id} className="hover:bg-sky-400/10">
                    <td className="px-4 py-3 font-medium text-white">
                      {c.type}
                      {c.sourceMemberCode && <span className="ml-2 text-[11px] text-sky-300">({c.sourceMemberCode})</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-emerald-400">+{formatRupee(c.amount)}</td>
                    <td className="px-4 py-3 text-right text-sky-200">{c.status}</td>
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
