import {
  ArrowLeftRight,
  Coins,
  ExternalLink,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import logoUrl from '../assets/logo.jpg';
import { useAdminAuth } from '../hooks/useAdminAuth';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/points', label: 'Points Manager', icon: Coins, end: false },
  { to: '/admin/members', label: 'Members', icon: Users, end: false },
  { to: '/admin/transactions', label: 'Transactions', icon: ArrowLeftRight, end: false },
  { to: '/admin/offers', label: 'Offers', icon: Gift, end: false },
  { to: '/admin/settings', label: 'Leaderboard & Settings', icon: Settings, end: false },
];

export function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-[#F4F3F9] text-navy-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-950 text-slate-200 lg:flex">
        <div className="border-b border-white/10 p-5">
          <Link to="/admin" className="flex items-center gap-3">
            <img
              src={logoUrl}
              alt="SUPER SPEED XEROX"
              className="h-10 w-10 rounded-full border-2 border-gold-400 object-cover"
            />
            <div className="leading-tight">
              <p className="text-sm font-extrabold text-white">SUPER SPEED XEROX</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">
                Admin Control Panel
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin navigation">
          {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-royal-800 text-gold-300 shadow-sm'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <Link
            to="/leaderboard"
            className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <span className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-gold-400" />
              View Customer Site
            </span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <div className="rounded-xl bg-white/5 p-3 text-xs">
            <p className="font-bold text-white truncate">{admin?.Name || 'Admin'}</p>
            <p className="text-slate-400 truncate">
              {admin?.Role || 'Owner'} • {admin?.Username}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 flex-col bg-navy-950 text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 p-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={logoUrl}
                  alt="SUPER SPEED XEROX"
                  className="h-9 w-9 rounded-full border-2 border-gold-400 object-cover"
                />
                <span className="text-sm font-extrabold text-white">Admin Panel</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive
                        ? 'bg-royal-800 text-gold-300'
                        : 'text-slate-300 hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-white/10 p-4 space-y-2">
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Customer Website
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile/Desktop Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-royal-100 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-navy-900 hover:bg-slate-50 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-royal-700">
                SUPER SPEED XEROX
              </p>
              <p className="text-sm font-bold text-navy-900">Loyalty Management</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-navy-900">{admin?.Name}</p>
              <p className="text-[11px] text-slate-500">{admin?.Role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 lg:hidden"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>

        {/* Mobile Bottom Admin Nav */}
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-royal-100 bg-white pb-safe lg:hidden">
          {ADMIN_NAV.slice(0, 5).map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold ${
                  isActive ? 'text-royal-800' : 'text-slate-500'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{label.split(' ')[0]}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
