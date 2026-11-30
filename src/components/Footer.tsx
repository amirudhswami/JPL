import { FOUNDER_CEO_NAME, TOURNAMENT_NAME } from '../types/tournament';
import { type ActiveView } from './Navbar';
import { PWAInstallButton } from './PWAInstallControls';

interface FooterProps {
  tournamentName?: string;
  founderName?: string;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
}

export function Footer({
  tournamentName = TOURNAMENT_NAME,
  founderName = FOUNDER_CEO_NAME,
  onNavigateView
}: FooterProps) {
  return (
    <footer className="bg-[#070709] border-t border-white/10 py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="font-display text-2xl font-bold tracking-wider text-amber-400">
            {tournamentName}
          </div>
          <p className="text-xs text-stone-400">
            Founder &amp; CEO: {founderName} · Official Cricket Tournament App
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-stone-400">
          <button
            type="button"
            onClick={() => onNavigateView('public', 'teams')}
            className="hover:text-amber-300 transition-colors"
          >
            Teams
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('public', 'register')}
            className="hover:text-amber-300 transition-colors"
          >
            Player Registration
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('ceo')}
            className="hover:text-amber-300 transition-colors"
          >
            CEO Portal
          </button>
          <PWAInstallButton compact />
        </div>
      </div>
    </footer>
  );
}
