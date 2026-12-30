import { useEffect } from 'react'

export default function LogoutConfirmModal({ isOpen, onCancel, onConfirm }) {
  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onCancel])

  if (!isOpen) return null

  return (
    <div
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-2xl border border-sky-400/40 bg-gradient-to-b from-[#0a235e]/95 via-[#06153d]/95 to-[#030b22]/98 p-6 text-center text-white shadow-[0_0_40px_rgba(56,189,248,0.22),0_20px_50px_rgba(2,6,23,0.8)]"
      >
        {/* Icon Badge */}
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-rose-400/45 bg-rose-500/15 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.25)]">
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </div>

        <h3 id="logout-modal-title" className="mt-4 text-[18px] font-semibold text-white">
          Confirm Logout
        </h3>
        <p className="mt-1.5 text-[13px] font-normal leading-relaxed text-slate-300">
          Are you sure you want to sign out of your Super Admin account?
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-xl border border-sky-400/35 bg-[#081c4f]/70 py-2.5 text-[13px] font-medium text-slate-200 transition hover:border-sky-300/60 hover:bg-[#0d2a73]/80 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-[#f8d568] via-[#eab308] to-[#d97706] py-2.5 text-[13px] font-semibold text-[#061233] shadow-[0_4px_16px_rgba(234,179,8,0.35)] transition hover:brightness-105"
          >
            Yes, Logout
          </button>
        </div>
      </div>
    </div>
  )
}
