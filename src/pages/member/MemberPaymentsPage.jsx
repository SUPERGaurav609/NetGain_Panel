import { useEffect, useState } from 'react'
import InvoiceModal from '../../components/common/InvoiceModal'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { getMemberPaymentsApi } from '../../services/memberService'

function formatRupee(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`
}

export default function MemberPaymentsPage() {
  const { session, currentMember } = useAppData()
  const token = session?.memberToken

  const [payments, setPayments] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)
  const [activeInvoice, setActiveInvoice] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    getMemberPaymentsApi(token)
      .then((res) => {
        if (active) setPayments(res.payments || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div>
        <h1 className="text-[21px] font-semibold text-white">14. Payment History</h1>
        <p className="text-[12.5px] text-sky-200/80">
          Live MongoDB package purchase history &amp; downloadable invoices ({currentMember?.package || 'Standard'} Plan)
        </p>
      </div>

      {/* Mobile Payment Cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <Skeleton className="h-28 w-full rounded-2xl" />
        ) : payments.length === 0 ? (
          <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/85 p-6 text-center text-[13px] text-slate-300">
            No payment records found yet.
          </div>
        ) : (
          payments.map((h) => (
            <div key={h._id} className="rounded-2xl border border-sky-400/35 bg-[#061742]/85 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[14px] font-semibold tabular-nums text-white">{h.txnId}</p>
                  <p className="text-[11.5px] tabular-nums text-sky-300">{h.utr}</p>
                </div>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  {h.status}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-xl border border-sky-400/20 bg-[#041030]/75 p-3 text-[12px]">
                <div>
                  <p className="text-slate-400">Package</p>
                  <p className="font-medium text-amber-300">{h.package}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400">Amount</p>
                  <p className="font-semibold text-white">{formatRupee(h.amount)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Method</p>
                  <p className="text-slate-200">{h.method}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400">Date</p>
                  <p className="text-slate-200">
                    {h.createdAt ? new Date(h.createdAt).toLocaleDateString('en-IN') : '-'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveInvoice(h)}
                className="mt-3 w-full cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f] py-2 text-[12px] font-medium text-sky-200 hover:bg-sky-400/15"
              >
                Download Invoice
              </button>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-sky-400/20 bg-[#081d52]/80 text-[12px] text-sky-200/85">
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3">UTR / Ref</th>
                <th className="px-4 py-3">Package</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/15">
              {loading ? (
                <tr><td colSpan={8} className="p-4"><Skeleton className="h-8 w-full" /></td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-300">No payment records found yet.</td></tr>
              ) : (
                payments.map((h) => (
                  <tr key={h._id} className="hover:bg-sky-400/10">
                    <td className="px-4 py-3 tabular-nums text-white">{h.txnId}</td>
                    <td className="px-4 py-3 tabular-nums text-sky-300">{h.utr}</td>
                    <td className="px-4 py-3 text-amber-300">{h.package}</td>
                    <td className="px-4 py-3 font-semibold text-white">{formatRupee(h.amount)}</td>
                    <td className="px-4 py-3 text-slate-200">{h.method}</td>
                    <td className="px-4 py-3 text-slate-300">
                      {h.createdAt ? new Date(h.createdAt).toLocaleDateString('en-IN') : '-'}
                    </td>
                    <td className="px-4 py-3 text-emerald-400">{h.status}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setActiveInvoice(h)}
                        className="cursor-pointer rounded-lg border border-sky-400/35 bg-[#081c4f] px-3 py-1 text-[12px] text-sky-200 hover:bg-sky-400/15"
                      >
                        Invoice
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InvoiceModal
        invoice={activeInvoice}
        member={currentMember}
        onClose={() => setActiveInvoice(null)}
      />
    </div>
  )
}
