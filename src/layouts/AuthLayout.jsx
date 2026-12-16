import { Link, Outlet } from 'react-router-dom'

export default function AuthLayout() {
  return (
    <div className="coral-desk flex min-h-screen flex-col text-[var(--color-ink)]">
      <header className="mx-auto flex w-full max-w-[var(--container-max)] items-center justify-between px-6 py-5 sm:px-10">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-[var(--color-board)] text-xs font-semibold text-[var(--color-board-type)]">
            FA
          </span>
          <span className="text-base font-semibold tracking-tight">FinAssist AI</span>
        </Link>
        <Link to="/" className="text-sm font-medium text-[var(--color-muted)] underline underline-offset-4 hover:text-[var(--color-ink)]">
          All roles
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 pb-16 pt-4">
        <Outlet />
      </main>
    </div>
  )
}
