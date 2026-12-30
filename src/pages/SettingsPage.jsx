import { useEffect, useMemo, useState } from 'react'
import { Skeleton } from '../components/common/Skeleton'
import { useAppData } from '../hooks/useAppData'
import { adminListCoursesApi } from '../services/courseService'
import {
  adminGetSettingsApi,
  adminResetSettingsApi,
  adminUpdateSettingsApi,
} from '../services/settingService'

const SETTING_TABS = [
  { id: 'general', label: 'General' },
  { id: 'mlm', label: 'MLM & Payout Rules' },
  { id: 'security', label: 'Security' },
  { id: 'notifications', label: 'Notifications' },
]

function ToggleSwitch({ checked, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-sky-400/20 bg-[#051233]/70 px-4 py-3">
      <div>
        <p className="text-[13.5px] font-medium text-white">{label}</p>
        {description && (
          <p className="mt-0.5 text-[11.5px] text-slate-300/75">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition ${
          checked ? 'bg-gradient-to-r from-[#f8d568] to-[#eab308]' : 'bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#061233] shadow transition ${
            checked ? 'left-[22px]' : 'left-0.5 bg-slate-200'
          }`}
        />
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const { session, changeAdminPassword } = useAppData()
  const token = session?.token

  const [loadedToken, setLoadedToken] = useState(null)
  const loading = Boolean(token && loadedToken !== token)

  const [activeTab, setActiveTab] = useState('general')
  const [courses, setCourses] = useState([])
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [showOverviewModal, setShowOverviewModal] = useState(false)

  const [general, setGeneral] = useState({
    platformName: 'NetGain Affiliate',
    supportEmail: 'support@netgainaffiliate.com',
    supportPhone: '+91 91409 12345',
    currency: 'INR (₹)',
    maintenanceMode: false,
  })

  const [mlm, setMlm] = useState({
    directPct: 20,
    matchingPct: 10,
    levelMaxPct: 10,
    weeklyBonusPct: 2,
    leadershipBonusPct: 5,
    tdsPct: 2,
    adminChargePct: 0,
    minWithdrawal: 100,
    rankDirectsRequired: 10,
    autoApprovePayout: false,
  })

  const [security, setSecurity] = useState({
    otpLogin: true,
    sessionTimeout: '30 mins',
    currentPassword: '',
    newPassword: '',
  })

  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    smsAlerts: true,
    newMemberAlert: true,
    withdrawalAlert: true,
  })

  const applySettings = (s) => {
    if (!s) return
    if (s.general) setGeneral((p) => ({ ...p, ...s.general }))
    if (s.mlm) setMlm((p) => ({ ...p, ...s.mlm }))
    if (s.security) {
      setSecurity((p) => ({
        ...p,
        otpLogin: s.security.otpLogin ?? p.otpLogin,
        sessionTimeout: s.security.sessionTimeout ?? p.sessionTimeout,
      }))
    }
    if (s.notifications) setNotifications((p) => ({ ...p, ...s.notifications }))
  }

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminGetSettingsApi(token),
      adminListCoursesApi(token).catch(() => ({ courses: [] })),
    ])
      .then(([setRes, courseRes]) => {
        if (!active) return
        applySettings(setRes.settings)
        setCourses(courseRes.courses || [])
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', text: err?.message || 'Failed to load settings.' })
        }
      })
      .finally(() => {
        if (active) setLoadedToken(token)
      })
    return () => {
      active = false
    }
  }, [token])

  const courseCountsByTier = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published')
    return {
      Basic: published.filter((c) => c.package === 'Basic').length,
      Standard: published.filter((c) => c.package === 'Basic' || c.package === 'Standard').length,
      Premium: published.length,
    }
  }, [courses])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token) return
    setFeedback(null)
    setSaving(true)

    try {
      if (activeTab === 'security' && (security.currentPassword || security.newPassword)) {
        await changeAdminPassword(security.currentPassword, security.newPassword)
        setSecurity((p) => ({ ...p, currentPassword: '', newPassword: '' }))
      }

      const res = await adminUpdateSettingsApi(token, {
        general,
        mlm,
        security: {
          otpLogin: security.otpLogin,
          sessionTimeout: security.sessionTimeout,
        },
        notifications,
      })
      applySettings(res.settings)
      setFeedback({ type: 'success', text: res.message || 'Settings saved to MongoDB.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to save settings.' })
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefaults = async () => {
    if (!token) return
    setResetting(true)
    setFeedback(null)
    try {
      const res = await adminResetSettingsApi(token)
      applySettings(res.settings)
      setFeedback({ type: 'success', text: res.message || 'Reset to PDF defaults.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Reset failed.' })
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight text-white sm:text-[23px]">
            System Settings
          </h1>
          <p className="mt-0.5 text-[12.5px] font-normal text-sky-200/80">
            Persistent MongoDB platform preferences, NetGain PDF rules, and security
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOverviewModal(true)}
            className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2 text-[12.5px] font-medium text-sky-200 transition hover:bg-[#0d2a73]/80"
          >
            View Summary
          </button>
          <button
            type="button"
            disabled={resetting}
            onClick={handleResetDefaults}
            className="cursor-pointer rounded-xl border border-amber-400/45 bg-amber-400/15 px-3.5 py-2 text-[12.5px] font-medium text-[#fbbf24] transition hover:bg-amber-400/25 disabled:opacity-50"
          >
            {resetting ? 'Resetting...' : 'Reset PDF Defaults'}
          </button>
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

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-2 backdrop-blur-md">
        {SETTING_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer rounded-xl px-4 py-2 text-[12.5px] transition ${
                isActive
                  ? 'bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] font-semibold text-[#061233] shadow-[0_4px_14px_rgba(234,179,8,0.3)]'
                  : 'font-medium text-slate-200/85 hover:bg-sky-400/10 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Settings Form Card */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-6 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md"
      >
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-48" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'general' && (
              <div className="space-y-4">
                <h2 className="text-[16px] font-semibold text-white">General Configuration</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Platform Name</label>
                    <input
                      type="text"
                      value={general.platformName}
                      onChange={(e) => setGeneral((p) => ({ ...p, platformName: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Support Email</label>
                    <input
                      type="email"
                      value={general.supportEmail}
                      onChange={(e) => setGeneral((p) => ({ ...p, supportEmail: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Support Phone</label>
                    <input
                      type="text"
                      value={general.supportPhone}
                      onChange={(e) => setGeneral((p) => ({ ...p, supportPhone: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Default Currency</label>
                    <select
                      value={general.currency}
                      onChange={(e) => setGeneral((p) => ({ ...p, currency: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option>INR (₹)</option>
                      <option>USD ($)</option>
                    </select>
                  </div>
                </div>

                <ToggleSwitch
                  label="Maintenance Mode"
                  description="Temporarily disable member login while performing system updates."
                  checked={general.maintenanceMode}
                  onChange={(val) => setGeneral((p) => ({ ...p, maintenanceMode: val }))}
                />
              </div>
            )}

            {activeTab === 'mlm' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[16px] font-semibold text-white">MLM &amp; Payout Rules (PDF Linked)</h2>
                  <span className="text-[11.5px] text-sky-200/80">
                    Courses: Basic ({courseCountsByTier.Basic}) • Standard ({courseCountsByTier.Standard}) • Premium ({courseCountsByTier.Premium})
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Direct Referral (%)</label>
                    <input
                      type="number"
                      value={mlm.directPct}
                      onChange={(e) => setMlm((p) => ({ ...p, directPct: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Matching Income (%)</label>
                    <input
                      type="number"
                      value={mlm.matchingPct}
                      onChange={(e) => setMlm((p) => ({ ...p, matchingPct: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Level Income Max (%)</label>
                    <input
                      type="number"
                      value={mlm.levelMaxPct}
                      onChange={(e) => setMlm((p) => ({ ...p, levelMaxPct: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Weekly Bonus (% CTO)</label>
                    <input
                      type="number"
                      value={mlm.weeklyBonusPct}
                      onChange={(e) => setMlm((p) => ({ ...p, weeklyBonusPct: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Leadership Bonus (% CTO)</label>
                    <input
                      type="number"
                      value={mlm.leadershipBonusPct}
                      onChange={(e) => setMlm((p) => ({ ...p, leadershipBonusPct: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Minimum Withdrawal (₹)</label>
                    <input
                      type="number"
                      value={mlm.minWithdrawal}
                      onChange={(e) => setMlm((p) => ({ ...p, minWithdrawal: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">TDS Deduction (%)</label>
                    <input
                      type="number"
                      value={mlm.tdsPct}
                      onChange={(e) => setMlm((p) => ({ ...p, tdsPct: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Rank Qualification Directs</label>
                    <input
                      type="number"
                      value={mlm.rankDirectsRequired}
                      onChange={(e) => setMlm((p) => ({ ...p, rankDirectsRequired: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] tabular-nums text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <ToggleSwitch
                  label="Auto-Approve Verified Payouts"
                  description="Automatically queue KYC-verified withdrawal requests for instant payout."
                  checked={mlm.autoApprovePayout}
                  onChange={(val) => setMlm((p) => ({ ...p, autoApprovePayout: val }))}
                />
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <h2 className="text-[16px] font-semibold text-white">Security &amp; Access Control</h2>

                <ToggleSwitch
                  label="Two-Step OTP Verification"
                  description="Require OTP confirmation for Super Admin login and large payout approvals."
                  checked={security.otpLogin}
                  onChange={(val) => setSecurity((p) => ({ ...p, otpLogin: val }))}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Session Timeout</label>
                    <select
                      value={security.sessionTimeout}
                      onChange={(e) => setSecurity((p) => ({ ...p, sessionTimeout: e.target.value }))}
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/90 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option>15 mins</option>
                      <option>30 mins</option>
                      <option>1 hour</option>
                      <option>Never</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">Current Password</label>
                    <input
                      type="password"
                      value={security.currentPassword}
                      onChange={(e) => setSecurity((p) => ({ ...p, currentPassword: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] text-sky-200/85">New Password</label>
                    <input
                      type="password"
                      value={security.newPassword}
                      onChange={(e) => setSecurity((p) => ({ ...p, newPassword: e.target.value }))}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-3">
                <h2 className="mb-2 text-[16px] font-semibold text-white">Notification Preferences</h2>
                <ToggleSwitch
                  label="Email Notifications"
                  description="Send transactional receipts, KYC updates, and weekly income summaries via email."
                  checked={notifications.emailAlerts}
                  onChange={(val) => setNotifications((p) => ({ ...p, emailAlerts: val }))}
                />
                <ToggleSwitch
                  label="SMS &amp; WhatsApp Alerts"
                  description="Deliver instant payout and joining alerts to registered mobile numbers."
                  checked={notifications.smsAlerts}
                  onChange={(val) => setNotifications((p) => ({ ...p, smsAlerts: val }))}
                />
                <ToggleSwitch
                  label="New Member Joining Alerts"
                  description="Notify Super Admin whenever a new member joins the network."
                  checked={notifications.newMemberAlert}
                  onChange={(val) => setNotifications((p) => ({ ...p, newMemberAlert: val }))}
                />
                <ToggleSwitch
                  label="Withdrawal Request Alerts"
                  description="Immediate alert when any member submits a payout request."
                  checked={notifications.withdrawalAlert}
                  onChange={(val) => setNotifications((p) => ({ ...p, withdrawalAlert: val }))}
                />
              </div>
            )}

            <div className="mt-6 flex justify-end border-t border-sky-400/20 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] px-6 py-2.5 text-[13px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105 disabled:opacity-60"
              >
                {saving ? 'Saving to MongoDB...' : 'Save Settings'}
              </button>
            </div>
          </>
        )}
      </form>

      {/* View Summary Modal */}
      {showOverviewModal && (
        <div
          onClick={() => setShowOverviewModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#0a235e]/98 via-[#06153d]/98 to-[#030b22] p-6 text-white shadow-[0_0_40px_rgba(56,189,248,0.24)]"
          >
            <h3 className="text-[18px] font-semibold text-white">Active Platform Configuration</h3>
            <div className="mt-4 space-y-2 rounded-xl border border-sky-400/20 bg-[#081c4f]/70 p-4 text-[12.5px]">
              <p><span className="text-slate-400">Platform:</span> {general.platformName} ({general.currency})</p>
              <p><span className="text-slate-400">Support:</span> {general.supportEmail} • {general.supportPhone}</p>
              <p><span className="text-slate-400">Direct / Matching:</span> {mlm.directPct}% / {mlm.matchingPct}%</p>
              <p><span className="text-slate-400">Weekly / Leadership CTO:</span> {mlm.weeklyBonusPct}% / {mlm.leadershipBonusPct}%</p>
              <p><span className="text-slate-400">Min Withdrawal / TDS:</span> ₹{mlm.minWithdrawal} / {mlm.tdsPct}%</p>
              <p><span className="text-slate-400">Rank Directs Req:</span> {mlm.rankDirectsRequired} Directs</p>
            </div>
            <button
              type="button"
              onClick={() => setShowOverviewModal(false)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] py-2 text-[12.5px] font-semibold text-[#061233]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
