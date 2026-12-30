import { useEffect, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'

function ProfileSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="flex flex-col items-center rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-6 lg:col-span-4">
        <Skeleton className="h-24 w-24 rounded-full" />
        <Skeleton className="mt-4 h-5 w-36" />
        <Skeleton className="mt-2 h-3.5 w-28" />
        <Skeleton className="mt-5 h-32 w-full" />
      </div>
      <div className="space-y-4 lg:col-span-8">
        <div className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-5">
          <Skeleton className="h-5 w-44" />
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-16 w-full sm:col-span-2" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { adminProfile, fetchAdminProfile, saveAdminProfile, changeAdminPassword } = useAppData()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pwSaving, setPwSaving] = useState(false)
  const [savedBanner, setSavedBanner] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [showAllActivity, setShowAllActivity] = useState(false)
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const [profile, setProfile] = useState({
    fullName: adminProfile?.fullName || 'Super Admin',
    role: adminProfile?.role || 'Chief Administrator',
    email: adminProfile?.email || '',
    mobile: adminProfile?.mobile || '',
    location: adminProfile?.location || 'New Delhi, India',
    bio: adminProfile?.bio || '',
    profileImage: adminProfile?.profileImage || '',
  })

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const data = await fetchAdminProfile()
        if (active && data) {
          setProfile({
            fullName: data.fullName || '',
            role: data.role || '',
            email: data.email || '',
            mobile: data.mobile || '',
            location: data.location || '',
            bio: data.bio || '',
            profileImage: data.profileImage || '',
          })
        }
      } catch (err) {
        if (active) setErrorMsg(err.message || 'Failed to load profile.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [fetchAdminProfile])

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Image size must be under 2MB.')
      return
    }
    setErrorMsg('')
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfile((prev) => ({ ...prev, profileImage: reader.result }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg('')
    setSavedBanner('')
    try {
      await saveAdminProfile({
        fullName: profile.fullName,
        role: profile.role,
        email: profile.email,
        mobile: profile.mobile,
        location: profile.location,
        bio: profile.bio,
        profileImage: profile.profileImage,
      })
      setSavedBanner('Profile, email & image saved to MongoDB ✓')
      setTimeout(() => setSavedBanner(''), 3000)
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSavedBanner('')
    if (passwords.newPassword !== passwords.confirmPassword) {
      setErrorMsg('New password and confirm password do not match.')
      return
    }
    setPwSaving(true)
    try {
      await changeAdminPassword(passwords.currentPassword, passwords.newPassword)
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setSavedBanner('Super Admin password updated successfully ✓')
      setTimeout(() => setSavedBanner(''), 3000)
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update password.')
    } finally {
      setPwSaving(false)
    }
  }

  const initials = (profile.fullName || 'SA')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            My Profile
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Dynamic Super Admin profile synced with MongoDB (Base64 image storage)
          </p>
        </div>

        {savedBanner && (
          <span className="rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-3.5 py-1.5 text-[12.5px] font-medium text-emerald-300">
            {savedBanner}
          </span>
        )}
        {errorMsg && (
          <span className="rounded-xl border border-rose-400/45 bg-rose-500/20 px-3.5 py-1.5 text-[12.5px] font-medium text-rose-200">
            {errorMsg}
          </span>
        )}
      </div>

      {loading ? (
        <ProfileSkeleton />
      ) : (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Profile Summary Card + Base64 Image Upload */}
          <div className="flex flex-col items-center rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0b2a75]/70 via-[#061845]/88 to-[#041030]/95 p-6 text-center shadow-[0_0_24px_rgba(37,99,235,0.16)] backdrop-blur-md lg:col-span-4">
            <div className="relative">
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.fullName}
                  className="h-24 w-24 rounded-full border-2 border-[#fbbf24] object-cover shadow-[0_0_24px_rgba(251,191,36,0.38)]"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#fbbf24] bg-gradient-to-br from-[#fbbf24] to-[#d97706] text-[24px] font-semibold text-[#061233] shadow-[0_0_24px_rgba(251,191,36,0.38)]">
                  {initials}
                </div>
              )}

              <label className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-sky-300/60 bg-[#081c4f] text-[#fbbf24] shadow-md transition hover:bg-[#0d2d7a]">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </label>
            </div>

            <h2 className="mt-4 text-[19px] font-semibold text-white">
              {profile.fullName}
            </h2>
            <p className="text-[12.5px] font-normal text-sky-200/85">
              {profile.role}
            </p>
            <p className="mt-1 text-[11px] tabular-nums text-amber-300">
              ID: {adminProfile?.adminCode || 'NGA-ADMIN-01'}
            </p>

            <div className="mt-5 w-full space-y-2.5 rounded-xl border border-sky-400/20 bg-[#051233]/75 p-4 text-left text-[12.5px]">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Email</span>
                <span className="truncate text-white">{profile.email}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Mobile</span>
                <span className="tabular-nums text-white">{profile.mobile || 'Not set'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Location</span>
                <span className="text-white">{profile.location}</span>
              </div>
            </div>
          </div>

          {/* Right: Edit Profile Form */}
          <div className="space-y-4 lg:col-span-8">
            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md"
            >
              <h2 className="text-[16px] font-semibold text-white">
                Personal Information
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] text-sky-200/85">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.fullName}
                    onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-sky-200/85">
                    Role / Designation
                  </label>
                  <input
                    type="text"
                    value={profile.role}
                    onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-sky-200/85">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-sky-200/85">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={profile.mobile}
                    onChange={(e) => setProfile((p) => ({ ...p, mobile: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] text-sky-200/85">
                    Location
                  </label>
                  <input
                    type="text"
                    value={profile.location}
                    onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[12px] text-sky-200/85">
                    Bio / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={profile.bio}
                    onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-5 py-2 text-[13px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Update Profile'}
                </button>
              </div>
            </form>

            {/* Change Password Card */}
            <form
              onSubmit={handlePasswordSubmit}
              className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md"
            >
              <h2 className="text-[16px] font-semibold text-white">
                Change Password
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <input
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Current Password"
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/60 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="New Password (min 6)"
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/60 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Confirm New Password"
                  className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-300/60 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="cursor-pointer rounded-xl border border-amber-400/50 bg-amber-400/15 px-5 py-2 text-[13px] font-semibold text-[#fbbf24] transition hover:bg-amber-400/25 disabled:opacity-60"
                >
                  {pwSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-white">
                  Recent Login Activity
                </h2>
                {(adminProfile?.loginHistory || []).length > 0 && (
                  <span className="text-[11.5px] text-sky-200/75">
                    Showing {showAllActivity ? adminProfile.loginHistory.length : Math.min(5, adminProfile.loginHistory.length)} of {adminProfile.loginHistory.length}
                  </span>
                )}
              </div>
              <div className="mt-3 space-y-2.5">
                {(adminProfile?.loginHistory || []).length === 0 ? (
                  <p className="text-[12.5px] text-slate-400">
                    No login history recorded yet.
                  </p>
                ) : (
                  <>
                    {(showAllActivity
                      ? adminProfile.loginHistory
                      : adminProfile.loginHistory.slice(0, 5)
                    ).map((item, idx) => (
                      <div
                        key={`${item.loggedInAt}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-4 py-2.5 text-[12.5px]"
                      >
                        <div>
                          <p className="font-medium text-white">{item.device}</p>
                          <p className="text-[11px] text-slate-300/80">
                            IP: {item.ip} • {new Date(item.loggedInAt).toLocaleString()}
                          </p>
                        </div>
                        <span
                          className={`text-[10.5px] font-medium ${
                            idx === 0 ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {idx === 0 ? '● Current Session' : 'Previous'}
                        </span>
                      </div>
                    ))}
                    {adminProfile.loginHistory.length > 5 && (
                      <div className="pt-1 text-center">
                        <button
                          type="button"
                          onClick={() => setShowAllActivity((prev) => !prev)}
                          className="cursor-pointer rounded-xl border border-sky-400/35 bg-sky-400/10 px-4 py-1.5 text-[12px] font-semibold text-sky-200 transition hover:bg-sky-400/20 hover:text-white"
                        >
                          {showAllActivity
                            ? 'Show Less'
                            : `Read More (+${adminProfile.loginHistory.length - 5} more)`}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
