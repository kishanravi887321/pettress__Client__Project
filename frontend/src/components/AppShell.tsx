import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  FolderKanban,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Server,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { logoutFromBackend } from '../services/auth.api'
import { listAgentSummaries } from '../services/agents.api'
import { Spinner, TopProgressBar } from './Loaders'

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
  isSyncing?: boolean
  onExportCsv?: () => void
}

const notificationsList = [
  {
    id: 'notif-1',
    title: 'Settlement cycle #408 cleared',
    meta: '₹1,42,800 reconciled via UPI Instant · 12m ago',
  },
  {
    id: 'notif-2',
    title: '2 agent invoices approaching due date',
    meta: 'Aarav Sharma & Meera Iyer · ₹24,150 pending',
  },
  {
    id: 'notif-3',
    title: 'VPS Singapore node renewed',
    meta: '30-day cycle auto-verified · 2h ago',
  },
] as const

const workspaces = [
  { id: 'finops-prod', name: 'TrainInfo · FinOps Prod', region: 'IN-WEST' },
  { id: 'rail-desk', name: 'Rail & Tatkal Desk', region: 'CORRIDOR-01' },
  { id: 'cloud-infra', name: 'VPS & IP Infrastructure', region: 'SGP-MUM' },
] as const

function AppShell({
  children,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search resources, PNRs, agents, or invoices...',
  onExportCsv,
  isSyncing = false,
}: AppShellProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [agentCount, setAgentCount] = useState<number | null>(null)
  const [agentCountError, setAgentCountError] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [localSearch, setLocalSearch] = useState('')
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [activeWorkspace, setActiveWorkspace] = useState<string>(
    workspaces[0].id,
  )
  const [openPopover, setOpenPopover] = useState<
    'notifications' | 'messages' | 'workspace' | null
  >(null)

  const activeCategory = getActiveProductCategory(pathname)
  const [expandedGroup, setExpandedGroup] = useState<ProductCategory | null>(
    () => activeCategory,
  )

  const email = sessionStorage.getItem(userEmailKey) || 'joshi.kumar@traininfo.in'
  const displayName = email.includes('@')
    ? email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
    : email
  const initial = displayName.charAt(0).toUpperCase() || 'J'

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

  useEffect(() => {
    let isMounted = true
    listAgentSummaries()
      .then((agents) => {
        if (isMounted) {
          setAgentCount(agents.length)
          setAgentCountError(false)
        }
      })
      .catch(() => {
        if (isMounted) {
          setAgentCountError(true)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  async function handleSignOut() {
    if (isSigningOut) return
    setIsSigningOut(true)
    setSignOutError('')
    try {
      await logoutFromBackend()
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Sign out failed.')
      setIsSigningOut(false)
      return
    }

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

  const currentWorkspace =
    workspaces.find((w) => w.id === activeWorkspace) ?? workspaces[0]

  const navItemClass = (isActive: boolean, collapsed: boolean) =>
    `group relative flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
    } h-10 rounded-lg text-[13.5px] font-medium transition-colors ${isActive
      ? 'bg-[#1B47DB]/10 font-semibold text-[#1B47DB]'
      : 'text-[#232E32]/75 hover:bg-[#EBEBEC]/75 hover:text-[#232E32]'
    }`

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div className="py-3">
        {/* Core Section */}
        {!collapsed && (
          <p className="mb-1.5 px-4 text-[10.5px] font-bold tracking-[0.12em] text-[#232E32]/45 uppercase">
            Pinned Services
          </p>
        )}
        <nav aria-label="Main navigation" className="space-y-0.5 px-2.5">
          <Link
            to="/dashboard"
            title="Dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className={navItemClass(pathname === '/dashboard', collapsed)}
          >
            {pathname === '/dashboard' && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#1B47DB]" />
            )}
            <span className="flex items-center gap-3">
              <LayoutDashboard
                className={`h-[18px] w-[18px] shrink-0 ${pathname === '/dashboard'
                  ? 'text-[#1B47DB]'
                  : 'text-[#232E32]/55 group-hover:text-[#232E32]'
                  }`}
              />
              {!collapsed && <span>Dashboard</span>}
            </span>
          </Link>

          <Link
            to="/agents"
            title="Agents Directory"
            onClick={() => setMobileMenuOpen(false)}
            className={navItemClass(
              pathname === '/agents' || pathname.startsWith('/agents/'),
              collapsed,
            )}
          >
            {(pathname === '/agents' || pathname.startsWith('/agents/')) && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#1B47DB]" />
            )}
            <span className="flex items-center gap-3">
              <Users
                className={`h-[18px] w-[18px] shrink-0 ${pathname === '/agents' || pathname.startsWith('/agents/')
                  ? 'text-[#1B47DB]'
                  : 'text-[#232E32]/55 group-hover:text-[#232E32]'
                  }`}
              />
              {!collapsed && <span>Agents</span>}
            </span>
            {!collapsed && (
              agentCountError ? (
                <span
                  title="Unable to load agent count"
                  className="rounded-md bg-[#B26552]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#B26552]"
                >
                  !
                </span>
              ) : agentCount === null ? (
                <span
                  aria-label="Loading agent count"
                  className="h-5 w-6 animate-pulse rounded-md bg-[#232E32]/12"
                />
              ) : (
                <span className="rounded-md bg-[#232E32] px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                  {agentCount}
                </span>
              )
            )}
          </Link>

          <Link
            to="/files"
            title="Documents"
            onClick={() => setMobileMenuOpen(false)}
            className={navItemClass(pathname === '/files', collapsed)}
          >
            {pathname === '/files' && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#1B47DB]" />
            )}
            <span className="flex items-center gap-3">
              <FolderKanban
                className={`h-[18px] w-[18px] shrink-0 ${pathname === '/files'
                  ? 'text-[#1B47DB]'
                  : 'text-[#232E32]/55 group-hover:text-[#232E32]'
                  }`}
              />
              {!collapsed && <span>Documents</span>}
            </span>
          </Link>
        </nav>

        <div className="my-3 border-t border-[#232E32]/8" />

        {/* Product Ledgers Section (GCP-style resource groups) */}
        {!collapsed && (
          <p className="mb-1.5 px-4 text-[10.5px] font-bold tracking-[0.12em] text-[#232E32]/45 uppercase">
            Product Ledgers
          </p>
        )}
        <div className="space-y-0.5 px-2.5">
          {(
            [
              { key: 'software', label: 'Software', icon: Code2 },
              { key: 'ip', label: 'IP Network', icon: Globe },
              { key: 'vps', label: 'VPS Cloud', icon: Server },
            ] as const
          ).map(({ key, label, icon: Icon }) => {
            const isOpen = !collapsed && expandedGroup === key
            const isCategoryActive = activeCategory === key
            return (
              <div key={key} className="space-y-0.5">
                <button
                  type="button"
                  title={label}
                  onClick={() => {
                    if (collapsed) {
                      setIsSidebarCollapsed(false)
                      setExpandedGroup(key)
                    } else {
                      setExpandedGroup(isOpen ? null : key)
                    }
                  }}
                  className={`w-full ${navItemClass(isCategoryActive, collapsed)}`}
                >
                  {isCategoryActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#1B47DB]" />
                  )}
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${isCategoryActive
                        ? 'text-[#1B47DB]'
                        : 'text-[#232E32]/55 group-hover:text-[#232E32]'
                        }`}
                    />
                    {!collapsed && <span>{label}</span>}
                  </span>
                  {!collapsed && (
                    <ChevronRight
                      className={`h-3.5 w-3.5 text-[#232E32]/45 transition-transform duration-150 ${isOpen ? 'rotate-90' : ''
                        }`}
                    />
                  )}
                </button>
                {isOpen && (
                  <div className="ml-6 space-y-0.5 border-l border-[#232E32]/12 pl-3">
                    <Link
                      to={`/sales/${key}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`block rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${pathname === `/sales/${key}`
                        ? 'bg-[#1B47DB]/10 font-semibold text-[#1B47DB]'
                        : 'text-[#232E32]/65 hover:bg-[#EBEBEC]/70 hover:text-[#232E32]'
                        }`}
                    >
                      Sales Ledger
                    </Link>
                    <Link
                      to={`/expenses/${key}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`block rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${pathname === `/expenses/${key}`
                        ? 'bg-[#1B47DB]/10 font-semibold text-[#1B47DB]'
                        : 'text-[#232E32]/65 hover:bg-[#EBEBEC]/70 hover:text-[#232E32]'
                        }`}
                    >
                      Expenses
                    </Link>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom GCP-style Status & Collapse Rail Footer */}
      <div className="border-t border-[#232E32]/8 p-2.5 space-y-2">
        {!collapsed && (
          <div className="bg-dark-mesh rounded-xl p-3.5 text-white">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#94B5E3]">
                <Activity className="h-3.5 w-3.5" />
                Live Sync
              </span>
              <span className="h-2 w-2 rounded-full bg-[#6997E4] shadow-[0_0_8px_#6997E4]" />
            </div>
            <p className="mt-1.5 text-xs font-semibold text-white">
              Q4 Settlement Cycle
            </p>
            <p className="mt-0.5 text-[11px] text-white/65">
              94.2% ledger reconciled
            </p>
            {onExportCsv && (
              <button
                type="button"
                onClick={onExportCsv}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1B47DB] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#6997E4]"
              >
                <Download className="h-3 w-3" />
                Export CSV
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          title="Sign out"
          disabled={isSigningOut}
          onClick={handleSignOut}
          className={`flex h-9 w-full items-center ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-3'
          } rounded-lg text-[13px] font-medium text-[#232E32]/70 transition-colors hover:bg-[#B26552]/10 hover:text-[#B26552] disabled:opacity-60`}
        >
          {isSigningOut ? (
            <Spinner className="h-4 w-4 shrink-0 text-[#B26552]" />
          ) : (
            <LogOut className="h-4 w-4 shrink-0" />
          )}
          {!collapsed && <span>{isSigningOut ? 'Signing out…' : 'Sign out'}</span>}
        </button>
        {signOutError && (
          <p aria-live="polite" className="px-2 text-xs text-red-600" role="alert">
            {signOutError}
          </p>
        )}

        {/* Desktop Rail Collapse Toggle (GCP style) */}
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden h-9 w-full items-center lg:flex ${collapsed ? 'justify-center px-2' : 'justify-between px-3'
            } rounded-lg border border-[#232E32]/10 bg-[#EBEBEC]/40 text-xs font-semibold text-[#232E32]/70 transition-colors hover:bg-[#EBEBEC] hover:text-[#232E32]`}
        >
          {!collapsed && <span>Collapse rail</span>}
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen flex-col bg-[#EBEBEC] text-[#232E32]">
      {/* GCP-style Full-Width Top Console Bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-[#232E32]/10 bg-white px-3 sm:px-4">
        <TopProgressBar active={isSyncing} />
        {/* Left: Hamburger + Brand + Workspace Selector */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileMenuOpen((prev) => !prev)
              } else {
                setIsSidebarCollapsed((prev) => !prev)
              }
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#232E32]/75 transition-colors hover:bg-[#EBEBEC]/70 hover:text-[#232E32]"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 pr-1 focus:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B47DB] text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="hidden text-[15px] font-bold tracking-tight text-[#232E32] sm:inline">
              Train<span className="text-[#1B47DB]">Info</span>
            </span>
          </Link>

          {/* GCP-style Project / Workspace Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenPopover(
                  openPopover === 'workspace' ? null : 'workspace',
                )
              }
              className="flex h-8 items-center gap-2 rounded-lg border border-[#232E32]/12 bg-[#EBEBEC]/45 px-2.5 text-xs font-semibold text-[#232E32] transition-colors hover:bg-[#EBEBEC]"
            >
              <Layers className="h-3.5 w-3.5 text-[#1B47DB]" />
              <span className="max-w-[130px] truncate sm:max-w-[190px]">
                {currentWorkspace.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#232E32]/50" />
            </button>

            {openPopover === 'workspace' && (
              <div className="absolute left-0 mt-1.5 w-64 rounded-xl border border-[#232E32]/12 bg-white p-1.5 shadow-xl">
                <p className="px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-[#232E32]/45 uppercase">
                  Select Workspace
                </p>
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      setActiveWorkspace(ws.id)
                      setOpenPopover(null)
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${activeWorkspace === ws.id
                      ? 'bg-[#1B47DB]/10 font-semibold text-[#1B47DB]'
                      : 'text-[#232E32] hover:bg-[#EBEBEC]/70'
                      }`}
                  >
                    <span>{ws.name}</span>
                    <span className="rounded bg-[#EBEBEC] px-1.5 py-0.5 text-[10px] font-semibold text-[#232E32]/60">
                      {ws.region}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center: GCP-style Global Search */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative hidden max-w-xl flex-1 md:flex"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#232E32]/45" />
          <input
            ref={searchInputRef}
            type="search"
            value={effectiveSearch}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-lg border border-[#232E32]/10 bg-[#EBEBEC]/60 pl-9 pr-14 text-xs font-medium text-[#232E32] placeholder-[#232E32]/45 transition-all focus:border-[#1B47DB]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B47DB]/12"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-[#232E32]/12 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#232E32]/50">
            ⌘F
          </kbd>
        </form>

        {/* Right: Quick Actions + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="relative">
            <button
              type="button"
              aria-label="Desk activity"
              onClick={() =>
                setOpenPopover(openPopover === 'messages' ? null : 'messages')
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#232E32]/70 transition-colors hover:bg-[#EBEBEC]/75 hover:text-[#232E32]"
            >
              <Mail className="h-[18px] w-[18px]" />
            </button>
            {openPopover === 'messages' && (
              <div className="absolute right-0 mt-1.5 w-72 rounded-xl border border-[#232E32]/12 bg-white p-4 shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#232E32] uppercase">
                    Desk Activity
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenPopover(null)}
                    className="text-xs font-semibold text-[#1B47DB]"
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

          <div className="relative">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() =>
                setOpenPopover(
                  openPopover === 'notifications' ? null : 'notifications',
                )
              }
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#232E32]/70 transition-colors hover:bg-[#EBEBEC]/75 hover:text-[#232E32]"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#B26552] ring-2 ring-white" />
            </button>
            {openPopover === 'notifications' && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-xl border border-[#232E32]/12 bg-white p-4 shadow-xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#232E32] uppercase">
                    Notifications
                  </span>
                  <span className="rounded-full bg-[#1B47DB]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1B47DB]">
                    3 new
                  </span>
                </div>
                <div className="space-y-2">
                  {notificationsList.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[#232E32]/8 bg-[#EBEBEC]/35 p-2.5"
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

          <div className="ml-1 flex items-center gap-2 rounded-full border border-[#232E32]/10 bg-[#EBEBEC]/40 py-1 pl-1 pr-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#1B47DB] to-[#6997E4] text-xs font-bold text-white">
              {initial}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold leading-tight text-[#232E32]">
                {displayName}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Search Strip */}
      <div className="border-b border-[#232E32]/8 bg-white px-3 py-2 md:hidden">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#232E32]/45" />
          <input
            type="search"
            value={effectiveSearch}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-lg border border-[#232E32]/10 bg-[#EBEBEC]/60 pl-9 pr-3 text-xs text-[#232E32] placeholder-[#232E32]/45 focus:border-[#1B47DB] focus:bg-white focus:outline-none"
          />
        </form>
      </div>

      {/* Body: Docked GCP Left Sidebar + Main Content Canvas */}
      <div className="flex flex-1">
        {/* Desktop Docked Left Sidebar */}
        <aside
          className={`hidden shrink-0 border-r border-[#232E32]/10 bg-white transition-all duration-200 lg:block ${isSidebarCollapsed ? 'w-[68px]' : 'w-[248px]'
            }`}
        >
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
            {renderSidebarContent(isSidebarCollapsed)}
          </div>
        </aside>

        {/* Mobile Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#232E32]/40 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-[268px] max-w-[84vw] flex-col overflow-y-auto border-r border-[#232E32]/10 bg-white shadow-2xl">
              <div className="flex h-14 items-center justify-between border-b border-[#232E32]/10 px-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B47DB] text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <span className="text-[15px] font-bold text-[#232E32]">
                    Train<span className="text-[#1B47DB]">Info</span>
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-[#232E32]/60 hover:bg-[#EBEBEC]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1">{renderSidebarContent(false)}</div>
            </aside>
          </div>
        )}

        {/* Main Workspace Canvas */}
        <main className="min-w-0 flex-1 p-4 sm:p-5 lg:p-6">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  )
}

export default AppShell
