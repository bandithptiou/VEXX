import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  RotateCcw,
  Check,
  AlertTriangle,
  Info,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import {
  BankNotification,
  BankState,
  CurrencyCode,
  ModuleId,
  UserRole,
} from '../types/banking';
import { ALL_ROLES, ROLE_PERMISSIONS } from '../config/roles';
import {
  PRIMARY_SECTIONS,
  PrimarySection,
  PrimarySectionId,
  findSectionForNav,
  getAllowedTabsForSection,
  isSectionAllowed,
} from '../config/navigation';
import { GlobalSearchModal } from './ui/GlobalSearchModal';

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
  subView?: string;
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
  subView,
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
  const [expandedSections, setExpandedSections] = useState<
    Partial<Record<PrimarySectionId, boolean>>
  >({});
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const permissions = ROLE_PERMISSIONS[currentRole];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const { section: activeSection, tab: activeTab } = findSectionForNav(
    activeModule,
    subView,
    activeNavId
  );
  const isSettingsActive = activeModule === 'settings';

  const headerTitle = isSettingsActive
    ? subView === 'preferences'
      ? 'Settings'
      : 'User Management'
    : activeSection?.label ?? 'Dashboard';

  const headerSubtitle = isSettingsActive
    ? 'Governance & preferences'
    : activeSection && activeSection.tabs.length > 1 && activeTab
      ? activeTab.label
      : 'Executive overview · Demonstration data';

  const toggleSectionDropdown = (sectionId: PrimarySectionId) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const handleSelectSection = (section: PrimarySection) => {
    const allowedTabs = getAllowedTabsForSection(section, permissions);
    const targetTab = allowedTabs[0];
    if (!targetTab) return;
    onSelectNav(targetTab.module, targetTab.subView, targetTab.id);
  };

  const firstName = permissions.displayName.split(' ')[0];

  return (
    <div className="min-h-screen flex bg-[#000000] text-[#FFFFFF]">
      {/* Collapsible Desktop Sidebar — Strictly 5 Main Sections */}
      <aside
        aria-label="Primary Navigation"
        className={`hidden lg:flex sticky top-0 h-screen bg-[#000000] text-[#FFFFFF] flex-col border-r border-[#1F1F1F] shrink-0 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[244px]'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center border-b border-[#1F1F1F] shrink-0">
          <button
            type="button"
            onClick={() => onSelectNav('dashboard', undefined, 'dashboard')}
            className="flex items-center gap-3 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35] rounded-xl"
          >
            <VexxLogoMark className="w-8 h-8" />
            {!sidebarCollapsed && (
              <span className="font-display font-bold text-base tracking-tight text-[#FFFFFF] whitespace-nowrap">
                VEXX
              </span>
            )}
          </button>
        </div>

        {/* 5 Primary Sections with Optional Dropdown Submenus */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-1.5">
          {PRIMARY_SECTIONS.map((section) => {
            const Icon = section.icon;
            const allowedTabs = getAllowedTabsForSection(section, permissions);
            const allowed = allowedTabs.length > 0;
            const isActive = !isSettingsActive && activeSection?.id === section.id;
            const hasSubmenu = allowedTabs.length > 1;
            const isExpanded = Boolean(expandedSections[section.id]);

            return (
              <div key={section.id} className="space-y-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!allowed}
                    onClick={() => handleSelectSection(section)}
                    title={sidebarCollapsed ? section.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex-1 min-w-0 flex items-center gap-3 h-11 px-3 rounded-2xl text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35] ${
                      !allowed
                        ? 'opacity-35 cursor-not-allowed text-[#636366]'
                        : isActive
                          ? 'bg-[#101C14] border border-[#1E3325] text-[#FFFFFF] font-semibold'
                          : 'border border-transparent text-[#8E9299] hover:bg-[#141414] hover:text-[#FFFFFF]'
                    } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                  >
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-[#DFFF35]' : 'text-[#636366]'
                      }`}
                    />
                    {!sidebarCollapsed && (
                      <span className="whitespace-nowrap truncate">{section.label}</span>
                    )}
                  </button>

                  {!sidebarCollapsed && hasSubmenu && allowed && (
                    <button
                      type="button"
                      onClick={() => toggleSectionDropdown(section.id)}
                      aria-label={`Toggle ${section.label} submenu`}
                      aria-expanded={isExpanded}
                      className="w-8 h-9 rounded-xl flex items-center justify-center text-[#636366] hover:text-[#FFFFFF] hover:bg-[#141414] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35]"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180 text-[#DFFF35]' : ''
                        }`}
                      />
                    </button>
                  )}
                </div>

                {/* Expandable Submenu Dropdown */}
                {!sidebarCollapsed && hasSubmenu && isExpanded && (
                  <div className="pl-10 pr-2 py-1 space-y-0.5">
                    {allowedTabs.map((tab) => {
                      const subActive = activeTab?.id === tab.id && isActive;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => onSelectNav(tab.module, tab.subView, tab.id)}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35] ${
                            subActive
                              ? 'text-[#DFFF35] font-semibold bg-[#101C14]'
                              : 'text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#141414]'
                          }`}
                        >
                          {tab.shortLabel ?? tab.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer: Role Summary + Settings Utility + Collapse */}
        <div className="p-3 border-t border-[#1F1F1F] space-y-1.5 shrink-0">
          {!sidebarCollapsed && (
            <div className="px-3 py-2.5 rounded-2xl bg-[#0D1610] border border-[#1E2F23] text-xs mb-1">
              <div className="font-semibold text-[#FFFFFF] truncate">{currentRole}</div>
              <div className="text-[11px] text-[#8E9299] truncate mt-0.5">
                {firstName} · Local demo
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onSelectNav('settings', 'preferences', 'settings')}
            title={sidebarCollapsed ? 'Settings' : undefined}
            aria-current={isSettingsActive ? 'page' : undefined}
            className={`w-full flex items-center gap-2.5 py-2 px-3 rounded-xl text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35] ${
              isSettingsActive
                ? 'bg-[#101C14] text-[#DFFF35]'
                : 'text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#141414]'
            } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Settings</span>}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium text-[#8E9299] hover:text-[#FFFFFF] hover:bg-[#141414] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35]"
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
        {/* Clean Top Header */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#000000]/92 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-white/[0.04]">
          {/* Left: Mobile logo + concise section title */}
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
                {headerTitle}
              </h1>
              <div className="hidden lg:block text-[11px] text-[#8E9299] truncate">
                {headerSubtitle}
              </div>
            </div>
          </div>

          {/* Center: Compact global search trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Open global search"
            className="hidden md:flex items-center gap-2.5 px-4 h-9 rounded-full bg-[#1C1C1E] hover:bg-[#242424] text-xs text-[#8E9299] transition-colors w-60 lg:w-72 border border-white/[0.06] shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#8E9299] shrink-0" />
            <span className="truncate">Search records...</span>
          </button>

          {/* Right: Currency toggle, search (mobile), alerts, profile/role */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="md:hidden w-9 h-9 rounded-full bg-[#1C1C1E] text-[#FFFFFF] flex items-center justify-center hover:bg-[#242424] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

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
                      ? 'bg-[#DFFF35] text-[#000000]'
                      : 'text-[#8E9299] hover:text-[#FFFFFF]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Notifications */}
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

            {/* Profile, Role Switcher & Settings Dropdown */}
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

                    {/* Mobile currency switcher inside profile menu */}
                    <div className="sm:hidden border-t border-white/[0.07] pt-3 flex items-center justify-between">
                      <span className="text-xs font-medium text-[#8E9299]">Currency</span>
                      <div className="flex items-center p-0.5 bg-[#000000] rounded-full">
                        {(['USD', 'KHR'] as CurrencyCode[]).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => onChangeCurrency(code)}
                            className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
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
                                  ? 'bg-[#101C14] border border-[#1E3325] text-[#FFFFFF]'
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
                          onSelectNav('settings', 'users', 'users');
                          setProfileOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs font-medium text-[#FFFFFF] hover:bg-[#242424] transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#8E9299]" />
                        <span>User Management</span>
                      </button>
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
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-10 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Floating 5-Item Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-2.5 left-3 right-3 z-40 h-16 px-1.5 rounded-full bg-[#0D1610]/94 backdrop-blur-xl border border-[#1E2F23] shadow-[0_14px_38px_rgba(0,0,0,0.9)] grid grid-cols-5 items-center"
      >
        {PRIMARY_SECTIONS.map((section) => {
          const Icon = section.icon;
          const allowed = isSectionAllowed(section, permissions);
          const isActive = !isSettingsActive && activeSection?.id === section.id;
          return (
            <button
              key={section.id}
              type="button"
              disabled={!allowed}
              onClick={() => handleSelectSection(section)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-12 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all whitespace-nowrap shrink-0 px-1 ${
                !allowed
                  ? 'opacity-30 cursor-not-allowed text-[#636366]'
                  : isActive
                    ? 'bg-[#DFFF35]/15 text-[#FFFFFF]'
                    : 'text-[#8E9299] hover:text-[#FFFFFF]'
              }`}
            >
              <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#DFFF35]' : ''}`} />
              <span className="text-[10px] font-medium leading-none mt-0.5 truncate max-w-full">
                {section.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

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
