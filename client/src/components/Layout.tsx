import React, { useState } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  Library,
  Store,
  Tag,
  CheckCircle,
  ShieldCheck,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Menu,
  X,
  ShoppingBag,
  Bell,
  ChevronDown,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';
import { AmbientBackground } from './AmbientBackground';
import { ExperienceOverlay } from './ExperienceOverlay';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/create', label: 'Create Promotion', icon: Sparkles },
  { to: '/library', label: 'Promotion Library', icon: Library },
  { to: '/branches', label: 'Branch Management', icon: Store },
  { to: '/offers', label: 'Offer Management', icon: Tag },
  { to: '/approvals', label: 'Approval Center', icon: CheckCircle },
  { to: '/validations', label: 'Validation History', icon: ShieldCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROLE_LABELS: Record<string, string> = {
  administrator: 'Administrator',
  promotion_creator: 'Promotion Creator',
  branch_manager: 'Branch Manager',
};

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { notifications, dismissNotification } = useExperience();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();

  const currentTitle =
    NAV_ITEMS.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    )?.label || 'PromoLocal AI';

  const initials = getInitials(user?.name);

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[#0E172C] text-[#F1F4FF] select-none relative overflow-hidden border-r border-[#8294FF]/15">
      {/* Subtle Blue Ambient Glow */}
      <div className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-[#536BFF]/15 blur-3xl" />

      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#8294FF]/15 shrink-0 relative z-10">
        <Link
          to="/"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2.5 overflow-hidden group"
        >
          <div className="w-8 h-8 rounded-xl bg-[#536BFF]/25 border border-[#687EFF]/50 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(83,107,255,0.3)] transition-transform duration-200 group-hover:scale-110">
            <ShoppingBag className="w-4 h-4 text-[#8294FF]" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="font-display text-sm font-bold tracking-tight text-[#F1F4FF] truncate">
                PromoLocal AI
              </p>
              <p className="text-[10px] text-[#8294FF] tracking-wide truncate">
                Retail Automation
              </p>
            </div>
          )}
        </Link>

        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351] transition-all duration-150"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351] transition-colors"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-2.5 py-5 space-y-1.5 overflow-y-auto relative z-10">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => isMobile && setMobileOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#536BFF]/30 to-[#8294FF]/15 text-[#F1F4FF] border border-[#687EFF]/45 shadow-[0_0_20px_-4px_rgba(83,107,255,0.45)]'
                    : 'text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351]/80 hover:translate-x-1 border border-transparent'
                }`
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-[#536BFF] shadow-[0_0_10px_#536BFF]" />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-all duration-200 group-hover:scale-110 ${
                      isActive
                        ? 'text-[#8294FF]'
                        : 'text-[#A8B4CD]/80 group-hover:text-[#8294FF]'
                    }`}
                  />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Profile Card */}
      <div className="p-3 border-t border-[#8294FF]/15 shrink-0 relative z-10">
        {!collapsed || isMobile ? (
          <div className="bg-[#192844]/85 rounded-xl p-2.5 border border-[#8294FF]/20 hover:border-[#687EFF]/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#536BFF]/25 border border-[#687EFF]/50 text-[#F1F4FF] text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F1F4FF] truncate">{user?.name}</p>
                  <p className="text-[11px] text-[#8294FF] truncate">
                    {ROLE_LABELS[user?.role || ''] || user?.role}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="p-1.5 rounded-lg text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351] transition-colors shrink-0"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={logout}
            className="w-full p-2 rounded-lg text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351] flex justify-center transition-colors"
            title={`Sign out (${user?.name})`}
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#111B32] text-[#F1F4FF] relative">
      <AmbientBackground />
      <ExperienceOverlay />
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 relative z-20 transition-all duration-200 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#090F1E]/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-60 max-w-[82vw] h-full z-10 shadow-elevated">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <header className="h-16 bg-[#14203B]/85 backdrop-blur-xl border-b border-[#8294FF]/15 px-4 sm:px-7 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg border border-[#8294FF]/25 text-[#F1F4FF] hover:bg-[#223351] transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-semibold text-[#F1F4FF] leading-tight truncate">
                {currentTitle}
              </h1>
              <div className="flex items-center gap-1.5 text-xs text-[#A8B4CD] mt-0.5">
                <span>PromoLocal AI</span>
                <span>/</span>
                <span className="text-[#8294FF] font-medium truncate">{currentTitle}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            {/* Animated Notification Bell */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setUserMenuOpen(false);
              }}
              className="group relative p-2 rounded-xl text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351] border border-transparent hover:border-[#687EFF]/40 hover:shadow-[0_0_16px_rgba(83,107,255,0.28)] transition-all duration-200"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#536BFF] ring-2 ring-[#14203B] animate-pulse" />
            </button>

            {notifOpen && (
              <div className="absolute right-14 top-12 w-72 bg-[#1B2943] border border-[#8294FF]/25 rounded-xl shadow-elevated p-3 z-30 text-xs space-y-1.5 animate-fade-up">
                <div className="flex items-center justify-between pb-2 border-b border-[#8294FF]/15">
                  <span className="font-semibold text-[#F1F4FF]">
                    Workspace Alerts{notifications.length > 0 ? ` (${notifications.length})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#A8B4CD] hover:text-[#F1F4FF]"
                  >
                    Close
                  </button>
                </div>
                {notifications.length > 0 && (
                  <div className="max-h-48 overflow-y-auto space-y-1 pb-1.5 border-b border-[#8294FF]/15">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-2 rounded-lg bg-[#111B32]/75 border border-[#8294FF]/15 flex items-start justify-between gap-2"
                      >
                        <Link
                          to={n.linkTo || '/'}
                          onClick={() => setNotifOpen(false)}
                          className="min-w-0 flex-1"
                        >
                          <p className="font-semibold text-[#F1F4FF] truncate">{n.title}</p>
                          <p className="text-[11px] text-[#A8B4CD] leading-snug mt-0.5">
                            {n.message}
                          </p>
                        </Link>
                        <button
                          type="button"
                          onClick={() => dismissNotification(n.id)}
                          className="text-[#A8B4CD] hover:text-[#F1F4FF] shrink-0"
                          aria-label="Dismiss alert"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <Link
                  to="/approvals"
                  onClick={() => setNotifOpen(false)}
                  className="block p-2 rounded-lg hover:bg-[#223351] text-[#A8B4CD] hover:text-[#F1F4FF] transition-colors"
                >
                  Review queue in{' '}
                  <span className="font-semibold text-[#8294FF]">Approval Center</span>
                </Link>
                <Link
                  to="/offers"
                  onClick={() => setNotifOpen(false)}
                  className="block p-2 rounded-lg hover:bg-[#223351] text-[#A8B4CD] hover:text-[#F1F4FF] transition-colors"
                >
                  Check expiring offers in{' '}
                  <span className="font-semibold text-[#8294FF]">Offer Management</span>
                </Link>
              </div>
            )}

            {/* Role Indicator */}
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium bg-[#536BFF]/20 text-[#8294FF] border border-[#536BFF]/35">
              {ROLE_LABELS[user?.role || '']}
            </span>

            {/* Profile Avatar + Animated Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="group flex items-center gap-1.5 p-1 pr-2 rounded-full border border-[#8294FF]/25 bg-[#1B2943] hover:border-[#687EFF] hover:shadow-[0_0_16px_rgba(83,107,255,0.28)] transition-all duration-200"
                aria-label="Profile menu"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#536BFF] to-[#8294FF] text-[#F1F4FF] text-[11px] font-semibold flex items-center justify-center">
                  {initials}
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#A8B4CD] group-hover:text-[#F1F4FF] transition-transform duration-200 ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-11 w-60 bg-[#1B2943] border border-[#8294FF]/25 rounded-xl shadow-elevated p-2 z-30 text-xs animate-fade-up">
                  <div className="px-2.5 py-2 border-b border-[#8294FF]/15 mb-1">
                    <p className="font-semibold text-[#F1F4FF] truncate">{user?.name}</p>
                    <p className="text-[11px] text-[#A8B4CD] truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[#F1F4FF] hover:bg-[#223351] transition-colors"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-[#8294FF]" />
                    Account & Settings
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[#F87171] hover:bg-[#3A212C] transition-colors text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 max-w-[1440px] w-full mx-auto">
          <div key={location.pathname} className="animate-fade-up">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
