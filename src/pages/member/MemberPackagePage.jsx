import { useEffect, useMemo, useState } from 'react'
import InvoiceModal from '../../components/common/InvoiceModal'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { listPublicCoursesApi } from '../../services/courseService'
import { listPublicPackagesApi } from '../../services/packageService'

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function MemberPackagePage() {
  const { currentMember } = useAppData()
  const [packages, setPackages] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showInvoice, setShowInvoice] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      listPublicPackagesApi().catch(() => ({ packages: [] })),
      listPublicCoursesApi().catch(() => ({ courses: [] })),
    ])
      .then(([pRes, cRes]) => {
        if (!active) return
        setPackages(pRes.packages || [])
        setCourses(cRes.courses || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const activePkg = currentMember?.package || 'Standard'

  const coursesByTier = useMemo(() => {
    const basic = courses.filter((c) => c.package === 'Basic').map((c) => c.title)
    const standard = courses.filter((c) => c.package === 'Basic' || c.package === 'Standard').map((c) => c.title)
    const premium = courses.map((c) => c.title)
    return { Basic: basic, Standard: standard, Premium: premium }
  }, [courses])

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">03. My Course Plan</h1>
        <p className="text-[12.5px] text-sky-200/80">
          Active course plan details, PDF included courses, level eligibility, and invoice
        </p>
      </div>

      {/* Active Course Plan Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-[#784d0e]/55 via-[#061742]/85 to-[#041030]/95 p-5">
        <div>
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            Active Course Plan
          </span>
          <h2 className="mt-1.5 text-[22px] font-semibold text-white">{activePkg} Course Plan</h2>
          <p className="text-[12.5px] text-sky-200/80">
            Enrolled on {currentMember?.joinedOn || '-'} • Status: {currentMember?.status || 'Active'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowInvoice(true)}
          className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-4 py-2 text-[12.5px] font-medium text-sky-200 hover:bg-sky-400/15"
        >
          Download Invoice
        </button>
      </div>

      {/* Package Comparison */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 w-full rounded-2xl" />)
        ) : (
          packages.map((pkg) => {
            const isCurrent = activePkg === pkg.name
            const includedList = coursesByTier[pkg.name] || pkg.courses || []
            return (
              <div
                key={pkg._id || pkg.name}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  isCurrent
                    ? 'border-[#fbbf24] bg-gradient-to-b from-[#784d0e]/45 to-[#061742]/90'
                    : 'border-sky-400/35 bg-[#061742]/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[18px] font-semibold text-white">{pkg.name}</h3>
                    <span className="text-[12.5px] font-medium text-[#fbbf24]">
                      {pkg.pv || `${pkg.pvValue || 1} PV`}
                    </span>
                  </div>
                  <p className="mt-1 text-[26px] font-semibold tabular-nums text-white">
                    {pkg.priceValue !== undefined ? formatRupee(pkg.priceValue) : pkg.price}
                  </p>
                  <p className="mt-1 text-[12px] text-sky-200/80">
                    {pkg.levels || `${pkg.levelIncomeDepth || 7} Levels Income`} • Daily Cap{' '}
                    {pkg.dailyCappingValue !== undefined
                      ? formatRupee(pkg.dailyCappingValue)
                      : pkg.dailyCapping}
                  </p>

                  <ul className="mt-4 space-y-1.5 border-t border-sky-400/20 pt-3 text-[12px] text-slate-200">
                    {includedList.map((c) => (
                      <li key={c} className="flex items-center gap-2">
                        <span className="text-emerald-400">✓</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5">
                  {isCurrent ? (
                    <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 py-2 text-center text-[12.5px] font-semibold text-emerald-300">
                      Current Plan ✓
                    </div>
                  ) : (
                    <div className="rounded-xl border border-sky-400/30 bg-[#081c4f]/70 py-2 text-center text-[12px] text-sky-200">
                      Contact Support to Upgrade
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      <InvoiceModal
        invoice={
          showInvoice
            ? {
                txnId: `INV-${currentMember?.memberCode || '001'}`,
                package: activePkg,
                method: 'UPI',
                status: 'Success',
                createdAt: currentMember?.createdAt,
              }
            : null
        }
        member={currentMember}
        onClose={() => setShowInvoice(false)}
      />
    </div>
  )
}
