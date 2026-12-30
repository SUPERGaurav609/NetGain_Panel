import { useState } from 'react'

const FEATURES = [
  { labelTop: 'Online', labelBottom: 'Education', icon: 'education' },
  { labelTop: 'Affiliate', labelBottom: 'Earnings', icon: 'earnings' },
  { labelTop: 'Global', labelBottom: 'Community', icon: 'community' },
  { labelTop: 'Success', labelBottom: 'Together', icon: 'success' },
]

function FeatureIcon({ type }) {
  const cls = 'h-4 w-4 text-[#f6c445]'
  switch (type) {
    case 'education':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3Zm-6.82 8.95V16c0 2.21 3.05 4 6.82 4s6.82-1.79 6.82-4v-4.05L12 15.65l-6.82-3.7Z" />
        </svg>
      )
    case 'earnings':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 17l6-6 4 4 7-7" />
          <path d="M15 8h5v5" />
          <path d="M4 20h16" />
        </svg>
      )
    case 'community':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5Z" />
        </svg>
      )
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2ZM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8Zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1Z" />
        </svg>
      )
  }
}

export default function LoginPage({ onSuperAdminLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (!email.trim() || !password) {
      setErrorMsg('Please enter email and password.')
      return
    }

    setLoading(true)
    try {
      await onSuperAdminLogin(email, password)
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="grid min-h-screen w-full grid-cols-1 bg-white lg:grid-cols-12">
      {/* Left Full-Height Graphic + Branding Column */}
      <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden bg-[#040d24] lg:col-span-7 lg:min-h-screen">
        <img
          src="/login_bg.png"
          alt="NetGain Affiliate Super Admin"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#020c26]/90 via-[#04143e]/65 to-[#020c26]/30"
        />

        <div className="relative z-10 flex h-full flex-col justify-between px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12">
          <div>
            <img
              src="/netgain_logo.png"
              alt="NetGain Affiliate"
              className="h-14 w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)] sm:h-16"
            />

            <div className="mt-8 max-w-[440px]">
              <h2 className="text-[30px] font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)] sm:text-[38px]">
                Empowering <span className="text-[#fbbf24]">Minds.</span>
                <span className="mt-1 block text-[24px] sm:text-[30px]">
                  Enriching <span className="italic text-[#fbbf24]">Futures.</span>
                </span>
              </h2>
              <p className="mt-2.5 text-[14px] font-medium tracking-wide text-sky-100/95">
                Learn. Apply. Grow. Gain.
              </p>

              <div className="mt-7 grid max-w-[400px] grid-cols-4 gap-3">
                {FEATURES.map((item) => (
                  <div key={item.labelTop} className="flex flex-col items-center text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#eab308]/85 bg-[#071947]/85 shadow-[0_0_14px_rgba(234,179,8,0.3)]">
                      <FeatureIcon type={item.icon} />
                    </div>
                    <span className="mt-1.5 text-[10.5px] font-medium leading-tight text-slate-100">
                      {item.labelTop}
                      <br />
                      {item.labelBottom}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <p className="inline-block border-b-2 border-[#fbbf24]/80 pb-1 text-[15px] font-bold italic tracking-wide text-[#fde047] sm:text-[17px]">
              Super Admin Command Center
            </p>
          </div>
        </div>
      </div>

      {/* Right Full-Height Super Admin Login Form Column */}
      <div className="flex flex-col justify-center bg-white px-6 py-10 sm:px-12 sm:py-14 lg:col-span-5 lg:px-14">
        <div className="mx-auto w-full max-w-[400px]">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3.5 py-1 text-[11.5px] font-semibold text-[#0e4ec7]">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2 4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3Z" />
              </svg>
              Super Admin
            </span>
            <h1 className="mt-3 text-[26px] font-extrabold tracking-tight text-[#0b1f4d] sm:text-[30px]">
              Login to <span className="text-[#0e4ec7]">NetGain Affiliate</span>
            </h1>
            <p className="mt-1.5 text-[13.5px] text-slate-500">
              Sign in to your Super Admin Account
            </p>
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-center text-[12.5px] font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="admin-login-email" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">
                Admin Email Address
              </label>
              <div className="flex h-12 items-center rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 transition focus-within:border-[#0e4ec7] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0e4ec7]/15">
                <svg className="mr-3 h-4.5 w-4.5 shrink-0 text-slate-500" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
                </svg>
                <input
                  id="admin-login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Admin Email Address"
                  autoComplete="email"
                  className="light-autofill h-full w-full bg-transparent text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-login-password" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">
                Password
              </label>
              <div className="flex h-12 items-center rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 transition focus-within:border-[#0e4ec7] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0e4ec7]/15">
                <svg className="mr-3 h-4.5 w-4.5 shrink-0 text-slate-500" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2Zm-7-2a2 2 0 0 1 4 0v2h-4V7Zm2 10a1.5 1.5 0 1 1 1.5-1.5A1.5 1.5 0 0 1 12 17Z" />
                </svg>
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="light-autofill h-full w-full bg-transparent text-[13.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="ml-2 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                >
                  {showPassword ? (
                    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-6.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.17 4.5" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-3 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0e4ec7] to-[#08389a] text-[14.5px] font-bold text-white shadow-[0_8px_22px_rgba(14,78,199,0.28)] transition hover:brightness-105 disabled:opacity-60"
            >
              <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              <span>{loading ? 'Signing in...' : 'Login'}</span>
            </button>
          </form>

          <p className="mt-7 text-center text-[12px] text-slate-400">
            © {new Date().getFullYear()} NetGain Affiliate. All rights reserved.
          </p>
        </div>
      </div>
    </section>
  )
}
