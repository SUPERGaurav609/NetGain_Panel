import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { getMemberCommissionsApi } from '../../services/memberService'

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function MemberBonusesPage() {
  const { session, currentMember } = useAppData()
  const token = session?.memberToken

  const [commissions, setCommissions] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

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

  const bonuses = useMemo(() => {
    const directs = Number(currentMember?.directs || 0)
    const leftPv = Number(currentMember?.leftPv || 0)
    const rightPv = Number(currentMember?.rightPv || 0)
    const rank = currentMember?.rank || 'Starter'

    const sumType = (type) =>
      commissions
        .filter((c) => c.type === type && c.status !== 'Rejected')
        .reduce((s, c) => s + Number(c.amount || 0), 0)

    const leadershipQualified =
      (leftPv >= 30 && rightPv >= 30) ||
      ['Gold', 'Platinum', 'Diamond', 'Crown', 'Ambassador', 'Director'].includes(rank)

    const travelQualified = leftPv >= 10 && rightPv >= 10

    return [
      {
        title: 'Weekly Bonus',
        pool: '2% CTO Pool',
        rule: 'Requires 3 compulsory direct sales in the weekly cycle',
        progress: `${Math.min(directs, 3)} / 3 Direct Sales`,
        status: directs >= 3 ? 'Qualified' : 'In Progress',
        earned: formatRupee(sumType('Weekly Bonus')),
      },
      {
        title: 'Leadership Bonus',
        pool: '5% CTO Pool',
        rule: 'Requires Rank 2 (Gold — 30:30 PV) & above qualification',
        progress: leadershipQualified ? `${rank} Qualified ✓` : `Current: ${leftPv}:${rightPv} PV (Need 30:30)`,
        status: leadershipQualified ? 'Qualified' : 'In Progress',
        earned: formatRupee(sumType('Leadership Bonus')),
      },
      {
        title: 'Travel Bonus',
        pool: 'Company Lifestyle Pool',
        rule: 'Consistent rank & binary PV milestone achievers',
        progress: travelQualified ? 'Milestone Qualified ✓' : `${Math.min(leftPv, rightPv)} / 10 PV`,
        status: travelQualified ? 'Qualified' : 'In Progress',
        earned: formatRupee(sumType('Travel Fund')),
      },
    ]
  }, [commissions, currentMember])

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">10. Bonus &amp; Incentives</h1>
        <p className="text-[12.5px] text-sky-200/80">
          Live CTO bonus pools, PDF eligibility progress, and earned incentives
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-2xl" />)
          : bonuses.map((b) => (
              <div key={b.title} className="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#061742]/85 p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#fbbf24]">{b.pool}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                        b.status === 'Qualified'
                          ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                          : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <h2 className="mt-2 text-[18px] font-semibold text-white">{b.title}</h2>
                  <p className="mt-1 text-[12px] text-slate-300">{b.rule}</p>
                </div>

                <div className="mt-5 space-y-2 rounded-xl border border-sky-400/20 bg-[#051233]/75 p-3.5 text-[12.5px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Progress</span>
                    <span className="text-sky-200">{b.progress}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Earned Amount</span>
                    <span className="font-semibold text-[#fbbf24]">{b.earned}</span>
                  </div>
                </div>
              </div>
            ))}
      </div>
    </div>
  )
}
