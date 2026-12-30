import { useEffect, useState } from 'react'
import { useAppData } from '../../hooks/useAppData'
import { getMemberCommissionsApi } from '../../services/memberService'

const RANKS = [
  { name: 'Silver', ratio: '10 : 10', target: 10, reward: '₹2,500' },
  { name: 'Gold', ratio: '30 : 30', target: 30, reward: '₹7,500' },
  { name: 'Platinum', ratio: '100 : 100', target: 100, reward: '₹25,000' },
  { name: 'Diamond', ratio: '200 : 200', target: 200, reward: '₹50,000' },
  { name: 'Crown', ratio: '600 : 600', target: 600, reward: '₹1.5 Lakh' },
  { name: 'Ambassador', ratio: '2,000 : 2,000', target: 2000, reward: '₹5 Lakh' },
  { name: 'Director', ratio: '4,000 : 4,000', target: 4000, reward: '₹10 Lakh' },
]

export default function MemberRankPage() {
  const { session, currentMember } = useAppData()
  const token = session?.memberToken
  const [rankRewards, setRankRewards] = useState([])

  useEffect(() => {
    if (!token) return undefined
    let active = true
    getMemberCommissionsApi(token)
      .then((res) => {
        if (active) {
          setRankRewards((res.commissions || []).filter((c) => c.type === 'Rank & Bonus'))
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [token])

  const leftPv = Number(currentMember?.leftPv || 0)
  const rightPv = Number(currentMember?.rightPv || 0)
  const directs = Number(currentMember?.directs || 0)
  const matchedPv = Math.min(leftPv, rightPv)

  const nextRank = RANKS.find((r) => matchedPv < r.target) || RANKS[RANKS.length - 1]
  const progressPct = Math.min(100, Math.round((matchedPv / nextRank.target) * 100))

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">09. My Rank &amp; Rewards</h1>
        <p className="text-[12.5px] text-sky-200/80">
          PDF 7 Rank tiers &amp; 10 Direct Sales qualification tracker
        </p>
      </div>

      {/* Rank Banner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#784d0e]/50 to-[#061742]/90 p-5">
          <p className="text-[12px] text-amber-200">Current Rank</p>
          <p className="mt-1 text-[24px] font-semibold text-white">{currentMember?.rank || 'Starter'}</p>
          <p className="mt-1 text-[12px] text-sky-200">
            Next Target: {nextRank.name} ({nextRank.ratio} PV)
          </p>
        </div>

        <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/85 p-5">
          <p className="text-[12px] text-sky-200">PV Progress (Left / Right)</p>
          <p className="mt-1 text-[20px] font-semibold tabular-nums text-white">
            {leftPv} / {rightPv} PV
          </p>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#041030]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#f8d568] to-[#eab308] transition-all duration-300"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/85 p-5">
          <p className="text-[12px] text-sky-200">10 Direct Sales Qualification</p>
          <p className="mt-1 text-[20px] font-semibold tabular-nums text-emerald-400">
            {directs} / 10 Directs {directs >= 10 ? '✓ Qualified' : ''}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-300">
            10 Direct Sales unlocks all level incomes &amp; ranks ({rankRewards.length} rewards credited)
          </p>
        </div>
      </div>

      {/* Mobile Rank Cards */}
      <div className="space-y-2.5 sm:hidden">
        {RANKS.map((r) => {
          const achieved = matchedPv >= r.target && directs >= 10
          return (
            <div key={r.name} className="rounded-2xl border border-sky-400/35 bg-[#061742]/85 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-semibold text-white">{r.name}</span>
                <span
                  className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    achieved
                      ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                      : 'border-sky-400/35 bg-sky-500/15 text-sky-200'
                  }`}
                >
                  {achieved ? 'Achieved ✓' : 'In Progress'}
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-sky-400/20 bg-[#041030]/75 px-3 py-2 text-[12px]">
                <span className="tabular-nums text-sky-200">PV: {r.ratio}</span>
                <span className="font-semibold tabular-nums text-[#fbbf24]">{r.reward}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Desktop 7 Ranks Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 sm:block">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[12px] text-sky-200/85">
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Left : Right PV</th>
              <th className="px-4 py-3">Reward</th>
              <th className="px-4 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-400/15">
            {RANKS.map((r) => {
              const achieved = matchedPv >= r.target && directs >= 10
              return (
                <tr key={r.name} className="hover:bg-sky-400/10">
                  <td className="px-4 py-3 font-semibold text-white">{r.name}</td>
                  <td className="px-4 py-3 tabular-nums text-sky-200">{r.ratio}</td>
                  <td className="px-4 py-3 font-semibold text-[#fbbf24]">{r.reward}</td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        achieved
                          ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                          : 'border-sky-400/35 bg-sky-500/15 text-sky-200'
                      }`}
                    >
                      {achieved ? 'Achieved ✓' : 'In Progress'}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
