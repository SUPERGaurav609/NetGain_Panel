import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import {
  adminAddLessonApi,
  adminCreateCourseApi,
  adminDeleteCourseApi,
  adminDeleteLessonApi,
  adminListCoursesApi,
  adminSyncPdfCoursesApi,
  adminUpdateCourseApi,
} from '../services/courseService'

const ICON_OPTIONS = [
  { value: 'social', label: 'Social Media' },
  { value: 'design', label: 'Canva & Design' },
  { value: 'branding', label: 'Personal Branding' },
  { value: 'ai', label: 'AI Mastery' },
  { value: 'marketing', label: 'Digital Marketing' },
  { value: 'nocode', label: 'No-Code Dev' },
  { value: 'uiux', label: 'UI/UX Design' },
  { value: 'analytics', label: 'Data Analytics' },
  { value: 'trading', label: 'Trading Skills' },
]

function CourseIllustration({ type }) {
  return (
    <div className="relative flex h-[126px] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0b2a75] via-[#071b4d] to-[#040f2e]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.22),transparent_65%)]" />

      {type === 'social' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]" viewBox="0 0 120 80" fill="none">
          <rect x="22" y="14" width="66" height="44" rx="7" fill="#0f2f7a" stroke="#38bdf8" strokeWidth="2" />
          <path d="M36 44l14-14 10 9 16-16" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="92" cy="24" r="10" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.8" />
          <path d="M89 24l2 2 4-4" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {type === 'design' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(251,191,36,0.35)]" viewBox="0 0 120 80" fill="none">
          <rect x="18" y="16" width="52" height="42" rx="6" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
          <rect x="58" y="12" width="44" height="48" rx="6" fill="#78350f" stroke="#fbbf24" strokeWidth="2" />
          <circle cx="80" cy="34" r="10" fill="#fbbf24" fillOpacity="0.25" stroke="#fde047" strokeWidth="2" />
          <path d="M32 38l10-12 8 10" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}

      {type === 'branding' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(129,140,248,0.45)]" viewBox="0 0 120 80" fill="none">
          <circle cx="44" cy="40" r="20" fill="#1e1b4b" stroke="#818cf8" strokeWidth="2.2" />
          <circle cx="44" cy="35" r="6" fill="#38bdf8" />
          <path d="M33 50c2-5 6-7 11-7s9 2 11 7" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="68" y="22" width="34" height="36" rx="6" fill="#0f2f7a" stroke="#38bdf8" strokeWidth="2" />
          <path d="M76 34h18M76 42h12" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}

      {type === 'ai' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]" viewBox="0 0 120 80" fill="none">
          <path d="M60 12 84 22v18c0 15-10 24-24 28-14-4-24-13-24-28V22l24-10Z" fill="#0f2f7a" stroke="#38bdf8" strokeWidth="2.2" />
          <circle cx="60" cy="38" r="9" stroke="#fbbf24" strokeWidth="2.2" />
          <path d="M60 25v4m0 18v4m-13-13h4m18 0h4" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {type === 'marketing' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(168,85,247,0.4)]" viewBox="0 0 120 80" fill="none">
          <rect x="24" y="16" width="72" height="44" rx="7" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="2" />
          <rect x="36" y="42" width="8" height="10" rx="2" fill="#38bdf8" />
          <rect x="50" y="34" width="8" height="18" rx="2" fill="#818cf8" />
          <rect x="64" y="28" width="8" height="24" rx="2" fill="#fbbf24" />
          <rect x="78" y="22" width="8" height="30" rx="2" fill="#34d399" />
        </svg>
      )}

      {type === 'nocode' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]" viewBox="0 0 120 80" fill="none">
          <rect x="18" y="16" width="60" height="42" rx="6" fill="#0f2f7a" stroke="#38bdf8" strokeWidth="2" />
          <rect x="68" y="26" width="32" height="36" rx="5" fill="#081c4f" stroke="#fbbf24" strokeWidth="2" />
          <path d="M36 33l-6 5 6 5m14-10l6 5-6 5" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}

      {type === 'uiux' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]" viewBox="0 0 120 80" fill="none">
          <rect x="20" y="14" width="80" height="50" rx="7" fill="#0f2f7a" stroke="#38bdf8" strokeWidth="2" />
          <rect x="28" y="22" width="26" height="34" rx="4" fill="#1e3a8a" stroke="#fbbf24" strokeWidth="1.8" />
          <rect x="60" y="22" width="32" height="14" rx="3" fill="#38bdf8" fillOpacity="0.25" stroke="#60a5fa" strokeWidth="1.5" />
          <rect x="60" y="42" width="32" height="14" rx="3" fill="#fbbf24" fillOpacity="0.25" stroke="#fbbf24" strokeWidth="1.5" />
        </svg>
      )}

      {type === 'analytics' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(251,191,36,0.4)]" viewBox="0 0 120 80" fill="none">
          <circle cx="52" cy="40" r="22" fill="#0f2f7a" stroke="#38bdf8" strokeWidth="2.2" />
          <path d="M52 18a22 22 0 0 1 22 22H52V18Z" fill="#fbbf24" fillOpacity="0.85" />
          <rect x="80" y="26" width="22" height="30" rx="4" fill="#081c4f" stroke="#60a5fa" strokeWidth="1.8" />
          <path d="M86 36h10M86 44h7" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {type === 'trading' && (
        <svg className="relative h-20 w-32 drop-shadow-[0_0_16px_rgba(52,211,153,0.4)]" viewBox="0 0 120 80" fill="none">
          <rect x="18" y="14" width="84" height="52" rx="7" fill="#081c4f" stroke="#38bdf8" strokeWidth="2" />
          <path d="M32 48v-14M32 28v4M48 44v-18M64 50v-14M80 42v-20" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M28 52 50 38 66 44 88 24" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  )
}

const EMPTY_FORM = {
  title: '',
  tagline: '',
  description: '',
  package: 'Standard',
  icon: 'ai',
  bannerImage: '',
  status: 'Published',
}

function readBannerAsBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'))
      return
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or GIF).'))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Banner image must be smaller than 5 MB.'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      if (file.type === 'image/gif' || file.size <= 350 * 1024) {
        resolve(dataUrl)
        return
      }
      const img = new Image()
      img.onerror = () => resolve(dataUrl)
      img.onload = () => {
        const maxWidth = 960
        const scale = img.width > maxWidth ? maxWidth / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(dataUrl)
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/webp', 0.85))
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

export default function CoursesPage() {
  const { session } = useAppData()
  const token = session?.token

  const [courses, setCourses] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState('All Tiers')
  const [statusFilter, setStatusFilter] = useState('All Status')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [formState, setFormState] = useState(EMPTY_FORM)
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)

  const [selectedCourse, setSelectedCourse] = useState(null)
  const [newLessonTitle, setNewLessonTitle] = useState('')
  const [newLessonDuration, setNewLessonDuration] = useState('15 min')
  const [lessonBusy, setLessonBusy] = useState(false)

  const [courseToDelete, setCourseToDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    adminListCoursesApi(token)
      .then((res) => {
        if (active) setCourses(res.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load courses.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const stats = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published').length
    const draft = courses.length - published
    const totalLessons = courses.reduce((sum, c) => sum + (c.lessonsCount || c.lessons?.length || 0), 0)
    return { total: courses.length, published, draft, totalLessons }
  }, [courses])

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase()
    return courses.filter((c) => {
      const matchesSearch =
        !q ||
        (c.title || '').toLowerCase().includes(q) ||
        (c.tagline || '').toLowerCase().includes(q)
      const matchesTier = tierFilter === 'All Tiers' || c.package === tierFilter
      const matchesStatus = statusFilter === 'All Status' || c.status === statusFilter
      return matchesSearch && matchesTier && matchesStatus
    })
  }, [courses, search, tierFilter, statusFilter])

  const openAddModal = () => {
    setEditingCourse(null)
    setModalError('')
    setFormState(EMPTY_FORM)
    setIsModalOpen(true)
  }

  const openEditModal = (course, e) => {
    e?.stopPropagation()
    setEditingCourse(course)
    setModalError('')
    setFormState({
      title: course.title || '',
      tagline: course.tagline || '',
      description: course.description || '',
      package: course.package || 'Basic',
      icon: course.icon || 'ai',
      bannerImage: course.bannerImage || '',
      status: course.status || 'Published',
    })
    setIsModalOpen(true)
  }

  const handleBannerChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setModalError('')
    try {
      const base64 = await readBannerAsBase64(file)
      setFormState((p) => ({ ...p, bannerImage: base64 }))
    } catch (err) {
      setModalError(err?.message || 'Could not process banner image.')
    }
  }

  const handleSaveCourse = async (e) => {
    e.preventDefault()
    if (!token) return
    setModalError('')
    if (!formState.title.trim()) {
      setModalError('Course title is required.')
      return
    }

    setSaving(true)
    try {
      if (editingCourse) {
        const res = await adminUpdateCourseApi(token, editingCourse._id, formState)
        setCourses((prev) =>
          prev.map((c) => (c._id === editingCourse._id ? res.course : c)),
        )
        if (selectedCourse?._id === editingCourse._id) {
          setSelectedCourse(res.course)
        }
        setFeedback({ type: 'success', text: res.message || 'Course updated.' })
      } else {
        const res = await adminCreateCourseApi(token, formState)
        setCourses((prev) => [...prev, res.course])
        setFeedback({ type: 'success', text: res.message || 'Course created.' })
      }
      setIsModalOpen(false)
    } catch (err) {
      setModalError(err?.message || 'Failed to save course.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (course, e) => {
    e.stopPropagation()
    if (!token) return
    const nextStatus = course.status === 'Published' ? 'Draft' : 'Published'
    setBusyId(course._id)
    try {
      const res = await adminUpdateCourseApi(token, course._id, { status: nextStatus })
      setCourses((prev) => prev.map((c) => (c._id === course._id ? res.course : c)))
      setFeedback({ type: 'success', text: `${course.title} is now ${nextStatus}.` })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to update status.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleSyncPdf = async () => {
    if (!token) return
    setBusyId('sync-pdf')
    setFeedback(null)
    try {
      const res = await adminSyncPdfCoursesApi(token)
      setCourses(res.courses || [])
      setFeedback({
        type: 'success',
        text: res.message || 'Synced all 9 official PDF courses to MongoDB.',
      })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Sync failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!token || !courseToDelete) return
    setBusyId(courseToDelete._id)
    try {
      const res = await adminDeleteCourseApi(token, courseToDelete._id)
      setCourses((prev) => prev.filter((c) => c._id !== courseToDelete._id))
      if (selectedCourse?._id === courseToDelete._id) {
        setSelectedCourse(null)
      }
      setFeedback({ type: 'success', text: res.message || 'Course deleted.' })
      setCourseToDelete(null)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Delete failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const handleAddLesson = async (e) => {
    e.preventDefault()
    if (!token || !selectedCourse || !newLessonTitle.trim()) return
    setLessonBusy(true)
    try {
      const res = await adminAddLessonApi(token, selectedCourse._id, {
        title: newLessonTitle.trim(),
        duration: newLessonDuration.trim() || '15 min',
      })
      setCourses((prev) =>
        prev.map((c) => (c._id === selectedCourse._id ? res.course : c)),
      )
      setSelectedCourse(res.course)
      setNewLessonTitle('')
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to add lesson.' })
    } finally {
      setLessonBusy(false)
    }
  }

  const handleDeleteLesson = async (lessonId) => {
    if (!token || !selectedCourse || !lessonId) return
    setLessonBusy(true)
    try {
      const res = await adminDeleteLessonApi(token, selectedCourse._id, lessonId)
      setCourses((prev) =>
        prev.map((c) => (c._id === selectedCourse._id ? res.course : c)),
      )
      setSelectedCourse(res.course)
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to remove lesson.' })
    } finally {
      setLessonBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            Courses Management
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Manage all 9 PDF courses, package eligibility, and lessons in MongoDB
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
            <span>{busyId === 'sync-pdf' ? 'Syncing...' : 'Sync PDF Courses'}</span>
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
            <span>Add Course</span>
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

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-sky-200/80">Total Courses</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-12" />
          ) : (
            <p className="mt-0.5 text-[21px] font-semibold tabular-nums text-white">
              {stats.total}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-emerald-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-emerald-200/80">Published</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-12" />
          ) : (
            <p className="mt-0.5 text-[21px] font-semibold tabular-nums text-emerald-300">
              {stats.published}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-amber-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-amber-200/80">Drafts</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-12" />
          ) : (
            <p className="mt-0.5 text-[21px] font-semibold tabular-nums text-[#fbbf24]">
              {stats.draft}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-sky-400/40 bg-[#061742]/80 p-3.5 backdrop-blur-md">
          <p className="text-[12px] text-sky-200/80">Total Lessons</p>
          {loading ? (
            <Skeleton className="mt-1.5 h-6 w-16" />
          ) : (
            <p className="mt-0.5 text-[21px] font-semibold tabular-nums text-white">
              {stats.totalLessons}
            </p>
          )}
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-3 shadow-[0_0_20px_rgba(37,99,235,0.14)] backdrop-blur-md">
        <div className="flex min-w-[220px] flex-1 items-center gap-2.5 rounded-xl border border-sky-400/30 bg-[#081c4f]/80 px-3.5 py-2">
          <svg className="h-4 w-4 shrink-0 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses by title or tagline..."
            className="w-full bg-transparent text-[13px] text-white placeholder:text-slate-300/70 focus:outline-none"
          />
        </div>

        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          aria-label="Filter by package tier"
          className="cursor-pointer rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
        >
          <option value="All Tiers">All Tiers</option>
          <option value="Basic">Basic</option>
          <option value="Standard">Standard</option>
          <option value="Premium">Premium</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="cursor-pointer rounded-xl border border-sky-400/30 bg-[#081c4f]/90 px-3.5 py-2 text-[12.5px] font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
        >
          <option value="All Status">All Status</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
        </select>
      </section>

      {/* Course Cards Grid */}
      {loading ? (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={`c-sk-${i}`} className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-4">
              <Skeleton className="h-[110px] w-full" />
              <Skeleton className="mt-3 h-5 w-40" />
              <Skeleton className="mt-2 h-4 w-24" />
            </div>
          ))}
        </section>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-10 text-center text-[13.5px] text-slate-300">
          No courses match your current search or filter.
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => {
            const isBusy = busyId === course._id
            const tierBadge =
              course.package === 'Premium'
                ? 'border-amber-400/45 bg-amber-400/15 text-[#fbbf24]'
                : course.package === 'Standard'
                  ? 'border-sky-400/45 bg-sky-400/15 text-sky-200'
                  : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'

            return (
              <div
                key={course._id}
                onClick={() => setSelectedCourse(course)}
                className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0b2a73]/65 via-[#061845]/85 to-[#041030]/95 shadow-[0_0_24px_rgba(37,99,235,0.16)] transition hover:-translate-y-0.5 hover:border-sky-300/70"
              >
                <div>
                  {course.bannerImage ? (
                    <div className="relative h-[126px] w-full overflow-hidden bg-[#040f2e]">
                      <img
                        src={course.bannerImage}
                        alt={course.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061845]/80 via-transparent to-transparent" />
                    </div>
                  ) : (
                    <CourseIllustration type={course.icon} />
                  )}
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${tierBadge}`}>
                        {course.package} Tier
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => handleToggleStatus(course, e)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-0.5 text-[11px] font-medium transition disabled:opacity-50 ${
                          course.status === 'Published'
                            ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                            : 'border-amber-400/45 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                        }`}
                      >
                        {course.status}
                      </button>
                    </div>

                    <h2 className="mt-2.5 truncate text-[16px] font-semibold text-white group-hover:text-[#fde047]">
                      {course.title}
                    </h2>
                    {course.tagline && (
                      <p className="mt-0.5 truncate text-[11.5px] text-sky-200/80">
                        {course.tagline}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-sky-400/15 bg-[#051233]/70 px-4 py-2.5">
                  <span className="text-[12px] font-medium tabular-nums text-sky-200/85">
                    {course.lessonsCount ?? course.lessons?.length ?? 0} Lessons
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedCourse(course)
                      }}
                      className="cursor-pointer rounded-lg border border-sky-400/35 bg-sky-400/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 transition hover:bg-sky-400/25"
                    >
                      Lessons
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(e) => openEditModal(course, e)}
                      className="cursor-pointer rounded-lg border border-amber-400/45 bg-amber-400/15 px-2.5 py-1 text-[11px] font-medium text-[#fbbf24] transition hover:bg-amber-400/25 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation()
                        setCourseToDelete(course)
                      }}
                      aria-label={`Delete ${course.title}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* Add / Edit Course Modal */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[500px] overflow-y-auto rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.22)]"
          >
            <h2 className="text-[18px] font-semibold text-white">
              {editingCourse ? `Edit ${editingCourse.title}` : 'Add New Course'}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-sky-200/80">
              Changes are saved directly to MongoDB.
            </p>

            {modalError && (
              <div className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-[12px] text-rose-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSaveCourse} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={formState.title}
                onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                placeholder="Course Title *"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={formState.tagline}
                onChange={(e) => setFormState((p) => ({ ...p, tagline: e.target.value }))}
                placeholder="Tagline (e.g. Build Your Digital Presence)"
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />
              <textarea
                rows={3}
                value={formState.description}
                onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                placeholder="Course description..."
                className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2.5">
                <select
                  value={formState.package}
                  onChange={(e) => setFormState((p) => ({ ...p, package: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="Basic">Basic Tier</option>
                  <option value="Standard">Standard Tier</option>
                  <option value="Premium">Premium Tier</option>
                </select>
                <select
                  value={formState.icon}
                  onChange={(e) => setFormState((p) => ({ ...p, icon: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <select
                  value={formState.status}
                  onChange={(e) => setFormState((p) => ({ ...p, status: e.target.value }))}
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3 py-2.5 text-[12.5px] text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>

              {/* Course Banner Upload (Base64) */}
              <div className="rounded-xl border border-sky-400/30 bg-[#081c4f]/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[12.5px] font-medium text-white">Course Banner Image</p>
                    <p className="text-[11px] text-sky-200/70">
                      Saved as Base64 in MongoDB (PNG, JPG, WebP up to 5 MB)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {formState.bannerImage && (
                      <button
                        type="button"
                        onClick={() => setFormState((p) => ({ ...p, bannerImage: '' }))}
                        className="cursor-pointer rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
                      >
                        Remove
                      </button>
                    )}
                    <label className="cursor-pointer rounded-lg border border-sky-400/40 bg-sky-400/15 px-3 py-1.5 text-[11.5px] font-medium text-sky-200 transition hover:bg-sky-400/25">
                      {formState.bannerImage ? 'Change Banner' : 'Upload Banner'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleBannerChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {formState.bannerImage ? (
                  <div className="mt-2.5 overflow-hidden rounded-lg border border-sky-400/25 bg-[#040f2e]">
                    <img
                      src={formState.bannerImage}
                      alt="Course banner preview"
                      className="h-28 w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="mt-2.5 overflow-hidden rounded-lg border border-dashed border-sky-400/25">
                    <CourseIllustration type={formState.icon} />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 px-4 py-2 text-[12.5px] font-medium text-slate-200 transition hover:bg-[#0d2a73]/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] transition hover:brightness-105 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course View & Lessons Manager Modal */}
      {selectedCourse && (
        <div
          onClick={() => setSelectedCourse(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-sky-400/20 pb-3.5">
              <div>
                <h3 className="text-[18px] font-semibold text-white">
                  {selectedCourse.title}
                </h3>
                <p className="mt-0.5 text-[12px] text-sky-200/80">
                  {selectedCourse.package} Package • {selectedCourse.lessons?.length || 0} Lessons • {selectedCourse.status}
                </p>
                {selectedCourse.description && (
                  <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300">
                    {selectedCourse.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-sky-400/30 bg-[#081c4f]/80 text-slate-300 hover:text-white"
              >
                ✕
              </button>
            </div>

            {selectedCourse.bannerImage && (
              <div className="mt-3.5 overflow-hidden rounded-xl border border-sky-400/25 bg-[#040f2e]">
                <img
                  src={selectedCourse.bannerImage}
                  alt={selectedCourse.title}
                  className="h-36 w-full object-cover"
                />
              </div>
            )}

            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
              {(selectedCourse.lessons || []).length === 0 ? (
                <p className="py-4 text-center text-[12.5px] text-slate-400">
                  No lessons added yet.
                </p>
              ) : (
                (selectedCourse.lessons || []).map((lesson, i) => (
                  <div
                    key={lesson._id || `${lesson.title}-${i}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-3.5 py-2.5 text-[13px]"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-100">
                        <strong className="mr-2 text-[#fbbf24]">0{i + 1}</strong>
                        {lesson.title}
                      </span>
                      <p className="text-[11px] text-sky-300/75">{lesson.duration || '15 min'}</p>
                    </div>
                    {lesson._id && (
                      <button
                        type="button"
                        disabled={lessonBusy}
                        onClick={() => handleDeleteLesson(lesson._id)}
                        className="cursor-pointer rounded-lg border border-rose-400/35 bg-rose-500/15 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddLesson} className="mt-4 flex flex-wrap gap-2 border-t border-sky-400/20 pt-4">
              <input
                type="text"
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                placeholder="New lesson title..."
                className="min-w-[180px] flex-1 rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white placeholder:text-slate-300/70 focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={newLessonDuration}
                onChange={(e) => setNewLessonDuration(e.target.value)}
                placeholder="Duration (e.g. 20 min)"
                className="w-32 rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={lessonBusy}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-4 py-2 text-[12.5px] font-semibold text-[#061233] disabled:opacity-60"
              >
                {lessonBusy ? 'Adding...' : '+ Add Lesson'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Delete Course Confirmation Modal */}
      {courseToDelete && (
        <div
          onClick={() => setCourseToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] rounded-2xl border border-rose-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-center text-white shadow-[0_0_40px_rgba(244,63,94,0.25)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Delete Course?</h3>
            <p className="mt-1.5 text-[13px] text-slate-300">
              Permanently delete <strong className="text-white">{courseToDelete.title}</strong> and its lessons from MongoDB?
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2 text-[12.5px] font-medium text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === courseToDelete._id}
                onClick={handleConfirmDelete}
                className="cursor-pointer rounded-xl bg-rose-600 py-2 text-[12.5px] font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === courseToDelete._id ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
