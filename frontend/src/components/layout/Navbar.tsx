import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  ClipboardList,
  LayoutDashboard,
  Moon,
  Sun,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useCartStore } from '../../store/cartStore';

interface NavbarProps {
  dark: boolean;
  onToggleDark: () => void;
}

const NAV_LINKS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/create', label: 'Catalogue', icon: ShoppingBag },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
];

export const Navbar: React.FC<NavbarProps> = ({ dark, onToggleDark }) => {
  const { pathname } = useLocation();
  const itemCount = useCartStore((s) => s.itemCount());

  const isActive = (to: string) =>
    to === '/' ? pathname === '/' : pathname.startsWith(to);

  return (
    <nav className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur-md shadow-[0_4px_12px_0_rgba(0,0,0,0.04)] dark:border-gray-800 dark:bg-gray-900/95">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
              <ShoppingBag size={18} />
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold tracking-tight text-gray-900 dark:text-white">
                FYND
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-500">
                Console
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links (Myntra-style bottom border indicator) */}
          <div className="hidden sm:flex h-full items-center gap-6">
            {NAV_LINKS.map(({ to, label, icon: Icon }) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={clsx(
                    'flex h-full items-center gap-2 border-b-[3px] px-1 text-xs font-bold uppercase tracking-wider transition-colors',
                    active
                      ? 'border-brand-500 text-gray-900 dark:text-white'
                      : 'border-transparent text-gray-500 hover:border-gray-200 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  )}
                >
                  <Icon size={15} className={active ? 'text-brand-500' : ''} />
                  {label}
                </Link>
              );
            })}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <Link
              to="/create"
              className="relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <ShoppingBag size={18} className="text-gray-700 dark:text-gray-200" />
              <span className="hidden md:inline">Bag</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white animate-scale-in">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </Link>

            <button
              onClick={onToggleDark}
              className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              aria-label="Toggle theme"
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="flex gap-1 pb-2 sm:hidden">
          {NAV_LINKS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={clsx(
                'flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-bold uppercase tracking-wider',
                isActive(to)
                  ? 'text-brand-500'
                  : 'text-gray-500 dark:text-gray-400'
              )}
            >
              <Icon size={15} />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};
