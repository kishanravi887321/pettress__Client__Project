import { Loader2, Sparkles } from 'lucide-react'

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <Loader2 aria-hidden="true" className={`animate-spin ${className}`} />
}

export function TopProgressBar({ active }: { active: boolean }) {
  if (!active) return null

  return (
    <div
      aria-label="Syncing data"
      aria-live="polite"
      role="status"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden bg-[#1B47DB]/12"
    >
      <div className="animate-progress-indeterminate h-full w-2/5 rounded-full bg-gradient-to-r from-[#1B47DB] via-[#6997E4] to-[#1B47DB]" />
      <span className="sr-only">Loading data…</span>
    </div>
  )
}

export function SkeletonBlock({ className = 'h-4 w-24' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block animate-pulse rounded-lg bg-[#232E32]/10 ${className}`}
    />
  )
}

export function PageLoadingScreen({
  label = 'Verifying your session…',
}: {
  label?: string
}) {
  return (
    <main
      aria-live="polite"
      role="status"
      className="flex min-h-screen flex-col items-center justify-center bg-[#EBEBEC] p-6"
    >
      <div className="flex w-full max-w-xs flex-col items-center rounded-[24px] border border-[#232E32]/8 bg-white p-8 text-center shadow-[0_14px_40px_rgba(35,46,50,0.08)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B47DB] text-white shadow-[0_10px_24px_-6px_rgba(27,71,219,0.45)]">
          <Sparkles className="h-6 w-6" />
        </div>
        <div className="mt-5 flex items-center gap-2.5 text-sm font-semibold text-[#232E32]">
          <Spinner className="h-4 w-4 text-[#1B47DB]" />
          <span>{label}</span>
        </div>
        <p className="mt-1.5 text-xs text-[#232E32]/50">
          Connecting securely to Business Desk Rale
        </p>
      </div>
    </main>
  )
}

export function TableSkeletonRows({
  rows = 5,
  columns = 7,
  label = 'Loading records…',
}: {
  rows?: number
  columns?: number
  label?: string
}) {
  return (
    <>
      <tr className="sr-only" role="status" aria-live="polite">
        <td colSpan={columns}>{label}</td>
      </tr>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} aria-hidden="true" className="animate-pulse">
          <td className="py-3.5 pr-4">
            <div className="flex items-center gap-3">
              <span className="h-9 w-9 shrink-0 rounded-xl bg-[#232E32]/10" />
              <div className="space-y-2">
                <span className="block h-3.5 w-32 rounded bg-[#232E32]/12" />
                <span className="block h-2.5 w-44 rounded bg-[#232E32]/8" />
              </div>
            </div>
          </td>
          {Array.from({ length: Math.max(0, columns - 2) }).map((__, colIndex) => (
            <td key={colIndex} className="py-3.5 pr-4">
              <span className="block h-3.5 w-20 rounded bg-[#232E32]/10" />
            </td>
          ))}
          <td className="py-3.5 text-right">
            <span className="ml-auto block h-6 w-16 rounded-full bg-[#232E32]/10" />
          </td>
        </tr>
      ))}
    </>
  )
}

export function CardListSkeleton({
  count = 4,
  columnsClass = 'grid-cols-1 md:grid-cols-2',
  label = 'Loading entries…',
}: {
  count?: number
  columnsClass?: string
  label?: string
}) {
  return (
    <div role="status" aria-live="polite" className={`mt-5 grid gap-3.5 ${columnsClass}`}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="animate-pulse rounded-2xl border border-[#232E32]/8 bg-[#EBEBEC]/45 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <span className="block h-3.5 w-36 rounded bg-[#232E32]/12" />
              <span className="block h-3 w-24 rounded bg-[#232E32]/8" />
            </div>
            <span className="h-6 w-20 rounded-full bg-[#232E32]/10" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#232E32]/8 pt-3">
            <span className="h-3.5 w-16 rounded bg-[#232E32]/10" />
            <span className="h-3.5 w-16 rounded bg-[#232E32]/10" />
            <span className="h-3.5 w-16 rounded bg-[#232E32]/10" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function AgentProfileSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4 lg:space-y-5">
      <span className="sr-only">Loading agent profile…</span>
      <section
        aria-hidden="true"
        className="animate-pulse rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="h-14 w-14 rounded-2xl bg-[#232E32]/12" />
            <div className="space-y-2">
              <span className="block h-2.5 w-20 rounded bg-[#232E32]/10" />
              <span className="block h-6 w-40 rounded bg-[#232E32]/12" />
              <span className="block h-3 w-28 rounded bg-[#232E32]/8" />
            </div>
          </div>
          <div className="flex gap-3">
            <span className="h-14 w-32 rounded-2xl bg-[#232E32]/10" />
            <span className="h-14 w-32 rounded-2xl bg-[#232E32]/10" />
          </div>
        </div>
      </section>

      <section
        aria-hidden="true"
        className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6"
      >
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <span className="block h-2.5 w-28 rounded bg-[#232E32]/10" />
            <span className="block h-5 w-36 rounded bg-[#232E32]/12" />
          </div>
          <span className="h-9 w-28 rounded-full bg-[#232E32]/10" />
        </div>
        <CardListSkeleton count={3} columnsClass="grid-cols-1" />
      </section>
    </div>
  )
}
