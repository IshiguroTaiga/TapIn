import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BRAND } from '../config/brand';
import {
  LogOut,
  LayoutDashboard,
  Calendar,
  FileText,
  Cpu,
  Users,
  AlertTriangle,
  CheckSquare,
  Menu,
  X,
  ExternalLink,
  MoreHorizontal
} from 'lucide-react';

// Admin portal navigation (only rendered under /admin)
export default function AdminNavbar({ activeTab, onNavigate }) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Live Monitor', short: 'Monitor', icon: LayoutDashboard },
    { id: 'events', label: 'Events', short: 'Events', icon: Calendar },
    { id: 'task-reviews', label: 'Task Reviews', short: 'Reviews', icon: CheckSquare },
    { id: 'history', label: 'Attendance Records', short: 'Records', icon: FileText },
    { id: 'penalties', label: 'Penalties', short: 'Penalties', icon: AlertTriangle },
    { id: 'spoof-lab', label: 'Spoof Research', short: 'Research', icon: Cpu },
    ...(user?.role === 'superadmin' ? [{ id: 'admins', label: 'Admin Accounts', short: 'Accounts', icon: Users }] : [])
  ];

  // Most-used sections get a spot in the phone bottom bar
  const bottomBarIds = ['dashboard', 'events', 'task-reviews', 'history'];

  const go = (id) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="bg-brand-800 text-white">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => go('dashboard')}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
            >
              <img src={BRAND.logo} alt={`${BRAND.universityShort} seal`} className="w-10 h-10 rounded-full bg-white p-0.5 shrink-0" />
              <div className="leading-tight min-w-0">
                <div className="font-extrabold tracking-tight">
                  {BRAND.appName} <span className="text-gold-400">{BRAND.universityShort}</span>
                </div>
                <div className="text-[11px] text-brand-100 truncate">Admin Portal</div>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
                title="Open the student page in a new tab"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Student page</span>
              </a>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 text-white">
                <span className="w-2 h-2 rounded-full bg-gold-400" />
                {user?.username} · {user?.role === 'superadmin' ? 'Superadmin' : 'Admin'}
              </span>
              <button
                type="button"
                onClick={logout}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-white text-brand-800 hover:bg-gold-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Open menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
        <div className="mmsu-rule" />

        {/* Desktop tabs */}
        <nav className="hidden lg:block border-b border-gray-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`relative px-3.5 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                    isActive ? 'text-brand-800' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {isActive && <span className="absolute left-2 right-2 -bottom-px h-[3px] rounded-full bg-gold-500" />}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-gray-200 bg-white px-3 py-3 space-y-3">
            <nav className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`px-3 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 min-h-[48px] cursor-pointer ${
                      isActive ? 'bg-brand-700 text-white' : 'bg-gray-50 text-gray-800 border border-gray-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-gray-600">
                Signed in as <strong className="text-gray-900">{user?.username}</strong>
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold text-rose-700 bg-rose-50 border border-rose-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Phone bottom bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)] px-1 pb-[env(safe-area-inset-bottom)] flex items-stretch justify-around">
        {navItems.filter((i) => bottomBarIds.includes(i.id)).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className={`flex-1 flex flex-col items-center justify-center py-2 min-h-[56px] text-[11px] font-semibold cursor-pointer ${
                isActive ? 'text-brand-800' : 'text-gray-500'
              }`}
            >
              <span className={`px-4 py-1 rounded-full mb-0.5 ${isActive ? 'bg-gold-200' : ''}`}>
                <Icon className="w-5 h-5" />
              </span>
              <span>{item.short}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex-1 flex flex-col items-center justify-center py-2 min-h-[56px] text-[11px] font-semibold text-gray-500 cursor-pointer"
        >
          <span className="px-4 py-1 mb-0.5"><MoreHorizontal className="w-5 h-5" /></span>
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
