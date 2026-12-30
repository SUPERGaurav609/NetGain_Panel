import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { getMemberTeamApi } from '../../services/memberService'

const PACKAGE_PRICES = { Basic: 2499, Standard: 4999, Premium: 9999 }

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function MemberTeamBusinessPage() {
  const { session, currentMember } = useAppData()
  const token = session?.memberToken

  const [downline, setDownline] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)
  const [nowMs] = useState(() => Date.now())

  useEffect(() => {
    if (!token) return undefined
    let active = true
    getMemberTeamApi(token)
      .then((res) => {
        if (active) setDownline(res.downline || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const leftPv = Number(currentMember?.leftPv || 0)
  const rightPv = Number(currentMember?.rightPv || 0)
  const matchedPv = Math.min(leftPv, rightPv)

  const stats = useMemo(() => {
    const leftTeam = downline.filter((m) => String(m.placement || '').includes('Left'))
    const rightTeam = downline.filter((m) => String(m.placement || '').includes('Right'))
    const sumBiz = (list) => list.reduce((s, m) => s + (PACKAGE_PRICES[m.package] || 4999), 0)

    const leftBiz = sumBiz(leftTeam)
    const rightBiz = sumBiz(rightTeam)
    const totalBiz = leftBiz + rightBiz

    const dayMs = 24 * 60 * 60 * 1000
    const dailyBiz = sumBiz(downline.filter((m) => nowMs - new Date(m.createdAt || 0).getTime() <= dayMs))
    const weeklyBiz = sumBiz(downline.filter((m) => nowMs - new Date(m.createdAt || 0).getTime() <= 7 * dayMs))
    const monthlyBiz = sumBiz(downline.filter((m) => nowMs - new Date(m.createdAt || 0).getTime() <= 30 * dayMs))

    const totalPv = Math.max(1, leftPv + rightPv)
    return {
      totalBiz,
      leftBiz,
      rightBiz,
      dailyBiz,
      weeklyBiz,
      monthlyBiz,
      leftPct: leftPv + rightPv > 0 ? Math.round((leftPv / totalPv) * 100) : 50,
      rightPct: leftPv + rightPv > 0 ? Math.round((rightPv / totalPv) * 100) : 50,
    }
  }, [downline, leftPv, rightPv, nowMs])

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">07. Team Business &amp; PV</h1>
        <p className="text-[12.5px] text-sky-200/80">
          Live Left vs Right team volume, matching PV, and cycle business from MongoDB
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)
        ) : (
          <>
            <div className="rounded-2xl border border-sky-400/45 bg-[#061742]/85 p-4">
              <p className="text-[12px] text-sky-200/80">Total Team Business</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-white">{formatRupee(stats.totalBiz)}</p>
            </div>
            <div className="rounded-2xl border border-sky-400/45 bg-[#061742]/85 p-4">
              <p className="text-[12px] text-sky-200/80">Left Team PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-sky-300">{leftPv} PV</p>
            </div>
            <div className="rounded-2xl border border-amber-400/45 bg-[#061742]/85 p-4">
              <p className="text-[12px] text-amber-200/80">Right Team PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#fbbf24]">{rightPv} PV</p>
            </div>
            <div className="rounded-2xl border border-emerald-400/45 bg-[#061742]/85 p-4">
              <p className="text-[12px] text-emerald-200/80">Matching PV</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-400">{matchedPv} PV</p>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5">
          <h2 className="text-[15.5px] font-semibold text-white">Left vs Right Comparison</h2>
          <div className="mt-4 space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-[12.5px]">
                <span className="text-sky-200">Left Leg ({leftPv} PV)</span>
                <span className="text-white">{formatRupee(stats.leftBiz)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-[#041030]">
                <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600" style={{ width: `${stats.leftPct}%` }} />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[12.5px]">
                <span className="text-amber-200">Right Leg ({rightPv} PV)</span>
                <span className="text-white">{formatRupee(stats.rightBiz)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-[#041030]">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500" style={{ width: `${stats.rightPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5">
          <h2 className="text-[15.5px] font-semibold text-white">Cycle Summary ({downline.length} Downline)</h2>
          <div className="mt-3 space-y-2.5 text-[13px]">
            <div className="flex justify-between rounded-xl bg-[#051233]/75 px-4 py-2.5"><span className="text-slate-300">Daily Business</span><span className="font-semibold text-white">{formatRupee(stats.dailyBiz)}</span></div>
            <div className="flex justify-between rounded-xl bg-[#051233]/75 px-4 py-2.5"><span className="text-slate-300">Weekly Business</span><span className="font-semibold text-white">{formatRupee(stats.weeklyBiz)}</span></div>
            <div className="flex justify-between rounded-xl bg-[#051233]/75 px-4 py-2.5"><span className="text-slate-300">30-Day Business</span><span className="font-semibold text-[#fbbf24]">{formatRupee(stats.monthlyBiz)}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}
