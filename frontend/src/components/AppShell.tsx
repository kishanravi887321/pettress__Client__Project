import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bell,
  ChevronDown,
  Code2,
  Download,
  FolderKanban,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Search,
  Server,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { loadAgents } from '../agents'

const userEmailKey = 'train-info-user-email'

type ProductCategory = 'software' | 'ip' | 'vps'

function getActiveProductCategory(pathname: string): ProductCategory | null {
  if (pathname === '/expenses/software' || pathname === '/sales/software') {
    return 'software'
  }
  if (pathname === '/expenses/ip' || pathname === '/sales/ip') {
    return 'ip'
  }
  if (pathname === '/expenses/vps' || pathname === '/sales/vps') {
    return 'vps'
  }
  return null
}

export type AppShellProps = {
  children: ReactNode
  searchQuery?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  onExportCsv?: () => void
}

const notificationsList = [
  {
    id: 'notif-1',
    title: 'Settlement cycle #408 cleared',
    meta: '₹1,42,800 reconciled via UPI Instant · 12m ago',
    tone: 'primary',
  },
  {
    id: 'notif-2',
    title: '2 agent invoices approaching due date',
    meta: 'Aarav Sharma & Meera Iyer · ₹24,150 pending',
    tone: 'terracotta',
  },
  {
    id: 'notif-3',
    title: 'VPS Singapore node renewed',
    meta: '30-day cycle auto-verified · 2h ago',
    tone: 'pastel',
  },
] as const

