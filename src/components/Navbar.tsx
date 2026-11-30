import { useState } from 'react';
import { Menu, Shield, X } from 'lucide-react';
import { JPL_CREST_IMAGE, TOURNAMENT_NAME } from '../types/tournament';

export type ActiveView = 'public' | 'ceo';

interface NavbarProps {
  activeView: ActiveView;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
  isCeoAuthenticated: boolean;
  tournamentName?: string;
}

export function Navbar({
  activeView,
  onNavigateView,
  isCeoAuthenticated,
  tournamentName = TOURNAMENT_NAME
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleLinkClick = (view: ActiveView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigateView(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#070709]/90 backdrop-blur-md border-b border-amber-500/15">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('public', 'top')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md py-1"
        >
          <span className="w-8 h-8 rounded-md overflow-hidden border border-amber-500/30 bg-[#121218] flex items-center justify-center shrink-0">
            {!logoError ? (
              <img
                src={JPL_CREST_IMAGE}
                alt={`${tournamentName} crest`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Shield className="w-4 h-4 text-amber-400" />
            )}
          </span>
          <span className="font-display text-2xl font-bold tracking-wider text-amber-400">
            {tournamentName}
          </span>
        </button>

        {/* Zone 2: 4 Single-line Text Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-300"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('public', 'top')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              activeView === 'public'
                ? 'border-transparent hover:border-amber-400 hover:text-amber-300'
                : 'border-transparent hover:border-amber-400 hover:text-amber-300'
            }`}
          >
            Tournament
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('public', 'teams')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-amber-400 hover:text-amber-300 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Teams
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('public', 'register')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-amber-400 hover:text-amber-300 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('ceo')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              activeView === 'ceo'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent hover:border-amber-400 hover:text-amber-300'
            }`}
          >
            {isCeoAuthenticated ? 'CEO Dashboard' : 'CEO Portal'}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {activeView === 'public' ? (
            <button
              type="button"
              onClick={() => handleLinkClick('public', 'register')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              Register Now
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLinkClick('public', 'top')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#16161E] border border-amber-500/35 text-amber-300 font-semibold text-sm hover:bg-amber-500/10 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              Public Site
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/10 bg-[#121218] text-stone-200 hover:border-amber-500/40 hover:text-amber-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-amber-500/15 bg-[#0B0B0F] px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleLinkClick('public', 'top')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-stone-200 hover:bg-white/5 hover:text-amber-300 transition-colors"
          >
            Tournament
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('public', 'teams')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-stone-200 hover:bg-white/5 hover:text-amber-300 transition-colors"
          >
            Teams
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('public', 'register')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-stone-200 hover:bg-white/5 hover:text-amber-300 transition-colors"
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('ceo')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-amber-400 hover:bg-amber-500/10 transition-colors"
          >
            {isCeoAuthenticated ? 'CEO Dashboard' : 'CEO Portal'}
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() =>
                activeView === 'public'
                  ? handleLinkClick('public', 'register')
                  : handleLinkClick('public', 'top')
              }
              className="w-full px-4 py-3 rounded-lg bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
            >
              {activeView === 'public' ? 'Register Now' : 'Back to Public Site'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
