import { useEffect, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { getMemberReferralsApi } from '../../services/memberService'

const isLocalhost =
  typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
const WEBSITE_URL = (
  import.meta.env.VITE_WEBSITE_URL ||
  (isLocalhost ? 'http://localhost:5174' : 'https://net-gain-website.vercel.app')
).replace(/\/+$/, '')

export default function MemberReferralsPage() {
  const { currentMember, session } = useAppData()
  const [referrals, setReferrals] = useState([])
  const [totalReferralEarnings, setTotalReferralEarnings] = useState(0)
  const [loading, setLoading] = useState(() => Boolean(session?.memberToken))
  const [copied, setCopied] = useState(false)

  const refCode = currentMember?.referralCode || currentMember?.id || ''
  const refLink = `${WEBSITE_URL}/register?ref=${refCode}`

  useEffect(() => {
    const token = session?.memberToken
    if (!token) return undefined
    let active = true
    getMemberReferralsApi(token)
      .then((res) => {
        if (active) {
          setReferrals(res.referrals || [])
          setTotalReferralEarnings(Number(res.totalReferralEarnings || 0))
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [session?.memberToken])

  const handleCopy = () => {
    navigator.clipboard?.writeText(refLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const activeCount = referrals.filter((r) => r.status === 'Active').length
  const pendingCount = referrals.filter((r) => r.status === 'Pending').length

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">05. My Referrals</h1>
        <p className="text-[12.5px] text-sky-200/80">
          Share your unique Referral ID ({refCode}) and track direct sponsors
        </p>
      </div>

      {/* Referral Link Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5">
        <div>
          <p className="text-[12px] text-sky-200/80">
            Your Referral ID: <strong className="text-[#fbbf24]">{refCode}</strong>
          </p>
          <p className="mt-1 text-[13.5px] font-medium text-white">{refLink}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] px-4 py-2 text-[12.5px] font-semibold text-[#061233]"
          >
            {copied ? 'Copied ✓' : 'Copy Referral Link'}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Join NetGain Affiliate with my Referral ID ${refCode}: ${refLink}`)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-4 py-2 text-[12.5px] font-medium text-emerald-300"
          >
            Share on WhatsApp
          </a>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/80 p-4">
          <p className="text-[12px] text-sky-200/80">Total Direct Referrals</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-white">{referrals.length}</p>
        </div>
        <div className="rounded-2xl border border-emerald-400/40 bg-[#061742]/80 p-4">
          <p className="text-[12px] text-emerald-200/80">Active Referrals</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-400">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-amber-400/40 bg-[#061742]/80 p-4">
          <p className="text-[12px] text-amber-200/80">Pending Referrals</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#fbbf24]">{pendingCount}</p>
        </div>
        <div className="rounded-2xl border border-emerald-400/45 bg-[#061742]/80 p-4">
          <p className="text-[12px] text-emerald-200/80">Direct Referral Earned (20%)</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-300">
            ₹{totalReferralEarnings.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* PDF Direct Referral Payout Rule */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-[#081b4b]/75 px-4 py-3 text-[12px] text-sky-100">
        <span className="font-semibold text-[#fbbf24]">
          Direct Referral Commission Rule (20% per qualifying sale):
        </span>
        <div className="flex flex-wrap items-center gap-3 text-slate-200">
          <span>Basic (₹2,499) → <strong className="text-emerald-300">₹500</strong></span>
          <span>•</span>
          <span>Standard (₹4,999) → <strong className="text-emerald-300">₹1,000</strong></span>
          <span>•</span>
          <span>Premium (₹9,999) → <strong className="text-emerald-300">₹2,000</strong></span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80">
        {loading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : referrals.length === 0 ? (
          <p className="p-6 text-center text-[13px] text-slate-300">
            No direct referrals yet. Share your Referral ID <strong className="text-[#fbbf24]">{refCode}</strong> to invite members!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[12px] text-sky-200/85">
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Course Plan</th>
                  <th className="px-4 py-3">Direct Income (20%)</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/15">
                {referrals.map((r) => {
                  const hasEarned = Number(r.earnedCommission || 0) > 0
                  const displayAmt = hasEarned ? r.earnedCommission : r.expectedCommission || 0
                  return (
                    <tr key={r._id || r.id} className="hover:bg-sky-400/10">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{r.name}</p>
                        <p className="text-[11px] text-sky-300/80">{r.referralCode}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-amber-300">{r.package}</p>
                        <p className="text-[11px] text-slate-400">
                          ₹{Number(r.packagePrice || 0).toLocaleString('en-IN')}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className={`font-semibold tabular-nums ${hasEarned ? 'text-emerald-300' : 'text-amber-200'}`}>
                          ₹{Number(displayAmt).toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10.5px] text-sky-200/75">
                          {r.commissionStatus || 'Pending'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{r.joinedOn}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${r.status === 'Active' ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300' : 'border-amber-400/40 bg-amber-500/20 text-amber-300'}`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
