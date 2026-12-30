import { useEffect, useMemo, useState } from 'react'
import MemberFullViewModal from '../../components/common/MemberFullViewModal'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { getMemberTeamApi } from '../../services/memberService'

export default function MemberTeamPage() {
  const { session, currentMember } = useAppData()
  const token = session?.memberToken

  const [downline, setDownline] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [searchId, setSearchId] = useState('')
  const [expanded, setExpanded] = useState(true)
  const [teamFilter, setTeamFilter] = useState('All')
  const [selectedUser, setSelectedUser] = useState(null)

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

  const { leftTeam, rightTeam } = useMemo(() => {
    const myId = currentMember?._id
    const enriched = downline.map((m) => ({
      ...m,
      type: m.parentId === myId ? 'Direct' : 'Indirect',
    }))
    return {
      leftTeam: enriched.filter((m) => String(m.placement || '').includes('Left')),
      rightTeam: enriched.filter((m) => String(m.placement || '').includes('Right')),
    }
  }, [downline, currentMember])

  const filterList = (list) =>
    list.filter((m) => {
      const matchSearch =
        !searchId ||
        (m.memberCode || '').toLowerCase().includes(searchId.toLowerCase()) ||
        (m.name || '').toLowerCase().includes(searchId.toLowerCase())
      const matchType = teamFilter === 'All' || m.type === teamFilter
      return matchSearch && matchType
    })

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold text-white">06. My Team / Genealogy</h1>
          <p className="text-[12.5px] text-sky-200/80">
            Sponsor: {currentMember?.parentCode || currentMember?.sponsor || 'Direct'} • Placement:{' '}
            {currentMember?.placement || 'L1 - Left'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-1.5 text-[12px] text-white"
          >
            <option value="All">All Team ({downline.length})</option>
            <option value="Direct">Direct Team</option>
            <option value="Indirect">Indirect Team</option>
          </select>
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Search Member ID or Name..."
            className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-1.5 text-[12.5px] text-white placeholder:text-slate-300/65"
          />
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] px-3.5 py-1.5 text-[12px] font-semibold text-[#061233]"
          >
            {expanded ? 'Collapse Tree' : 'Expand Tree'}
          </button>
        </div>
      </div>

      {/* Binary Tree */}
      <div className="rounded-2xl border border-sky-400/35 bg-gradient-to-b from-[#061847]/90 to-[#02091f] p-6 text-center">
        <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-[#fbbf24]/70 bg-[#0c2766]/90 px-6 py-3">
          <span className="text-[11px] text-[#fbbf24]">
            YOU ({currentMember?.memberCode || currentMember?.id})
          </span>
          <span className="text-[15px] font-semibold text-white">{currentMember?.name}</span>
          <span className="text-[11.5px] text-sky-200">
            L: {currentMember?.leftPv ?? 0} PV • R: {currentMember?.rightPv ?? 0} PV
          </span>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        ) : (
          expanded && (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-sky-400/30 bg-[#081c4f]/60 p-4">
                <p className="text-[13px] font-semibold text-sky-300">
                  Left Team ({filterList(leftTeam).length})
                </p>
                <div className="mt-3 space-y-2">
                  {filterList(leftTeam).length === 0 ? (
                    <p className="py-4 text-[12px] text-slate-400">No members in Left leg yet.</p>
                  ) : (
                    filterList(leftTeam).map((m) => (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => setSelectedUser(m)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-sky-400/20 bg-[#051233]/80 px-3.5 py-2.5 text-left text-[12.5px] transition hover:border-sky-300/60"
                      >
                        <div>
                          <p className="font-medium text-white">
                            {m.name} ({m.memberCode})
                          </p>
                          <p className="text-[11px] text-sky-300">
                            {m.type} • {m.placement}
                          </p>
                        </div>
                        <span className="text-amber-300">{m.package}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-amber-400/30 bg-[#081c4f]/60 p-4">
                <p className="text-[13px] font-semibold text-[#fbbf24]">
                  Right Team ({filterList(rightTeam).length})
                </p>
                <div className="mt-3 space-y-2">
                  {filterList(rightTeam).length === 0 ? (
                    <p className="py-4 text-[12px] text-slate-400">No members in Right leg yet.</p>
                  ) : (
                    filterList(rightTeam).map((m) => (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => setSelectedUser(m)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-amber-400/20 bg-[#051233]/80 px-3.5 py-2.5 text-left text-[12.5px] transition hover:border-amber-300/60"
                      >
                        <div>
                          <p className="font-medium text-white">
                            {m.name} ({m.memberCode})
                          </p>
                          <p className="text-[11px] text-amber-200">
                            {m.type} • {m.placement}
                          </p>
                        </div>
                        <span className="text-sky-300">{m.package}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          )
        )}
      </div>

      <MemberFullViewModal member={selectedUser} onClose={() => setSelectedUser(null)} />
    </div>
  )
}