function AppShell({
  children,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search PNRs, transactions, agents...',
  onExportCsv,
}: AppShellProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [localSearch, setLocalSearch] = useState('')
  const [openPopover, setOpenPopover] = useState<'notifications' | 'messages' | null>(null)
  const [expandedGroup, setExpandedGroup] = useState<ProductCategory | null>(() =>
    getActiveProductCategory(pathname),
  )

  const email = sessionStorage.getItem(userEmailKey) || 'joshi.kumar@traininfo.in'
  const displayName = email.includes('@')
    ? email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : email
  const initial = displayName.charAt(0).toUpperCase() || 'J'

  let agentCount = 3
  try {
    agentCount = loadAgents().length
  } catch {
    agentCount = 3
  }

  const activeCategory = getActiveProductCategory(pathname)

  useEffect(() => {
    setMobileMenuOpen(false)
    if (activeCategory) {
      setExpandedGroup(activeCategory)
    }
  }, [pathname, activeCategory])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  function handleSignOut() {
    sessionStorage.removeItem(userEmailKey)
    navigate('/login')
  }

  const effectiveSearch = searchQuery !== undefined ? searchQuery : localSearch

  function handleSearchInput(value: string) {
    if (onSearchChange) {
      onSearchChange(value)
    } else {
      setLocalSearch(value)
    }
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!onSearchChange && effectiveSearch.trim()) {
      navigate(`/dashboard?q=${encodeURIComponent(effectiveSearch.trim())}`)
    }
  }

  const navLinkClass = (isActive: boolean) =>
    `group relative flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-[#1B47DB]/8 text-[#232E32] font-semibold'
        : 'text-[#232E32]/65 hover:bg-[#EBEBEC]/70 hover:text-[#232E32]'
    }`

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-5">
      <div>
        {/* Brand */}
        <Link
          to="/dashboard"
          className="mb-7 flex items-center gap-3 px-1.5 focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1B47DB] text-white shadow-[0_10px_24px_-6px_rgba(27,71,219,0.45)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[17px] font-bold tracking-tight text-[#232E32]">
              Train<span className="text-[#1B47DB]">Info</span>
            </span>
            <span className="text-[11px] font-medium tracking-wide text-[#232E32]/45">
              FinOps Suite
            </span>
          </div>
        </Link>

        {/* MENU */}
        <p className="mb-2.5 px-3 text-[11px] font-semibold tracking-[0.14em] text-[#232E32]/40 uppercase">
          Menu
        </p>
        <nav aria-label="Main navigation" className="space-y-1">
          <Link
            to="/dashboard"
            className={navLinkClass(pathname === '/dashboard')}
          >
            {pathname === '/dashboard' && (
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#1B47DB]" />
            )}
            <span className="flex items-center gap-3">
              <LayoutDashboard
                className={`h-[18px] w-[18px] ${
                  pathname === '/dashboard'
                    ? 'text-[#1B47DB]'
                    : 'text-[#232E32]/45 group-hover:text-[#232E32]'
                }`}
              />
              Dashboard
            </span>
          </Link>

          <Link
            to="/agents"
            className={navLinkClass(
              pathname === '/agents' || pathname.startsWith('/agents/'),
            )}
          >
            {(pathname === '/agents' || pathname.startsWith('/agents/')) && (
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#1B47DB]" />
            )}
            <span className="flex items-center gap-3">
              <Users
                className={`h-[18px] w-[18px] ${
                  pathname === '/agents' || pathname.startsWith('/agents/')
                    ? 'text-[#1B47DB]'
                    : 'text-[#232E32]/45 group-hover:text-[#232E32]'
                }`}
              />
              Agents
            </span>
            <span className="rounded-lg bg-[#232E32] px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              {agentCount}
            </span>
          </Link>

          {/* Product Category Accordions */}
          {(
            [
              { key: 'software', label: 'Software', icon: Code2 },
              { key: 'ip', label: 'IP Network', icon: Globe },
              { key: 'vps', label: 'VPS Cloud', icon: Server },
            ] as const
          ).map(({ key, label, icon: Icon }) => {
            const isOpen = expandedGroup === key
            const isCategoryActive = activeCategory === key
            return (
              <div key={key} className="space-y-1">
                <button
                  type="button"
                  onClick={() => setExpandedGroup(isOpen ? null : key)}
                  className={`w-full ${navLinkClass(isCategoryActive)}`}
                >
                  {isCategoryActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#1B47DB]" />
                  )}
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-[18px] w-[18px] ${
                        isCategoryActive
                          ? 'text-[#1B47DB]'
                          : 'text-[#232E32]/45 group-hover:text-[#232E32]'
                      }`}
                    />
                    {label}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#232E32]/40 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="ml-7 space-y-0.5 border-l border-[#232E32]/10 pl-3">
                    <Link
                      to={`/sales/${key}`}
                      className={`block rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors ${
                        pathname === `/sales/${key}`
                          ? 'bg-[#1B47DB]/10 font-semibold text-[#1B47DB]'
                          : 'text-[#232E32]/60 hover:bg-[#EBEBEC]/70 hover:text-[#232E32]'
                      }`}
                    >
                      Sales Ledger
                    </Link>
                    <Link
                      to={`/expenses/${key}`}
                      className={`block rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors ${
                        pathname === `/expenses/${key}`
                          ? 'bg-[#1B47DB]/10 font-semibold text-[#1B47DB]'
                          : 'text-[#232E32]/60 hover:bg-[#EBEBEC]/70 hover:text-[#232E32]'
                      }`}
                    >
                      Expenses
                    </Link>
                  </div>
                )}
              </div>
            )
          })}

          <Link to="/files" className={navLinkClass(pathname === '/files')}>
            {pathname === '/files' && (
              <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#1B47DB]" />
            )}
            <span className="flex items-center gap-3">
              <FolderKanban
                className={`h-[18px] w-[18px] ${
                  pathname === '/files'
                    ? 'text-[#1B47DB]'
                    : 'text-[#232E32]/45 group-hover:text-[#232E32]'
                }`}
              />
              Documents
            </span>
          </Link>
        </nav>

        {/* GENERAL */}
        <p className="mt-7 mb-2.5 px-3 text-[11px] font-semibold tracking-[0.14em] text-[#232E32]/40 uppercase">
          General
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-[#232E32]/65 transition-colors hover:bg-[#B26552]/10 hover:text-[#B26552]"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Sign out
          </button>
        </div>
      </div>

      {/* Bottom Dark FinOps Accent Card (inspired by reference) */}
      <div className="bg-dark-mesh relative overflow-hidden rounded-2xl p-4 text-white shadow-[0_14px_30px_-12px_rgba(35,46,50,0.45)]">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-[#94B5E3]">
            <Activity className="h-3 w-3" />
            Live Sync
          </span>
          <span className="h-2 w-2 rounded-full bg-[#6997E4] shadow-[0_0_8px_#6997E4]" />
        </div>
        <p className="text-sm font-semibold leading-snug text-white">
          Q4 Settlement Cycle
        </p>
        <p className="mt-1 text-xs text-white/65">
          94.2% ledger reconciled across rail & cloud desks.
        </p>
        {onExportCsv ? (
          <button
            type="button"
            onClick={onExportCsv}
            className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B47DB] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6997E4]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Ledger CSV
          </button>
        ) : (
          <Link
            to="/dashboard"
            className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B47DB] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6997E4]"
          >
            View Live Analytics
          </Link>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#EBEBEC] p-2.5 sm:p-4 lg:p-5">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1600px] gap-4 lg:gap-5">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[256px] shrink-0 rounded-[26px] border border-[#232E32]/8 bg-white shadow-[0_8px_30px_rgba(35,46,50,0.04)] lg:block">
          <div className="sticky top-5 h-[calc(100vh-2.5rem)] overflow-y-auto">
            {sidebarContent}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#232E32]/40 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 h-full w-[280px] max-w-[84vw] overflow-y-auto bg-white shadow-2xl">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute right-4 top-5 rounded-xl p-1.5 text-[#232E32]/60 hover:bg-[#EBEBEC]"
              >
                <X className="h-5 w-5" />
              </button>
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
          {/* Top Navigation Bar */}
          <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#232E32]/8 bg-white px-4 py-3 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#232E32]/10 bg-[#EBEBEC]/50 text-[#232E32] hover:bg-[#EBEBEC] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <form
                onSubmit={handleSearchSubmit}
                className="relative flex w-full max-w-md items-center"
              >
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#232E32]/45" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={effectiveSearch}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-10 w-full rounded-full border border-[#232E32]/8 bg-[#EBEBEC]/55 pl-10 pr-16 text-sm text-[#232E32] placeholder-[#232E32]/45 transition-all focus:border-[#1B47DB]/45 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#1B47DB]/10"
                />
                <kbd className="pointer-events-none absolute right-3 hidden rounded-md border border-[#232E32]/10 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-[#232E32]/50 sm:inline-block">
                  ⌘F
                </kbd>
              </form>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Messages button */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Recent updates"
                  onClick={() =>
                    setOpenPopover(openPopover === 'messages' ? null : 'messages')
                  }
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#232E32]/8 bg-[#EBEBEC]/45 text-[#232E32]/75 transition-colors hover:bg-[#EBEBEC] hover:text-[#232E32]"
                >
                  <Mail className="h-[18px] w-[18px]" />
                </button>
                {openPopover === 'messages' && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#232E32]/10 bg-white p-4 shadow-xl">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wide text-[#232E32] uppercase">
                        Desk Activity
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenPopover(null)}
                        className="text-xs font-medium text-[#1B47DB]"
                      >
                        Close
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#232E32]/65">
                      All rail booking desks and VPS/IP billing pipelines are synced and operating normally.
                    </p>
                  </div>
                )}
              </div>

              {/* Notifications button */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() =>
                    setOpenPopover(
                      openPopover === 'notifications' ? null : 'notifications',
                    )
                  }
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#232E32]/8 bg-[#EBEBEC]/45 text-[#232E32]/75 transition-colors hover:bg-[#EBEBEC] hover:text-[#232E32]"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#B26552] ring-2 ring-white" />
                </button>
                {openPopover === 'notifications' && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#232E32]/10 bg-white p-4 shadow-xl">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wide text-[#232E32] uppercase">
                        Notifications
                      </span>
                      <span className="rounded-full bg-[#1B47DB]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1B47DB]">
                        3 new
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {notificationsList.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#232E32]/6 bg-[#EBEBEC]/35 p-2.5"
                        >
                          <p className="text-xs font-semibold text-[#232E32]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#232E32]/60">
                            {item.meta}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Chip */}
              <div className="ml-1 flex items-center gap-2.5 rounded-full border border-[#232E32]/8 bg-[#EBEBEC]/40 py-1 pl-1.5 pr-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#1B47DB] to-[#6997E4] text-xs font-bold text-white">
                  {initial}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-[#232E32]">
                    {displayName}
                  </p>
                  <p className="max-w-[140px] truncate text-[11px] text-[#232E32]/50">
                    {email}
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  )
}

export default AppShell
