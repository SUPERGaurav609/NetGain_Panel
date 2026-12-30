import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import { adminListCoursesApi } from '../services/courseService'
import { adminDeleteMemberApi, adminUpdateMemberApi } from '../services/memberService'

export default function KycPage() {
  const {
    session,
    members,
    membersLoading,
    fetchAdminMembers,
    approveMemberKyc,
    rejectMemberKyc,
  } = useAppData()
  const token = session?.token

  const [courses, setCourses] = useState([])
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [selectedKyc, setSelectedKyc] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const [editingKyc, setEditingKyc] = useState(null)
  const [editForm, setEditForm] = useState({
    pan: '',
    aadhaar: '',
    bankName: '',
    accountNo: '',
    ifsc: '',
    holderName: '',
    kycStatus: 'Pending',
    rejectionReason: '',
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [kycToDelete, setKycToDelete] = useState(null)

  useEffect(() => {
    fetchAdminMembers().catch(() => {})
    if (token) {
      adminListCoursesApi(token)
        .then((res) => setCourses(res.courses || []))
        .catch(() => {})
    }
  }, [fetchAdminMembers, token])

  const kpis = useMemo(() => {
    const total = members.length
    const verified = members.filter((m) => (m.kycStatus || 'Pending') === 'Verified').length
    const rejected = members.filter((m) => (m.kycStatus || 'Pending') === 'Rejected').length
    const pending = total - verified - rejected
    return { total, pending, verified, rejected }
  }, [members])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return members.filter((item) => {
      const kycStatus = item.kycStatus || 'Pending'
      const matchesTab = filter === 'All' || kycStatus === filter
      const matchesSearch =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.id || '').toLowerCase().includes(q) ||
        (item.pan || '').toLowerCase().includes(q) ||
        (item.aadhaar || '').toLowerCase().includes(q) ||
        (item.bankName || '').toLowerCase().includes(q)
      return matchesTab && matchesSearch
    })
  }, [members, filter, search])

  const handleApprove = async (id) => {
    setActionLoading(true)
    try {
      await approveMemberKyc(id)
      setSelectedKyc(null)
      setFeedback({ type: 'success', text: 'KYC approved & member activated.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Approval failed.' })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async (id) => {
    setActionLoading(true)
    try {
      await rejectMemberKyc(id, rejectReason.trim() || 'Document unclear, please resubmit.')
      setRejectReason('')
      setSelectedKyc(null)
      setFeedback({ type: 'success', text: 'KYC rejected.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Rejection failed.' })
    } finally {
      setActionLoading(false)
    }
  }

  const openEditModal = (item) => {
    setEditingKyc(item)
    setEditForm({
      pan: item.pan || '',
      aadhaar: item.aadhaar || '',
      bankName: item.bankName || '',
      accountNo: item.accountNo || '',
      ifsc: item.ifsc || '',
      holderName: item.holderName || item.name || '',
      kycStatus: item.kycStatus || 'Pending',
      rejectionReason: item.rejectionReason || '',
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!token || !editingKyc) return
    setSavingEdit(true)
    try {
      const res = await adminUpdateMemberApi(token, editingKyc._id, editForm)
      await fetchAdminMembers()
      if (selectedKyc?._id === editingKyc._id && res.member) {
        setSelectedKyc(res.member)
      }
      setFeedback({ type: 'success', text: `KYC updated for ${editingKyc.name}.` })
      setEditingKyc(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to update KYC.' })
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !kycToDelete) return
    setActionLoading(true)
    try {
      const res = await adminDeleteMemberApi(token, kycToDelete._id)
      await fetchAdminMembers()
      if (selectedKyc?._id === kycToDelete._id) setSelectedKyc(null)
      setFeedback({ type: 'success', text: res.message || 'Member KYC deleted.' })
      setKycToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            KYC Verification Queue
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Verify PAN, Aadhaar, bank details &amp; base64 documents • Basic ({courseCountsByTier.Basic}), Standard ({courseCountsByTier.Standard}), Premium ({courseCountsByTier.Premium}) Courses
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', 'Pending', 'Verified', 'Rejected'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-[12px] font-medium transition ${
                filter === tab
                  ? 'bg-gradient-to-r from-[#f8d568] to-[#eab308] font-semibold text-[#061233]'
                  : 'border border-sky-400/35 bg-[#081c4f]/80 text-slate-200 hover:bg-sky-400/15'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[12.5px] ${
            feedback.type === 'error'
              ? 'border-rose-400/45 bg-rose-500/15 text-rose-200'
              : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer text-xs opacity-75 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-sky-200/80">Total KYC Profiles</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-white">{kpis.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-amber-200/80">Pending Review</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#fbbf24]">{kpis.pending}</p>
        </div>
        <div className="rounded-2xl border border-emerald-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-emerald-200/80">Verified KYC</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-300">{kpis.verified}</p>
        </div>
        <div className="rounded-2xl border border-rose-400/35 bg-[#061742]/80 p-4">
          <p className="text-[11.5px] text-rose-200/80">Rejected KYC</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-rose-300">{kpis.rejected}</p>
        </div>
      </section>

      {/* Search Bar */}
      <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 backdrop-blur-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by member name, ID (NGA...), PAN, Aadhaar, or bank..."
          className="w-full rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
        />
      </div>

      {membersLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-8 text-center text-[13px] text-slate-300">
          No KYC requests found for &quot;{filter}&quot;.
        </div>
      ) : (
        <section className="space-y-3">
          {filtered.map((item) => {
            const kycStatus = item.kycStatus || 'Pending'
            return (
              <div
                key={item._id || item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[15px] font-semibold text-white">{item.name}</span>
                    <span className="text-[12px] tabular-nums text-sky-300">({item.id})</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        kycStatus === 'Verified'
                          ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                          : kycStatus === 'Rejected'
                            ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                            : 'border-amber-400/40 bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {kycStatus}
                    </span>
                    {item.documentImage && (
                      <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-2.5 py-0.5 text-[10.5px] font-medium text-sky-200">
                        Document Attached ✓
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-slate-300">
                    PAN: <span className="font-medium text-white">{item.pan || 'N/A'}</span> • Aadhaar:{' '}
                    <span className="font-medium text-white">{item.aadhaar || 'N/A'}</span>
                  </p>
                  <p className="text-[12px] text-sky-200/80">
                    Bank: {item.bankName || 'N/A'} ({item.ifsc || 'N/A'}) • Package: {item.package} • Joined: {item.joinedOn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRejectReason(item.rejectionReason || '')
                      setSelectedKyc(item)
                    }}
                    className="cursor-pointer rounded-xl border border-sky-400/40 bg-[#081c4f]/80 px-3 py-1.5 text-[12px] font-medium text-sky-200 transition hover:border-sky-300 hover:bg-sky-400/20"
                  >
                    View
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="cursor-pointer rounded-xl border border-amber-400/45 bg-amber-400/15 px-3 py-1.5 text-[12px] font-medium text-[#fbbf24] transition hover:bg-amber-400/25"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setKycToDelete(item)}
                    className="cursor-pointer rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-[12px] font-medium text-rose-200 transition hover:bg-rose-500/25"
                  >
                    Delete
                  </button>

                  {kycStatus === 'Pending' && (
                    <>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleReject(item._id)}
                        className="cursor-pointer rounded-xl border border-rose-400/45 bg-rose-500/15 px-3 py-1.5 text-[12px] font-medium text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleApprove(item._id)}
                        className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-3.5 py-1.5 text-[12px] font-semibold text-[#061233] transition hover:brightness-105 disabled:opacity-50"
                      >
                        Approve
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* Full KYC Details & Document Viewer Modal */}
      {selectedKyc && (
        <div
          onClick={() => setSelectedKyc(null)}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[680px] overflow-y-auto rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_45px_rgba(56,189,248,0.25)]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-sky-400/20 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-[19px] font-semibold text-white">{selectedKyc.name}</h2>
                  <span className="rounded-full border border-sky-400/40 bg-sky-400/15 px-2.5 py-0.5 text-[11px] text-sky-200">
                    {selectedKyc.id}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-sky-200/80">
                  {selectedKyc.email} • {selectedKyc.mobile} • {selectedKyc.package} Package
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedKyc(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-[#081c4f]/80 text-slate-300 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-sky-400/20 bg-[#051233]/75 p-4 text-[12.5px] sm:grid-cols-2">
              <div>
                <p className="text-[11px] text-slate-400">Referral / Member ID</p>
                <p className="font-medium text-[#fbbf24]">{selectedKyc.referralCode || selectedKyc.id}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Parent / Sponsor</p>
                <p className="font-medium text-white">
                  {selectedKyc.sponsor} {selectedKyc.parentCode ? `(${selectedKyc.parentCode})` : ''}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Placement</p>
                <p className="text-white">{selectedKyc.placement}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Date of Birth</p>
                <p className="text-white">{selectedKyc.dob || 'Not provided'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] text-slate-400">Full Address</p>
                <p className="text-white">
                  {[selectedKyc.address, selectedKyc.city, selectedKyc.state, selectedKyc.pincode]
                    .filter(Boolean)
                    .join(', ') || 'Not provided'}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-amber-400/25 bg-[#051233]/75 p-4 text-[12.5px] sm:grid-cols-2">
              <div>
                <p className="text-[11px] text-slate-400">PAN Number</p>
                <p className="font-semibold text-white">{selectedKyc.pan || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Aadhaar Number</p>
                <p className="font-semibold tabular-nums text-white">{selectedKyc.aadhaar || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Bank Name</p>
                <p className="text-white">{selectedKyc.bankName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Account Holder</p>
                <p className="text-white">{selectedKyc.holderName || selectedKyc.name}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Account Number</p>
                <p className="font-medium tabular-nums text-white">{selectedKyc.accountNo || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">IFSC Code</p>
                <p className="font-medium text-[#fbbf24]">{selectedKyc.ifsc || 'N/A'}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-sky-400/25 bg-[#051233]/75 p-4">
              <p className="mb-2 text-[12px] font-medium text-sky-200">
                Uploaded KYC Document / Cancelled Cheque
              </p>
              {selectedKyc.documentImage ? (
                <div className="overflow-hidden rounded-xl border border-sky-400/30 bg-[#020818] p-2 text-center">
                  <img
                    src={selectedKyc.documentImage}
                    alt={`${selectedKyc.name} KYC Document`}
                    className="mx-auto max-h-64 w-auto rounded-lg object-contain"
                  />
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-sky-400/25 py-6 text-center text-[12px] text-slate-400">
                  No document image was uploaded by this member.
                </p>
              )}
            </div>

            {selectedKyc.kycStatus === 'Pending' && (
              <div className="mt-4 space-y-3 border-t border-sky-400/20 pt-4">
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Optional rejection reason (if rejecting)..."
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] text-white placeholder:text-slate-300/60 focus:border-amber-400 focus:outline-none"
                />
                <div className="flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleReject(selectedKyc._id)}
                    className="cursor-pointer rounded-xl border border-rose-400/45 bg-rose-500/15 px-4 py-2 text-[12.5px] font-medium text-rose-300 transition hover:bg-rose-500/25"
                  >
                    Reject KYC
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleApprove(selectedKyc._id)}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-5 py-2 text-[12.5px] font-semibold text-[#061233] transition hover:brightness-105"
                  >
                    Approve KYC &amp; Activate
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit KYC Modal */}
      {editingKyc && (
        <div
          onClick={() => setEditingKyc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[490px] overflow-y-auto rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              Edit KYC — {editingKyc.name} ({editingKyc.id})
            </h2>
            <p className="mt-0.5 text-[12px] text-sky-200/80">
              Updates KYC, bank details, and verification status in MongoDB.
            </p>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">PAN Number</label>
                  <input
                    type="text"
                    value={editForm.pan}
                    onChange={(e) => setEditForm((p) => ({ ...p, pan: e.target.value.toUpperCase() }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] uppercase text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Aadhaar Number</label>
                  <input
                    type="text"
                    value={editForm.aadhaar}
                    onChange={(e) => setEditForm((p) => ({ ...p, aadhaar: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Bank Name</label>
                  <input
                    type="text"
                    value={editForm.bankName}
                    onChange={(e) => setEditForm((p) => ({ ...p, bankName: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Account Holder</label>
                  <input
                    type="text"
                    value={editForm.holderName}
                    onChange={(e) => setEditForm((p) => ({ ...p, holderName: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">Account Number</label>
                  <input
                    type="text"
                    value={editForm.accountNo}
                    onChange={(e) => setEditForm((p) => ({ ...p, accountNo: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200">IFSC Code</label>
                  <input
                    type="text"
                    value={editForm.ifsc}
                    onChange={(e) => setEditForm((p) => ({ ...p, ifsc: e.target.value.toUpperCase() }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] uppercase text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11.5px] text-sky-200">KYC Status</label>
                <select
                  value={editForm.kycStatus}
                  onChange={(e) => setEditForm((p) => ({ ...p, kycStatus: e.target.value }))}
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="Pending">Pending</option>
                  <option value="Verified">Verified</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              {editForm.kycStatus === 'Rejected' && (
                <input
                  type="text"
                  value={editForm.rejectionReason}
                  onChange={(e) => setEditForm((p) => ({ ...p, rejectionReason: e.target.value }))}
                  placeholder="Rejection reason..."
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                />
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingKyc(null)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save KYC'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {kycToDelete && (
        <div
          onClick={() => setKycToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Member &amp; KYC?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Permanently delete <strong className="text-white">{kycToDelete.name}</strong> ({kycToDelete.id}) and their KYC record from MongoDB?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setKycToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {actionLoading ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
