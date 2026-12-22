import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Wallet,
  ArrowLeftRight,
  ArrowDownUp,
  Send,
  Landmark,
  PiggyBank,
  Server,
  TrendingUp,
  BarChart3,
  FileSpreadsheet,
  LineChart,
  Bot,
  GraduationCap,
  ShieldCheck,
  Settings,
  Bell,
  ChevronLeft,
  ChevronRight,
  Search,
  MoreHorizontal,
  X,
  RotateCcw,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  BankNotification,
  BankState,
  CurrencyCode,
  ModuleId,
  UserRole,
} from '../types/banking';
import { ALL_ROLES, ROLE_PERMISSIONS } from '../config/roles';
import { GlobalSearchModal } from './ui/GlobalSearchModal';

export interface NavEntry {
  id: string;
  module: ModuleId;
  subView?: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavEntry[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', module: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Banking',
    items: [
      { id: 'customers', module: 'customers', subView: 'directory', label: 'Customers', icon: Users },
      { id: 'accounts', module: 'customers', subView: 'accounts', label: 'Accounts', icon: Wallet },
      { id: 'transactions', module: 'transactions', subView: 'ledger', label: 'Transactions', icon: ArrowLeftRight },
      { id: 'deposits-withdrawals', module: 'transactions', subView: 'deposit', label: 'Deposits & Withdrawals', icon: ArrowDownUp },
      { id: 'transfers', module: 'transactions', subView: 'transfer', label: 'Transfers', icon: Send },
    ],
  },
  {
    title: 'Financing',
    items: [
      { id: 'loans', module: 'loans', label: 'Loan Management', icon: Landmark },
      { id: 'savings', module: 'savings', label: 'Savings Management', icon: PiggyBank },
    ],
  },
  {
    title: 'Asset Management',
    items: [
      { id: 'assets', module: 'assets', subView: 'registry', label: 'Digital Assets', icon: Server },
      { id: 'asset-valuation', module: 'assets', subView: 'valuation', label: 'Asset Valuation', icon: TrendingUp },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { id: 'kpis', module: 'analytics', subView: 'kpis', label: 'Financial KPIs', icon: BarChart3 },
      { id: 'reports', module: 'reports', label: 'Financial Reports', icon: FileSpreadsheet },
      { id: 'performance', module: 'analytics', subView: 'trends', label: 'Performance Analytics', icon: LineChart },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      { id: 'assistant', module: 'assistant', label: 'AI Financial Assistant', icon: Bot },
      { id: 'efmi', module: 'efmi', label: 'EFMI Learning & Insights', icon: GraduationCap },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'users', module: 'settings', subView: 'users', label: 'User Management', icon: ShieldCheck },
      { id: 'settings', module: 'settings', subView: 'preferences', label: 'Settings', icon: Settings },
    ],
  },
];

const FLAT_NAV: NavEntry[] = NAV_GROUPS.flatMap((g) => g.items);

export function VexxLogoMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl bg-[#DFFF35] flex items-center justify-center shrink-0 text-[#000000]`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <path
          d="M4.5 6.5L10.2 18h3.6L19.5 6.5h-3.4L12 15.1 7.9 6.5H4.5z"
          fill="currentColor"
        />
        <path d="M10.5 6.5h3L12 9.8 10.5 6.5z" fill="#000000" />
      </svg>
    </div>
  );
}

interface LayoutShellProps {
  activeModule: ModuleId;
  activeNavId: string;
  onSelectNav: (module: ModuleId, subView?: string, navId?: string) => void;
  bankState: BankState;
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  notifications: BankNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onRequestResetDemoData: () => void;
  children: React.ReactNode;
}

