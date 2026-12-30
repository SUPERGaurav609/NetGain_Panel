import { useEffect, useState } from 'react'
import { Skeleton } from '../../components/common/Skeleton'
import { useAppData } from '../../hooks/useAppData'
import { listPublicCoursesApi } from '../../services/courseService'

const TIER_RANK = { Basic: 1, Standard: 2, Premium: 3 }

export default function MemberLearningPage() {
  const { currentMember } = useAppData()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')
  const [activeCourse, setActiveCourse] = useState(null)
  const [completedIds, setCompletedIds] = useState([])

  useEffect(() => {
    let active = true
    listPublicCoursesApi()
      .then((res) => {
        if (active) setCourses(res.courses || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const userTier = TIER_RANK[currentMember?.package || 'Standard'] || 2

  const filtered = courses.filter((c) => {
    const unlocked = (TIER_RANK[c.package] || 1) <= userTier
    const isDone = completedIds.includes(c._id)
    if (tab === 'unlocked') return unlocked
    if (tab === 'completed') return isDone
    return true
  })

  const toggleCompleted = (courseId) => {
    setCompletedIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    )
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold text-white">04. My Learning</h1>
          <p className="text-[12.5px] text-sky-200/80">
            {courses.length} Official Courses from MongoDB • Unlocked for your{' '}
            <strong className="text-[#fbbf24]">{currentMember?.package || 'Standard'}</strong> course plan
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All Courses' },
            { id: 'unlocked', label: 'Unlocked For Me' },
            { id: 'completed', label: 'Completed' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-[12px] font-medium ${
                tab === t.id
                  ? 'bg-gradient-to-r from-[#f8d568] to-[#eab308] font-semibold text-[#061233]'
                  : 'border border-sky-400/35 bg-[#081c4f]/80 text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const unlocked = (TIER_RANK[course.package] || 1) <= userTier
            const isDone = completedIds.includes(course._id)
            return (
              <div
                key={course._id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-400/35 bg-[#061742]/85"
              >
                <div>
                  {course.bannerImage && (
                    <img
                      src={course.bannerImage}
                      alt={course.title}
                      className="h-32 w-full object-cover"
                    />
                  )}
                  <div className="p-5 pb-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="rounded-full border border-sky-400/35 bg-sky-400/10 px-2.5 py-0.5 text-sky-200">
                        {course.package} Tier
                      </span>
                      <span className={unlocked ? 'text-emerald-400' : 'text-amber-300'}>
                        {unlocked ? 'Unlocked ✓' : 'Upgrade Required 🔒'}
                      </span>
                    </div>
                    <h2 className="mt-3 text-[16px] font-semibold text-white">{course.title}</h2>
                    {course.tagline && (
                      <p className="mt-0.5 text-[11.5px] text-sky-200/80">{course.tagline}</p>
                    )}
                    <p className="mt-1 text-[12px] text-slate-300">
                      {course.lessonsCount ?? course.lessons?.length ?? 0} Video Lessons &amp; Materials
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-2">
                  <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                    <span>Status</span>
                    <span>{isDone ? '100% Completed' : unlocked ? 'Ready to Learn' : 'Locked'}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#041030]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] to-[#eab308]"
                      style={{ width: isDone ? '100%' : unlocked ? '30%' : '0%' }}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setActiveCourse(course)}
                    className={`mt-4 w-full rounded-xl py-2 text-[12.5px] font-semibold transition ${
                      unlocked
                        ? 'cursor-pointer bg-gradient-to-r from-[#f8d568] to-[#eab308] text-[#061233] hover:brightness-105'
                        : 'cursor-not-allowed border border-sky-400/20 bg-[#081c4f]/60 text-slate-400'
                    }`}
                  >
                    {unlocked ? 'Open Course' : `Requires ${course.package} Course`}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {activeCourse && (
        <div
          onClick={() => setActiveCourse(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 to-[#030b22] p-6 text-white"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-semibold text-white">{activeCourse.title}</h3>
                <p className="text-[12px] text-sky-300">
                  {activeCourse.package} Package • {activeCourse.lessons?.length || 0} Lessons
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCourse(null)}
                className="cursor-pointer rounded-lg border border-sky-400/30 px-2.5 py-1 text-slate-300 hover:text-white"
              >
                ✕
              </button>
            </div>

            {activeCourse.bannerImage && (
              <img
                src={activeCourse.bannerImage}
                alt={activeCourse.title}
                className="mt-3 h-36 w-full rounded-xl object-cover"
              />
            )}

            {activeCourse.description && (
              <p className="mt-3 text-[12.5px] leading-relaxed text-slate-300">
                {activeCourse.description}
              </p>
            )}

            <div className="mt-4 space-y-2">
              {(activeCourse.lessons || []).length === 0 ? (
                <p className="py-4 text-center text-[12.5px] text-slate-400">
                  Lessons will appear here soon.
                </p>
              ) : (
                (activeCourse.lessons || []).map((lesson, idx) => (
                  <div
                    key={lesson._id || idx}
                    className="flex items-center justify-between rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-3.5 py-2.5 text-[12.5px]"
                  >
                    <span>
                      <strong className="mr-2 text-[#fbbf24]">0{idx + 1}</strong>
                      {lesson.title}
                    </span>
                    <span className="text-[11px] text-sky-300">{lesson.duration || '15 min'}</span>
                  </div>
                ))
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => toggleCompleted(activeCourse._id)}
                className="cursor-pointer rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-4 py-2 text-[12px] font-medium text-emerald-300"
              >
                {completedIds.includes(activeCourse._id) ? 'Completed ✓' : 'Mark Completed'}
              </button>
              <button
                type="button"
                onClick={() => setActiveCourse(null)}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] px-4 py-2 text-[12px] font-semibold text-[#061233]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
