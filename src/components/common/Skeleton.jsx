export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-gradient-to-r from-sky-400/10 via-sky-300/20 to-sky-400/10 ${className}`}
      aria-hidden="true"
    />
  )
}
