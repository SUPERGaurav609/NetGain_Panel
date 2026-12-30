import { useState } from 'react'
import { useAppData } from '../../hooks/useAppData'
import { changeMemberPasswordApi, updateMemberMeApi } from '../../services/memberService'

export default function MemberSettingsPage() {
  const { session, currentMember, refreshCurrentMember } = useAppData()
  const token = session?.memberToken

  const [mobile, setMobile] = useState(currentMember?.mobile || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [twoFactor, setTwoFactor] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token) return
    setFeedback(null)
    setSaving(true)
    try {
      if (mobile.trim() && mobile.trim() !== currentMember?.mobile) {
        await updateMemberMeApi(token, { mobile: mobile.trim() })
        await refreshCurrentMember?.()
      }
      if (currentPassword || newPassword) {
        await changeMemberPasswordApi(token, { currentPassword, newPassword })
        setCurrentPassword('')
        setNewPassword('')
      }
      setFeedback({ type: 'success', text: 'Settings updated in MongoDB ✓' })
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to update settings.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[21px] font-semibold text-white">16. Settings</h1>
          <p className="text-[12.5px] text-sky-200/80">
            Update mobile number, password, and security preferences in MongoDB
          </p>
        </div>
        {feedback && (
          <span className={`text-[12.5px] ${feedback.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
            {feedback.text}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-7">
          <h2 className="text-[15.5px] font-semibold text-white">Account &amp; Security</h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <input
              type="email"
              value={currentMember?.email || ''}
              disabled
              className="rounded-xl border border-sky-400/20 bg-[#081c4f]/50 px-3.5 py-2.5 text-[13px] text-slate-400"
            />
            <input
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="Update Mobile"
              className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white"
            />
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Password"
              className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password (min 6 chars)"
              className="rounded-xl border border-sky-400/35 bg-[#081c4f]/80 px-3.5 py-2.5 text-[13px] text-white"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-sky-400/20 bg-[#051233]/70 px-4 py-3 text-[13px]">
            <span className="text-white">Email &amp; Payout Notifications</span>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="h-4 w-4 accent-[#eab308]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-sky-400/20 bg-[#051233]/70 px-4 py-3 text-[13px]">
            <span className="text-white">Two-Factor OTP Security</span>
            <input
              type="checkbox"
              checked={twoFactor}
              onChange={(e) => setTwoFactor(e.target.checked)}
              className="h-4 w-4 accent-[#eab308]"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] to-[#eab308] px-5 py-2 text-[13px] font-semibold text-[#061233] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>

        <div className="space-y-3 rounded-2xl border border-sky-400/35 bg-[#061742]/80 p-5 lg:col-span-5">
          <h2 className="text-[15.5px] font-semibold text-white">Account Session</h2>
          <div className="rounded-xl border border-sky-400/20 bg-[#081c4f]/70 px-4 py-3 text-[12.5px]">
            <p className="font-medium text-white">Member ID: {currentMember?.memberCode || currentMember?.id}</p>
            <p className="mt-0.5 text-[11.5px] text-sky-300">
              Status: {currentMember?.status} • KYC: {currentMember?.kycStatus}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-300">
              Joined: {currentMember?.joinedOn || '-'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
