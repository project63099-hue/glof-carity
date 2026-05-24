import { useState } from 'react';
import { User } from '../types';
import { QrCode, LogOut, Shield, Award, Users, Heart } from 'lucide-react';

interface NavigationProps {
  currentUser: User | null;
  onLogout: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  stats: any;
}

export default function Navigation({
  currentUser,
  onLogout,
  activeTab,
  setActiveTab,
  stats
}: NavigationProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-stone-100 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo / Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-950 text-emerald-400 font-bold shadow-sm">
            <Heart className="h-5 w-5 fill-emerald-400 stroke-none" />
          </div>
          <div>
            <h1 className="font-sans text-lg font-bold tracking-tight text-teal-950 leading-tight">
              AURA
            </h1>
            <p className="font-mono text-[10px] uppercase tracking-wider text-stone-400">
              GIVING PLATFORM
            </p>
          </div>
        </div>

        {/* Desktop Tabs */}
        <nav className="hidden md:flex space-x-1">
          <button
            onClick={() => setActiveTab('home')}
            className={`rounded-lg px-4 py-2 font-sans text-sm font-medium transition-all ${
              activeTab === 'home'
                ? 'bg-stone-50 text-teal-950 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]'
                : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50/50'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('charities')}
            className={`rounded-lg px-4 py-2 font-sans text-sm font-medium transition-all ${
              activeTab === 'charities'
                ? 'bg-stone-50 text-teal-950 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]'
                : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50/50'
            }`}
          >
            Charity Directory
          </button>
          
          {currentUser && (
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`rounded-lg px-4 py-2 font-sans text-sm font-medium transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-stone-50 text-teal-950 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]'
                  : 'text-stone-500 hover:text-stone-900 hover:bg-stone-50/50'
              }`}
            >
              Member Dashboard
            </button>
          )}

          {currentUser?.role === 'admin' && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 font-sans text-sm font-semibold transition-all ${
                activeTab === 'admin'
                  ? 'bg-teal-950 text-emerald-400 shadow-sm'
                  : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              <Shield className="h-4 w-4" />
              Admin Control
            </button>
          )}
        </nav>

        {/* User Account & Quick Switcher */}
        <div className="flex items-center gap-4">
          
          {/* Jackpot Quick Badge */}
          <div className="hidden lg:flex flex-col items-end border-r border-stone-200 pr-4">
            <span className="font-mono text-[9px] font-bold text-stone-400 uppercase tracking-widest">
              EST. JACKPOT POOL
            </span>
            <span className="font-sans text-sm font-extrabold text-teal-950">
              ${(stats?.currentJackpot || 1800).toLocaleString()}
            </span>
          </div>

          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 rounded-full border border-stone-200 bg-white p-1 pr-3 hover:bg-stone-50 transition-colors"
                id="user-menu-btn"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-teal-950 font-sans font-bold text-sm border border-stone-200">
                  {currentUser.name.trim().charAt(0)}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="font-sans text-xs font-semibold text-stone-800 leading-none">
                    {currentUser.name}
                  </p>
                  <span className="font-mono text-[9px] uppercase tracking-wider text-emerald-600 font-bold">
                    {currentUser.role}
                  </span>
                </div>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-stone-100 bg-white p-2 shadow-xl ring-1 ring-black/5 animate-in fade-in slide-in-from-top-3 duration-200">
                  <div className="px-3 py-2 border-b border-stone-50">
                    <p className="font-sans text-xs font-medium text-stone-400">Authenticated as</p>
                    <p className="font-sans text-sm font-bold text-stone-900 truncate">{currentUser.email}</p>
                  </div>
                  
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setActiveTab('dashboard');
                        setDropdownOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-sans text-sm text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      <Award className="h-4 w-4 text-emerald-600" />
                      Winnings & Scoring
                    </button>
                    {currentUser.role === 'admin' && (
                      <button
                        onClick={() => {
                          setActiveTab('admin');
                          setDropdownOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-sans text-sm text-stone-600 hover:bg-stone-50 transition-colors"
                      >
                        <Shield className="h-4 w-4 text-amber-600" />
                        Admin Operations
                      </button>
                    )}
                  </div>

                  <div className="border-t border-stone-100 mt-1 pt-1">
                    <button
                      onClick={() => {
                        onLogout();
                        setDropdownOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-sans text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('auth-register')}
                className="rounded-lg bg-teal-950 px-4 py-2 font-sans text-xs font-bold text-emerald-400 shadow-sm hover:bg-teal-900 transition-colors"
                id="header-signup-btn"
              >
                Sign Up
              </button>
            </div>
          )}

        </div>
      </div>

      {/* Mobile Navigation Tabs */}
      <div className="flex md:hidden border-t border-stone-100 bg-stone-50/70 p-1">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex-1 text-center py-2 font-sans text-xs font-medium ${
            activeTab === 'home' ? 'text-teal-950 font-bold' : 'text-stone-500'
          }`}
        >
          Home
        </button>
        <button
          onClick={() => setActiveTab('charities')}
          className={`flex-1 text-center py-2 font-sans text-xs font-medium ${
            activeTab === 'charities' ? 'text-teal-950 font-bold' : 'text-stone-500'
          }`}
        >
          Charities
        </button>
        {currentUser && (
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 text-center py-2 font-sans text-xs font-medium ${
              activeTab === 'dashboard' ? 'text-teal-950 font-bold' : 'text-stone-500'
            }`}
          >
            Dashboard
          </button>
        )}
        {currentUser?.role === 'admin' && (
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex-1 text-center py-2 font-sans text-xs font-semibold ${
              activeTab === 'admin' ? 'text-amber-800' : 'text-amber-600'
            }`}
          >
            Admin
          </button>
        )}
      </div>
    </header>
  );
}
