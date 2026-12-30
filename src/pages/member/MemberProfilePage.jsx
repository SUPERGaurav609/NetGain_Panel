import { useState } from 'react'
import { useAppData } from '../../hooks/useAppData'

export default function MemberProfilePage() {
  const { currentMember, updateMember } = useAppData()
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState({
    name: currentMember?.name || '',
    email: currentMember?.email || '',
    mobile: currentMember?.mobile || '',
    dob: currentMember?.dob || '',
    address: currentMember?.address || '',
    city: currentMember?.city || '',
    state: currentMember?.state || '',
    pincode: currentMember?.pincode || '',
  })

  const handleSave = (e) => {
    e.preventDefault()
    if (currentMember) {
      updateMember(currentMember.id, form)
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold text-white">02. My Profile</h1>
          <p className="text-[12.5px] text-sky-200/80">Manage your personal and sponsor details</p>
        </div>
        {saved && (
          <span className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-1.5 text-[12px] text-emerald-300">
            Profile updated ✓
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 text-center lg:col-span-4">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#fbbf24] bg-gradient-to-br from-[#1d4ed8] to-[#081c4f] text-[22px] font-semibold text-white">
            {(currentMember?.name || 'U').slice(0, 2).toUpperCase()}
          </div>
          <h2 className="mt-3 text-[18px] font-semibold text-white">{currentMember?.name}</h2>
          <p className="text-[12px] text-[#fbbf24]">ID: {currentMember?.id}</p>

          <div className="mt-4 space-y-2 rounded-xl border border-sky-400/20 bg-[#051233]/75 p-4 text-left text-[12.5px]">
            <div className="flex justify-between"><span className="text-slate-400">Sponsor ID</span><span className="text-white">{currentMember?.sponsorId || 'NGA000'}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Placement</span><span className="text-white">{currentMember?.placement}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Status</span><span className="text-emerald-400">{currentMember?.status}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Joined Date</span><span className="text-white">{currentMember?.joinedOn}</span></div>
          </div>
        </div>

        <form onSubmit={handleSave} className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-8">
          <h2 className="text-[16px] font-semibold text-white">Edit Personal Information</h2>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Full Name" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
            <input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="Email Address" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
            <input value={form.mobile} onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))} placeholder="Mobile Number" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
            <input type="date" value={form.dob} onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))} className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
            <input value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} placeholder="Address" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white sm:col-span-2" />
            <input value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} placeholder="City" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
            <input value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))} placeholder="State" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
            <input value={form.pincode} onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))} placeholder="Pincode" className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white" />
          </div>
          <div className="mt-4 flex justify-end">
            <button type="submit" className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] px-5 py-2 text-[13px] font-semibold text-[#061233]">
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
