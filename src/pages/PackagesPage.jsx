import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import {
  adminCreatePackageApi,
  adminDeletePackageApi,
  adminListPackagesApi,
  adminSyncPdfPackagesApi,
  adminUpdatePackageApi,
} from '../services/packageService'

const OFFICIAL_COURSES = [
  'Social Media Growth',
  'Canva & AI Design',
  'Personal Branding',
  'AI Mastery',
  'Digital Marketing',
  'No-Code Website & App Building',
  'UI/UX Design',
  'Data Analytics & Power BI',
  'Trading Skills',
]

const EMPTY_FORM = {
  name: '',
  price: 2499,
  pv: 1,
  levelIncomeDepth: 7,
  directPercent: 20,
  matchingPercent: 10,
  dailyCapping: 2500,
  idealFor: '',
  selectedCourses: ['Social Media Growth', 'Canva & AI Design', 'Personal Branding'],
  customFeaturesText: '',
  theme: 'blue',
  popular: false,
  isActive: true,
  sortOrder: 4,
}

export default function PackagesPage() {
  const { session } = useAppData()
  const token = session?.token

  const [packages, setPackages] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const [editingPkg, setEditingPkg] = useState(null)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [pkgToDelete, setPkgToDelete] = useState(null)
  const [modalError, setModalError] = useState('')
  const [formState, setFormState] = useState(EMPTY_FORM)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    adminListPackagesApi(token)
      .then((res) => {
        if (active) setPackages(res.packages || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load packages.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const allFeatureRows = useMemo(() => {
    const seen = new Set(OFFICIAL_COURSES)
    const ordered = [...OFFICIAL_COURSES]
    packages.forEach((pkg) => {
      ;(pkg.features || []).forEach((feat) => {
        if (!seen.has(feat)) {
          seen.add(feat)
          ordered.push(feat)
        }
      })
    })
    return ordered
  }, [packages])

  const stats = useMemo(() => {
    const activeCount = packages.filter((p) => p.isActive !== false).length
    const enrolledTotal = packages.reduce((sum, p) => sum + (p.memberCount || 0), 0)
    const popularPkg = packages.find((p) => p.popular)?.name || packages[0]?.name || '—'
    return {
      total: packages.length,
      active: activeCount,
      enrolledTotal,
      popularPkg,
    }
  }, [packages])

  const openAddModal = () => {
    setModalError('')
    setEditingPkg(null)
    setFormState({
      ...EMPTY_FORM,
      sortOrder: packages.length + 1,
    })
    setIsAddOpen(true)
  }

  const openEditModal = (pkg) => {
    setModalError('')
    setIsAddOpen(false)
    const pkgFeatures = pkg.features || []
    const officialSelected = pkgFeatures.filter((f) => OFFICIAL_COURSES.includes(f))
    const customOnly = pkgFeatures.filter((f) => !OFFICIAL_COURSES.includes(f))

    setEditingPkg(pkg)
    setFormState({
      name: pkg.name,
      price: pkg.priceValue ?? 2499,
      pv: pkg.pvValue ?? 1,
      levelIncomeDepth: pkg.levelIncomeDepth ?? 7,
      directPercent: pkg.directPercent ?? 20,
      matchingPercent: pkg.matchingPercent ?? 10,
      dailyCapping: pkg.dailyCappingValue ?? 2500,
      idealFor: pkg.idealFor || '',
      selectedCourses: officialSelected,
      customFeaturesText: customOnly.join(', '),
      theme: pkg.theme || 'blue',
      popular: Boolean(pkg.popular),
      isActive: pkg.isActive !== false,
      sortOrder: pkg.sortOrder ?? 1,
    })
  }

  const closeModal = () => {
    setEditingPkg(null)
    setIsAddOpen(false)
    setModalError('')
  }

  const toggleCourse = (course) => {
    setFormState((prev) => {
      const exists = prev.selectedCourses.includes(course)
      return {
        ...prev,
        selectedCourses: exists
          ? prev.selectedCourses.filter((c) => c !== course)
          : [...prev.selectedCourses, course],
      }
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token) return
    setModalError('')

    const customFeatures = formState.customFeaturesText
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean)

    const features = [...formState.selectedCourses, ...customFeatures]
    if (!formState.name.trim()) {
      setModalError('Package name is required.')
      return
    }
    if (features.length === 0) {
      setModalError('Select at least one course or feature for this package.')
      return
    }

    const payload = {
      name: formState.name.trim(),
      price: Number(formState.price),
      pv: Number(formState.pv),
      levelIncomeDepth: Number(formState.levelIncomeDepth),
      directPercent: Number(formState.directPercent),
      matchingPercent: Number(formState.matchingPercent),
      dailyCapping: Number(formState.dailyCapping),
      idealFor: formState.idealFor.trim(),
      features,
      theme: formState.theme,
      popular: formState.popular,
      isActive: formState.isActive,
      sortOrder: Number(formState.sortOrder),
    }

    setSaving(true)
    try {
      if (editingPkg) {
        const res = await adminUpdatePackageApi(token, editingPkg._id, payload)
        setPackages((prev) =>
          prev.map((p) => (p._id === editingPkg._id ? res.package : p)),
        )
        setFeedback({ type: 'success', text: res.message || 'Package updated.' })
        setEditingPkg(null)
      } else {
        const res = await adminCreatePackageApi(token, payload)
        setPackages((prev) => [...prev, res.package])
        setFeedback({ type: 'success', text: res.message || 'Package created.' })
        setIsAddOpen(false)
      }
    } catch (err) {
      setModalError(err?.message || 'Failed to save package.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (pkg) => {
    if (!token) return
    setBusyId(pkg._id)
    setFeedback(null)
    try {
      const res = await adminUpdatePackageApi(token, pkg._id, {
        isActive: !(pkg.isActive !== false),
      })
      setPackages((prev) => prev.map((p) => (p._id === pkg._id ? res.package : p)))
      setFeedback({
        type: 'success',
        text: `${pkg.name} is now ${res.package.isActive ? 'Active' : 'Inactive'}.`,
      })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Status update failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !pkgToDelete) return
    setBusyId(pkgToDelete._id)
    setFeedback(null)
    try {
      const res = await adminDeletePackageApi(token, pkgToDelete._id)
      setPackages((prev) => prev.filter((p) => p._id !== pkgToDelete._id))
      setFeedback({ type: 'success', text: res.message || 'Package deleted.' })
      setPkgToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to delete package.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleSyncPdf = async () => {
    if (!token) return
    setBusyId('sync-pdf')
    setFeedback(null)
    try {
      const res = await adminSyncPdfPackagesApi(token)
      setPackages(res.packages || [])
      setFeedback({
        type: 'success',
        text: res.message || 'Synced official NetGain PDF packages.',
      })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Sync failed.' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Course Plans Management
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Plan-based membership course plans, PV rules, and course access stored in MongoDB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busyId === 'sync-pdf'}
            onClick={handleSyncPdf}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 transition hover:border-sky-300/60 hover:bg-[#0d2a73]/80 disabled:opacity-50"
          >
            <svg className="h-4 w-4 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            <span>{busyId === 'sync-pdf' ? 'Syncing...' : 'Sync PDF Plan'}</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Add Package</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[12.5px] ${
            feedback.type === 'error'
              ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
              : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer text-xs opacity-80 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary KPIs */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-sky-200/80">Total Packages</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-12" />
          ) : (
            <p className="mt-0.5 text-[21px] font-semibold tabular-nums text-white">
              {stats.total}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-emerald-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-emerald-200/80">Active Packages</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-12" />
          ) : (
            <p className="mt-0.5 text-[21px] font-semibold tabular-nums text-emerald-300">
              {stats.active}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-amber-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-amber-200/80">Enrolled Members</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-16" />
          ) : (
            <p className="mt-0.5 text-[21px] font-semibold tabular-nums text-[#fbbf24]">
              {stats.enrolledTotal.toLocaleString('en-IN')}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-sky-200/80">Popular Tier</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-24" />
          ) : (
            <p className="mt-0.5 truncate text-[21px] font-semibold text-white">
              {stats.popularPkg}
            </p>
          )}
        </div>
      </section>

      {/* Package Cards Grid */}
      {loading ? (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={`pkg-sk-${idx}`}
              className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-6"
            >
              <Skeleton className="mx-auto h-7 w-32" />
              <Skeleton className="mx-auto mt-3 h-10 w-28" />
              <Skeleton className="mt-6 h-16 w-full" />
              <Skeleton className="mt-4 h-36 w-full" />
            </div>
          ))}
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {packages.map((pkg) => {
            const isGold = pkg.theme === 'gold'
            const isInactive = pkg.isActive === false
            const isBusy = busyId === pkg._id

            return (
              <div
                key={pkg._id}
                className={`relative flex flex-col justify-between rounded-2xl border p-6 text-center backdrop-blur-md transition hover:-translate-y-0.5 ${
                  isGold
                    ? 'border-[#fbbf24]/75 bg-gradient-to-b from-[#85580f]/60 via-[#422b09]/80 to-[#181006]/95 shadow-[0_0_32px_rgba(251,191,36,0.22)]'
                    : 'border-sky-400/55 bg-gradient-to-b from-[#0d3b9e]/65 via-[#07205d]/82 to-[#041238]/95 shadow-[0_0_26px_rgba(56,189,248,0.18)]'
                } ${isInactive ? 'opacity-65' : ''}`}
              >
                {/* Badges */}
                <div className="absolute -top-3 right-4 flex items-center gap-1.5">
                  {isInactive && (
                    <span className="rounded-full border border-rose-400/60 bg-rose-950/90 px-2.5 py-0.5 text-[10.5px] font-semibold text-rose-200">
                      Inactive
                    </span>
                  )}
                  {pkg.popular && (
                    <span className="rounded-full border border-[#fde047]/70 bg-gradient-to-r from-[#f8d568] to-[#d97706] px-3 py-0.5 text-[10.5px] font-semibold text-[#061233] shadow-md">
                      Most Popular
                    </span>
                  )}
                </div>

                <div>
                  {/* Top Icon + Name */}
                  <div className="flex items-center justify-center gap-2">
                    {isGold && (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-300/60 bg-amber-400/20 text-[#fbbf24]">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                          <path d="m2 6 5 4 5-6 5 6 5-4-2 12H4L2 6Z" />
                        </svg>
                      </span>
                    )}
                    <h2 className="text-[21px] font-semibold text-white">
                      {pkg.name}
                    </h2>
                  </div>

                  {/* PV & Price */}
                  <p className="mt-2 text-[14px] font-medium text-sky-200/90">
                    {pkg.pv}
                  </p>
                  <p className="mt-1 text-[30px] font-semibold tracking-tight tabular-nums text-white">
                    {pkg.price}
                  </p>
                  {pkg.idealFor && (
                    <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-300/80">
                      {pkg.idealFor}
                    </p>
                  )}

                  {/* Divider */}
                  <div
                    className={`mx-auto my-4 h-px w-4/5 ${
                      isGold ? 'bg-amber-400/30' : 'bg-sky-400/25'
                    }`}
                  />

                  {/* Direct, Matching & Capping Rules */}
                  <div className="mx-auto mb-4 grid grid-cols-3 gap-1.5 rounded-xl border border-sky-400/20 bg-[#051233]/70 p-2.5 text-[10.5px]">
                    <div>
                      <p className="text-slate-400">Direct</p>
                      <p className="mt-0.5 font-semibold text-white">
                        {pkg.directIncome}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Matching</p>
                      <p className="mt-0.5 font-semibold text-sky-300">
                        {pkg.matchingIncome}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Cap/Day</p>
                      <p className="mt-0.5 font-semibold text-[#fbbf24]">
                        {pkg.dailyCapping}
                      </p>
                    </div>
                  </div>

                  {/* Strict Plan-Based Features List */}
                  <div className="mx-auto max-w-[270px] text-left">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200/75">
                      Included Courses ({pkg.features?.length || 0})
                    </p>
                    <ul className="space-y-2 text-[13px] text-slate-100">
                      {(pkg.features || []).map((feat) => (
                        <li key={feat} className="flex items-center gap-2.5">
                          <svg
                            className={`h-4 w-4 shrink-0 ${
                              isGold ? 'text-[#fbbf24]' : 'text-emerald-400'
                            }`}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Bottom Levels & Member Count + Actions */}
                <div className="mt-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11.5px] font-medium ${
                        isGold
                          ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                          : 'border-sky-400/35 bg-sky-400/10 text-sky-200'
                      }`}
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2 2 7l10 5 10-5-10-5Zm0 9L2 6v11l10 5 10-5V6l-10 5Z" />
                      </svg>
                      <span>{pkg.levels}</span>
                    </div>

                    <span className="inline-flex items-center rounded-xl border border-slate-400/30 bg-[#051233]/75 px-3 py-1 text-[11.5px] font-medium tabular-nums text-slate-200">
                      {pkg.memberCount ?? 0} Members
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditModal(pkg)}
                      className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] py-2 text-[12.5px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.28)] transition hover:brightness-105 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleActive(pkg)}
                      className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/80 py-2 text-[12px] font-medium text-sky-200 transition hover:bg-[#0d2a73]/90 disabled:opacity-50"
                    >
                      {pkg.isActive !== false ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setPkgToDelete(pkg)}
                      className="cursor-pointer rounded-xl border border-rose-400/40 bg-rose-500/15 py-2 text-[12px] font-medium text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* Dynamic Plan-Based Course & Feature Comparison Matrix */}
      {!loading && packages.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
          <div className="border-b border-sky-400/20 bg-[#081d52]/80 px-5 py-3.5">
            <h2 className="text-[15px] font-semibold text-white">
              Plan-Based Course &amp; Benefit Matrix
            </h2>
            <p className="text-[11.5px] text-sky-200/75">
              Each package unlocks only its assigned courses and level income depth.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-sky-400/20 bg-[#051233]/70 text-[12px] font-medium text-sky-200/85">
                  <th className="px-5 py-3">Learning Course / Benefit</th>
                  {packages.map((pkg) => (
                    <th key={`hdr-${pkg._id}`} className="px-4 py-3 text-center whitespace-nowrap">
                      <span className={pkg.theme === 'gold' ? 'text-[#fbbf24]' : 'text-white'}>
                        {pkg.name}
                      </span>{' '}
                      <span className="text-[11px] text-sky-300/80">({pkg.price})</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/15">
                {allFeatureRows.map((feature) => (
                  <tr key={feature} className="hover:bg-sky-400/5">
                    <td className="px-5 py-2.5 font-medium text-slate-100">
                      {feature}
                    </td>
                    {packages.map((pkg) => {
                      const included = (pkg.features || []).includes(feature)
                      return (
                        <td key={`${pkg._id}-${feature}`} className="px-4 py-2.5 text-center">
                          {included ? (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                              ✓
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
                <tr className="bg-[#081d52]/50 font-medium">
                  <td className="px-5 py-2.5 text-sky-200">Level Income Depth</td>
                  {packages.map((pkg) => (
                    <td key={`lvl-${pkg._id}`} className="px-4 py-2.5 text-center text-[#fbbf24]">
                      {pkg.levels}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Add / Edit Package Modal */}
      {(isAddOpen || editingPkg) && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              {editingPkg ? `Edit ${editingPkg.name} Package` : 'Add New Package'}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-sky-200/80">
              Configure pricing, PV, level income depth, and exact included courses.
            </p>

            {modalError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">Package Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Standard"
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formState.price}
                    onChange={(e) => setFormState((p) => ({ ...p, price: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">PV *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={formState.pv}
                    onChange={(e) => setFormState((p) => ({ ...p, pv: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">Levels</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={formState.levelIncomeDepth}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, levelIncomeDepth: e.target.value }))
                    }
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">Direct %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formState.directPercent}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, directPercent: e.target.value }))
                    }
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">Matching %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formState.matchingPercent}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, matchingPercent: e.target.value }))
                    }
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">Daily Capping (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formState.dailyCapping}
                    onChange={(e) => setFormState((p) => ({ ...p, dailyCapping: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-sky-200/85">Ideal For</label>
                  <input
                    type="text"
                    value={formState.idealFor}
                    onChange={(e) => setFormState((p) => ({ ...p, idealFor: e.target.value }))}
                    placeholder="Students • Creators • Freelancers"
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Plan-Based Course Selection */}
              <div>
                <label className="mb-1.5 block text-[11.5px] font-medium text-sky-200/90">
                  Included Courses (Only selected courses unlock for this package)
                </label>
                <div className="grid grid-cols-1 gap-2 rounded-xl border border-sky-400/25 bg-[#051233]/75 p-3 sm:grid-cols-2">
                  {OFFICIAL_COURSES.map((course) => {
                    const checked = formState.selectedCourses.includes(course)
                    return (
                      <label
                        key={course}
                        className="flex cursor-pointer items-center gap-2 text-[12px] text-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCourse(course)}
                          className="h-3.5 w-3.5 accent-[#eab308]"
                        />
                        <span>{course}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11.5px] text-sky-200/85">
                  Extra Custom Features (optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={formState.customFeaturesText}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, customFeaturesText: e.target.value }))
                  }
                  placeholder="e.g. Priority Support, Live Mentorship"
                  className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[12.5px]">
                <label className="flex cursor-pointer items-center gap-2 text-slate-200">
                  <input
                    type="checkbox"
                    checked={formState.popular}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        popular: e.target.checked,
                        theme: e.target.checked ? 'gold' : 'blue',
                      }))
                    }
                    className="h-4 w-4 accent-[#eab308]"
                  />
                  Highlight as Most Popular (Gold)
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-slate-200">
                  <input
                    type="checkbox"
                    checked={formState.isActive}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-400"
                  />
                  Active Package
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200 transition hover:bg-[#0d2a73]/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] transition hover:brightness-105 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Package Confirmation Modal */}
      {pkgToDelete && (
        <div
          onClick={() => setPkgToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Package?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Delete <strong className="text-white">{pkgToDelete.name}</strong> ({pkgToDelete.price}) from MongoDB?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPkgToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === pkgToDelete._id}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === pkgToDelete._id ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
