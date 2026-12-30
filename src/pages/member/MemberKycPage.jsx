import { useState } from 'react'
import { useAppData } from '../../hooks/useAppData'

export default function MemberKycPage() {
  const { currentMember, updateMember } = useAppData()
  const [form, setForm] = useState({
    pan: currentMember?.pan || '',
    aadhaar: currentMember?.aadhaar || '',
    bankName: currentMember?.bankName || '',
    accountNo: currentMember?.accountNo || '',
    ifsc: currentMember?.ifsc || '',
    holderName: currentMember?.name || '',
    documentImage: currentMember?.documentImage || '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [docError, setDocError] = useState('')

  const handleDocChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setDocError('Document image must be under 2MB.')
      return
    }
    setDocError('')
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((p) => ({ ...p, documentImage: reader.result }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleResubmit = async (e) => {
    e.preventDefault()
    if (currentMember) {
      await updateMember(currentMember.id, {
        ...form,
        kycStatus: 'Pending',
        rejectionReason: '',
      })
    }
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 2500)
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold text-white">13. KYC Verification</h1>
          <p className="text-[12.5px] text-sky-200/80">
            Aadhaar, PAN, and Bank details for secure payout verification
          </p>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-[12px] font-medium ${
            currentMember?.kycStatus === 'Verified'
              ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
              : currentMember?.kycStatus === 'Rejected'
                ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
          }`}
        >
          Status: {currentMember?.kycStatus || 'Pending'}
        </span>
      </div>

      {currentMember?.rejectionReason && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-[12.5px] text-rose-200">
          Rejection Reason: {currentMember.rejectionReason}
        </div>
      )}

      <form onSubmit={handleResubmit} className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input value={form.holderName} onChange={(e) => setForm((p) => ({ ...p, holderName: e.target.value }))} placeholder="Account Holder Name" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
          <input value={form.pan} onChange={(e) => setForm((p) => ({ ...p, pan: e.target.value }))} placeholder="PAN Number" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] uppercase text-white" />
          <input value={form.aadhaar} onChange={(e) => setForm((p) => ({ ...p, aadhaar: e.target.value }))} placeholder="Aadhaar Number" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
          <input value={form.bankName} onChange={(e) => setForm((p) => ({ ...p, bankName: e.target.value }))} placeholder="Bank Name" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
          <input value={form.accountNo} onChange={(e) => setForm((p) => ({ ...p, accountNo: e.target.value }))} placeholder="Bank Account Number" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
          <input value={form.ifsc} onChange={(e) => setForm((p) => ({ ...p, ifsc: e.target.value }))} placeholder="IFSC Code" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] uppercase text-white" />
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[12px] text-sky-200">Cancelled Cheque / Bank Proof (Base64 stored in DB)</label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleDocChange}
              className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] text-slate-300"
            />
            {docError && <p className="mt-1 text-[11.5px] text-rose-300">{docError}</p>}
            {form.documentImage && (
              <img
                src={form.documentImage}
                alt="KYC Document Preview"
                className="mt-2 h-24 w-auto rounded-lg border border-sky-400/30 object-contain"
              />
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          {submitted ? <span className="text-[12.5px] text-emerald-300">KYC submitted for Super Admin approval ✓</span> : <span />}
          <button type="submit" className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] px-5 py-2 text-[13px] font-semibold text-[#061233]">
            Submit / Resubmit KYC
          </button>
        </div>
      </form>
    </div>
  )
}
