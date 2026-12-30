import { useEffect, useState } from 'react'
import { useAppData } from '../../hooks/useAppData'
import { adminGetMemberNetworkApi } from '../../services/memberService'
import { Skeleton } from './Skeleton'

export default function MemberFullViewModal({ member, onClose, onFocusTree, initialTab = 'overview' }) {
  const { session } = useAppData()
  const memberKey = `${member?._id || member?.id || ''}:${initialTab}`
  const [tabState, setTabState] = useState({ key: memberKey, tab: initialTab })
  const activeTab = tabState.key === memberKey ? tabState.tab : initialTab
  const setActiveTab = (tab) => setTabState({ key: memberKey, tab })

  const token = session?.token
  const dbId = member?._id
  const canFetchNetwork = Boolean(token && dbId && session?.role === 'superadmin')
  const [networkState, setNetworkState] = useState({ dbId: null, data: null })
  const networkData = networkState.dbId === dbId ? networkState.data : null
  const networkLoading = canFetchNetwork && networkState.dbId !== dbId

  useEffect(() => {
    if (!canFetchNetwork) return undefined

    let active = true
    adminGetMemberNetworkApi(token, dbId)
      .then((res) => {
        if (active) setNetworkState({ dbId, data: res })
      })
      .catch(() => {
        if (active) setNetworkState({ dbId, data: null })
      })

    return () => {
      active = false
    }
  }, [canFetchNetwork, dbId, token])

  if (!member) return null

  const initials = (member.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const statusStyle =
    member.status === 'Pending'
      ? 'border-amber-400/40 bg-amber-500/20 text-amber-300'
      : member.status === 'Inactive' || member.status === 'Blocked'
        ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
        : 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'

  const referrals = networkData?.referrals || []
  const netStats = networkData?.stats

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[640px] overflow-y-auto rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] text-white shadow-[0_0_45px_rgba(56,189,248,0.24)]"
      >
        {/* Top Profile Banner */}
        <div className="relative border-b border-sky-400/20 bg-gradient-to-r from-[#0b2a73]/80 via-[#071c4d]/80 to-[#0d2f80]/80 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-[#081c4f]/80 text-slate-300 transition hover:text-white"
          >
            ✕
          </button>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#f6c445] bg-gradient-to-br from-[#1e40af] to-[#081c4f] text-[18px] font-semibold text-white shadow-[0_0_20px_rgba(246,196,69,0.35)]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[19px] font-semibold text-white">
                  {member.name}
                </h2>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusStyle}`}>
                  {member.status || 'Active'}
                </span>
              </div>
              <p className="mt-0.5 text-[12.5px] tabular-nums text-sky-300">
                Referral ID: {member.referralCode || member.id} • {member.package || 'Standard'} Package
              </p>
              <p className="mt-0.5 text-[11.5px] text-amber-300/90">
                Parent / Sponsor: {member.sponsor || 'Direct (No Sponsor)'}{' '}
                {member.parentCode ? `(${member.parentCode})` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Quick KPI Strip */}
        <div className="grid grid-cols-2 gap-2.5 border-b border-sky-400/20 bg-[#051233]/70 px-6 py-3.5 sm:grid-cols-4">
          <div className="rounded-xl border border-sky-400/25 bg-[#081c4f]/70 p-2.5">
            <p className="text-[10.5px] text-sky-200/75">Direct Referrals</p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-white">
              {netStats ? netStats.totalReferrals : (member.directs ?? 0)}
            </p>
          </div>
          <div className="rounded-xl border border-amber-400/30 bg-[#2a1c08]/60 p-2.5">
            <p className="text-[10.5px] text-amber-200/75">Total Earnings</p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-[#fbbf24]">
              ₹{(member.totalEarnings || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-xl border border-sky-400/25 bg-[#081c4f]/70 p-2.5">
            <p className="text-[10.5px] text-sky-200/75">Left PV</p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-white">
              {member.leftPv ?? 0} PV
            </p>
          </div>
          <div className="rounded-xl border border-sky-400/25 bg-[#081c4f]/70 p-2.5">
            <p className="text-[10.5px] text-sky-200/75">Right PV</p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-white">
              {member.rightPv ?? 0} PV
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-sky-400/20 px-6 pt-3">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'network', label: `Network & Referrals (${netStats ? netStats.totalReferrals : (member.directs ?? 0)})` },
            { id: 'wallet', label: 'Wallet & KYC' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer border-b-2 px-3 pb-2.5 text-[12.5px] font-medium transition ${
                activeTab === tab.id
                  ? 'border-[#fbbf24] text-[#fbbf24]'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-sky-400/20 bg-[#051233]/75 p-4 text-[13px] sm:grid-cols-2">
              <div>
                <p className="text-[11px] text-slate-400">Mobile Number</p>
                <p className="mt-0.5 tabular-nums text-white">{member.mobile || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Email Address</p>
                <p className="mt-0.5 truncate text-white">{member.email || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Parent / Sponsor</p>
                <p className="mt-0.5 text-white">
                  {member.sponsor || 'Direct (No Sponsor)'}{' '}
                  {member.parentCode ? `(${member.parentCode})` : ''}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Placement</p>
                <p className="mt-0.5 text-white">{member.placement || 'L1 - Left'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Joined On</p>
                <p className="mt-0.5 text-white">{member.joinedOn || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">KYC Status</p>
                <p className="mt-0.5 font-medium text-emerald-400">{member.kycStatus || 'Pending'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] text-slate-400">Level &amp; Rank Eligibility (1 Direct = 1 Level)</p>
                <p className="mt-0.5 font-medium text-[#fbbf24]">
                  {(member.directs ?? 0) >= 10
                    ? `${member.directs} Directs — All Levels & Ranks Unlocked ✓`
                    : `${member.directs ?? 0} Directs — ${member.directs ?? 0} Levels Unlocked (${10 - (member.directs ?? 0)} more for full unlock)`}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'network' && (
            <div className="space-y-3">
              {networkLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : referrals.length === 0 ? (
                <div className="rounded-xl border border-sky-400/20 bg-[#051233]/75 p-5 text-center text-[13px] text-slate-300">
                  No direct referrals registered under <strong className="text-[#fbbf24]">{member.referralCode || member.id}</strong> yet.
                </div>
              ) : (
                <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                  {referrals.map((refUser) => (
                    <div
                      key={refUser._id || refUser.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/25 bg-[#051233]/80 px-4 py-2.5 text-[12.5px]"
                    >
                      <div>
                        <p className="font-medium text-white">
                          {refUser.name}{' '}
                          <span className="text-[11px] text-sky-300">({refUser.referralCode})</span>
                        </p>
                        <p className="text-[11px] text-slate-300/80">
                          {refUser.package} • {refUser.placement} • Joined: {refUser.joinedOn}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${
                          refUser.status === 'Active'
                            ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                            : refUser.status === 'Blocked'
                              ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                              : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {refUser.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'wallet' && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-sky-400/20 bg-[#051233]/75 p-4 text-[13px]">
              <div>
                <p className="text-[11px] text-slate-400">Available Wallet</p>
                <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-emerald-400">
                  ₹{(member.walletBalance || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">PAN Number</p>
                <p className="mt-0.5 text-white">{member.pan || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Bank Account</p>
                <p className="mt-0.5 text-white">{member.bankName || 'N/A'} ({member.ifsc || 'N/A'})</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">KYC Status</p>
                <p className="mt-0.5 font-medium text-[#fbbf24]">{member.kycStatus || 'Pending'}</p>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            {onFocusTree && (
              <button
                type="button"
                onClick={() => onFocusTree(member)}
                className="cursor-pointer rounded-xl border border-sky-400/40 bg-[#081c4f]/80 px-4 py-2 text-[12.5px] font-medium text-sky-200 transition hover:border-sky-300 hover:bg-sky-400/20"
              >
                Focus Tree on User
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-5 py-2 text-[12.5px] font-semibold text-[#061233] transition hover:brightness-105"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