export function LayoutShell({
  activeModule,
  activeNavId,
  onSelectNav,
  bankState,
  currency,
  onChangeCurrency,
  currentRole,
  onChangeRole,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
  onRequestResetDemoData,
  children,
}: LayoutShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const permissions = ROLE_PERMISSIONS[currentRole];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeEntry =
    FLAT_NAV.find((n) => n.id === activeNavId) ??
    FLAT_NAV.find((n) => n.module === activeModule);

  const firstName = permissions.displayName.split(' ')[0];

  const handleSelect = (item: NavEntry) => {
    onSelectNav(item.module, item.subView, item.id);
    setMoreSheetOpen(false);
  };

  const rawMobileSecondaryItems: NavEntry[] = [
    { id: 'customers', module: 'customers', subView: 'directory', label: 'Customers', icon: Users },
    { id: 'loans', module: 'loans', label: 'Loans', icon: Landmark },
    { id: 'savings', module: 'savings', label: 'Savings', icon: PiggyBank },
    { id: 'assets', module: 'assets', subView: 'registry', label: 'Digital Assets', icon: Server },
    { id: 'reports', module: 'reports', label: 'Reports', icon: FileSpreadsheet },
    { id: 'assistant', module: 'assistant', label: 'AI Assistant', icon: Bot },
    { id: 'efmi', module: 'efmi', label: 'EFMI Course', icon: GraduationCap },
    { id: 'users', module: 'settings', subView: 'users', label: 'User Roles', icon: ShieldCheck },
    { id: 'settings', module: 'settings', subView: 'preferences', label: 'Settings', icon: Settings },
  ];
  const mobileSecondaryItems = rawMobileSecondaryItems.filter((item) =>
    permissions.allowedModules.includes(item.module)
  );

  return (
    <div className="min-h-screen flex bg-[#000000] text-[#FFFFFF]">
      {/* Desktop Pure Black Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className={`hidden lg:flex sticky top-0 h-screen bg-[#000000] text-[#FFFFFF] flex-col border-r border-[#1F1F1F] shrink-0 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#1F1F1F] shrink-0">
          <button
            type="button"
            onClick={() => onSelectNav('dashboard', undefined, 'dashboard')}
            className="flex items-center gap-3 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35] rounded-xl"
          >
            <VexxLogoMark className="w-8 h-8" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="block font-display font-bold text-base tracking-tight text-[#FFFFFF] whitespace-nowrap leading-tight">
                  VEXX
                </span>
                <span className="block text-[11px] text-[#636366] whitespace-nowrap truncate">
                  Digital Banking
                </span>
              </div>
            )}
          </button>
        </div>

        {/* Categorized Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-3">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) =>
              permissions.allowedModules.includes(item.module)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <div className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-[#636366] uppercase">
                    {group.title}
                  </div>
                )}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    activeNavId === item.id ||
                    (!FLAT_NAV.some((n) => n.id === activeNavId) &&
                      activeModule === item.module &&
                      group.items[0]?.id === item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item)}
                      title={sidebarCollapsed ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-full text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35] ${
                        active
                          ? 'bg-[#1C1C1E] text-[#FFFFFF] font-semibold'
                          : 'text-[#8E9299] hover:bg-[#141414] hover:text-[#FFFFFF]'
                      } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                    >
                      <Icon
                        className={`w-[17px] h-[17px] shrink-0 ${
                          active ? 'text-[#DFFF35]' : 'text-[#636366]'
                        }`}
                      />
                      {!sidebarCollapsed && (
                        <span className="whitespace-nowrap truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-[#1F1F1F] space-y-2 shrink-0">
          {!sidebarCollapsed && (
            <div className="px-3 py-2.5 rounded-2xl bg-[#141414] border border-[#242424] text-xs">
              <div className="font-semibold text-[#FFFFFF] truncate">{currentRole}</div>
              <div className="text-[11px] text-[#8E9299] truncate mt-0.5">
                Demo workspace · Local
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-full text-xs font-medium text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#141414] transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean OKX-style Pure Black Header */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#000000]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Left: Mobile logo + concise view title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onSelectNav('dashboard', undefined, 'dashboard')}
              className="lg:hidden shrink-0"
              aria-label="Go to VEXX home dashboard"
            >
              <VexxLogoMark className="w-8 h-8" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-display font-semibold text-[#FFFFFF] truncate leading-tight">
                {activeEntry?.label ?? 'Dashboard'}
              </h1>
              <div className="hidden lg:block text-[11px] text-[#636366] truncate">
                {firstName} · Demonstration Data
              </div>
            </div>
          </div>

          {/* Center: OKX-style rounded pill search bar on desktop */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Open global search"
            className="hidden md:flex items-center gap-2.5 px-4 h-9 rounded-full bg-[#1C1C1E] hover:bg-[#242424] text-xs text-[#8E9299] transition-colors w-64 lg:w-80 border border-white/[0.06]"
          >
            <Search className="w-3.5 h-3.5 text-[#8E9299] shrink-0" />
            <span className="truncate">Search customers, transactions...</span>
          </button>

          {/* Right: Currency pill toggle, mobile search, bell, avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="md:hidden w-9 h-9 rounded-full bg-[#1C1C1E] text-[#FFFFFF] flex items-center justify-center hover:bg-[#242424] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Segmented Pill Currency Switcher */}
            <div
              role="group"
              aria-label="Display currency"
              className="hidden sm:flex items-center p-0.5 bg-[#1C1C1E] rounded-full border border-white/[0.06]"
            >
              {(['USD', 'KHR'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeCurrency(code)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    currency === code
                      ? 'bg-[#2E2E30] text-[#FFFFFF]'
                      : 'text-[#8E9299] hover:text-[#FFFFFF]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Notifications Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                className="relative w-9 h-9 rounded-full bg-[#1C1C1E] text-[#FFFFFF] hover:bg-[#242424] border border-white/[0.06] transition-colors flex items-center justify-center"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#DFFF35]" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="dialog"
                    aria-label="Bank Alerts and Notifications"
                    className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm bg-[#1C1C1E] border border-white/10 rounded-3xl shadow-2xl z-50 overflow-hidden animate-modal-in"
                  >
                    <div className="px-4 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
                      <span className="text-sm font-display font-semibold text-[#FFFFFF]">
                        Alerts
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="text-xs font-medium text-[#DFFF35] hover:opacity-80"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                      {notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => {
                            onMarkNotificationRead(notif.id);
                            if (
                              notif.targetModule &&
                              permissions.allowedModules.includes(notif.targetModule)
                            ) {
                              onSelectNav(notif.targetModule, undefined, notif.targetModule);
                              setNotifOpen(false);
                            }
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#242424] transition-colors flex items-start gap-3 ${
                            notif.read ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="mt-0.5 shrink-0">
                            {notif.severity === 'alert' ? (
                              <AlertTriangle className="w-4 h-4 text-[#F6465D]" />
                            ) : notif.severity === 'warning' ? (
                              <AlertTriangle className="w-4 h-4 text-[#E9B949]" />
                            ) : (
                              <Info className="w-4 h-4 text-[#DFFF35]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#FFFFFF] truncate">
                                {notif.title}
                              </span>
                              {!notif.read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#DFFF35] shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-[#8E9299] mt-0.5 leading-relaxed">
                              {notif.message}
                            </p>
                            <span className="block text-[11px] font-mono text-[#636366] mt-1">
                              {notif.timestamp}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Profile & Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="User profile and role switcher"
                aria-expanded={profileOpen}
                className="flex items-center gap-2 p-0.5 sm:pr-3 rounded-full bg-[#1C1C1E] hover:bg-[#242424] border border-white/[0.06] transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#DFFF35] text-[#000000] text-xs font-bold flex items-center justify-center shrink-0">
                  {permissions.displayName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
                <span className="hidden sm:block text-xs font-semibold text-[#FFFFFF] whitespace-nowrap">
                  {firstName}
                </span>
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="dialog"
                    aria-label="Role and System Controls"
                    className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-xs bg-[#1C1C1E] border border-white/10 rounded-3xl shadow-2xl z-50 p-4 space-y-3.5 animate-modal-in"
                  >
                    <div>
                      <div className="text-sm font-display font-semibold text-[#FFFFFF]">
                        {permissions.displayName}
                      </div>
                      <div className="text-xs text-[#8E9299] mt-0.5">
                        {currentRole} · {permissions.department}
                      </div>
                    </div>

                    <div className="border-t border-white/[0.07] pt-3">
                      <div className="text-[11px] font-semibold text-[#636366] mb-2">
                        Switch Demo Role
                      </div>
                      <div className="space-y-1">
                        {ALL_ROLES.map((role) => {
                          const selected = role === currentRole;
                          return (
                            <button
                              key={role}
                              type="button"
                              onClick={() => {
                                onChangeRole(role);
                                setProfileOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-full text-xs font-medium transition-colors ${
                                selected
                                  ? 'bg-[#2C2C2E] text-[#FFFFFF]'
                                  : 'text-[#8E9299] hover:bg-[#242424] hover:text-[#FFFFFF]'
                              }`}
                            >
                              <span>{role}</span>
                              {selected && <Check className="w-3.5 h-3.5 text-[#DFFF35]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-white/[0.07] pt-3 flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNav('settings', 'preferences', 'settings');
                          setProfileOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium text-[#FFFFFF] hover:bg-[#242424] transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5 text-[#8E9299]" />
                        <span>Settings</span>
                      </button>
                      {permissions.canResetDemoData && (
                        <button
                          type="button"
                          onClick={() => {
                            onRequestResetDemoData();
                            setProfileOpen(false);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium text-[#F6465D] hover:bg-[#F6465D]/10 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Demo Data</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-2 pb-28 lg:pb-10 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Floating Glass Pill Mobile Bottom Dock (Exact OKX Reference Style) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 h-16 px-1.5 rounded-full bg-[#1C1C1E]/88 backdrop-blur-xl border border-white/10 shadow-[0_14px_38px_rgba(0,0,0,0.85)] grid grid-cols-5 items-center"
      >
        {[
          { id: 'dashboard', module: 'dashboard' as ModuleId, label: 'Home', icon: LayoutDashboard, subView: undefined },
          { id: 'accounts', module: 'customers' as ModuleId, label: 'Accounts', icon: Wallet, subView: 'accounts' },
          { id: 'transactions', module: 'transactions' as ModuleId, label: 'Activity', icon: ArrowLeftRight, subView: 'ledger' },
          { id: 'analytics', module: 'analytics' as ModuleId, label: 'KPIs', icon: BarChart3, subView: 'kpis' },
        ].map((tab) => {
          const Icon = tab.icon;
          const allowed = permissions.allowedModules.includes(tab.module);
          const isActive = activeModule === tab.module && !moreSheetOpen;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={!allowed}
              onClick={() => {
                setMoreSheetOpen(false);
                onSelectNav(tab.module, tab.subView, tab.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`h-12 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all ${
                !allowed
                  ? 'opacity-30 cursor-not-allowed text-[#636366]'
                  : isActive
                    ? 'bg-white/10 text-[#FFFFFF]'
                    : 'text-[#8E9299] hover:text-[#FFFFFF]'
              }`}
            >
              <Icon className={`w-[19px] h-[19px] ${isActive ? 'text-[#DFFF35]' : ''}`} />
              <span className="text-[10px] font-medium leading-none mt-0.5">
                {tab.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreSheetOpen((v) => !v)}
          aria-expanded={moreSheetOpen}
          aria-label="More banking functions"
          className={`h-12 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all ${
            moreSheetOpen ? 'bg-white/10 text-[#FFFFFF]' : 'text-[#8E9299] hover:text-[#FFFFFF]'
          }`}
        >
          <MoreHorizontal className={`w-[19px] h-[19px] ${moreSheetOpen ? 'text-[#DFFF35]' : ''}`} />
          <span className="text-[10px] font-medium leading-none mt-0.5">
            More
          </span>
        </button>
      </nav>

      {/* Mobile Slide-Up "More" Action Sheet */}
      {moreSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end"
          onClick={() => setMoreSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="More banking modules"
        >
          <div
            className="w-full bg-[#141414] border-t border-white/10 rounded-t-[2rem] p-5 pb-8 max-h-[82vh] overflow-y-auto animate-sheet-up shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4" aria-hidden="true" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-display font-semibold text-[#FFFFFF]">
                  More Modules
                </h2>
                <p className="text-xs text-[#8E9299]">
                  Additional tools &amp; settings
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-full bg-[#1C1C1E] text-[#8E9299] hover:text-[#FFFFFF] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Currency quick switch on mobile */}
            <div className="flex items-center justify-between px-4 py-2.5 rounded-full bg-[#1C1C1E] mb-4">
              <span className="text-xs font-medium text-[#FFFFFF]">Currency</span>
              <div className="flex items-center p-0.5 bg-[#000000] rounded-full">
                {(['USD', 'KHR'] as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeCurrency(code)}
                    className={`px-3.5 py-1 text-xs font-semibold rounded-full transition-colors ${
                      currency === code
                        ? 'bg-[#DFFF35] text-[#000000]'
                        : 'text-[#8E9299]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {mobileSecondaryItems.map((item) => {
                const Icon = item.icon;
                const active = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl transition-colors min-h-[82px] ${
                      active
                        ? 'bg-[#242424] text-[#FFFFFF]'
                        : 'bg-[#1C1C1E] text-[#8E9299] hover:bg-[#242424] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        active ? 'bg-[#DFFF35] text-[#000000]' : 'bg-[#2A2A2C] text-[#FFFFFF]'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                    <span className="text-[11px] font-medium text-center leading-tight">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Global Search Modal */}
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        state={bankState}
        currency={currency}
        permissions={permissions}
        onJumpToModule={(mod) => onSelectNav(mod, undefined, mod)}
      />
    </div>
  );
}
