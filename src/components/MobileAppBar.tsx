import { ClipboardList, Crown, Home, Users } from 'lucide-react';
import { type ActiveView } from './Navbar';

interface MobileAppBarProps {
  activeView: ActiveView;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
}

export function MobileAppBar({ activeView, onNavigateView }: MobileAppBarProps) {
  return (
    <nav
      aria-label="Mobile App Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0B0B0F]/95 backdrop-blur-md border-t border-amber-500/20 grid grid-cols-4"
    >
      <button
        type="button"
        onClick={() => onNavigateView('public', 'top')}
        className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
          activeView === 'public' ? 'text-amber-400' : 'text-stone-400 hover:text-stone-200'
        }`}
      >
        <Home className="w-4 h-4" />
        <span>Home</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigateView('public', 'teams')}
        className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-stone-300 hover:text-amber-300 transition-colors"
      >
        <Users className="w-4 h-4" />
        <span>Teams</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigateView('public', 'register')}
        className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-stone-300 hover:text-amber-300 transition-colors"
      >
        <ClipboardList className="w-4 h-4" />
        <span>Register</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigateView('ceo')}
        className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
          activeView === 'ceo' ? 'text-amber-400' : 'text-stone-300 hover:text-amber-300'
        }`}
      >
        <Crown className="w-4 h-4" />
        <span>CEO</span>
      </button>
    </nav>
  );
}
