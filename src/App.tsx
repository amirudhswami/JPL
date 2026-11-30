import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CeoDashboard } from './components/CeoDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { MobileAppBar } from './components/MobileAppBar';
import { Navbar, type ActiveView } from './components/Navbar';
import { OfflineIndicator } from './components/PWAInstallControls';
import { RegistrationSection } from './components/RegistrationSection';
import { TeamCardsSection } from './components/TeamCardsSection';
import {
  auth,
  buildDefaultTeamRecords,
  ensureInitialTeamsIfUnset,
  runCeoInitialSync,
  subscribeToTeams,
  subscribeToTournamentSettings,
  verifyCeoAccess
} from './lib/firebase';
import {
  DEFAULT_TOURNAMENT_SETTINGS,
  type TeamRecord,
  type TournamentSettings
} from './types/tournament';

function JplPortal() {
  const [activeView, setActiveView] = useState<ActiveView>('public');
  const [settings, setSettings] = useState<TournamentSettings>(() => ({
    ...DEFAULT_TOURNAMENT_SETTINGS
  }));
  const [teams, setTeams] = useState<TeamRecord[]>(() => buildDefaultTeamRecords());
  const [hasLoadedTeamsFromDb, setHasLoadedTeamsFromDb] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [teamsError, setTeamsError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isCeoVerified, setIsCeoVerified] = useState(false);

  useEffect(() => {
    void ensureInitialTeamsIfUnset();

    const unsubscribeSettings = subscribeToTournamentSettings(
      (nextSettings) => {
        setSettings(nextSettings);
      },
      () => {
        // Keep defaults if settings read fails transiently
      }
    );

    const unsubscribeTeams = subscribeToTeams(
      (liveTeams) => {
        setTeams(liveTeams);
        setHasLoadedTeamsFromDb(true);
        setTeamsError(null);
      },
      (err) => {
        setTeamsError(err.message);
      }
    );

    const unsubscribeAuth = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsCeoVerified(false);
        setAuthReady(true);
        return;
      }
      const verified = await verifyCeoAccess(nextUser);
      setIsCeoVerified(verified);
      setAuthReady(true);
      if (verified) {
        void runCeoInitialSync().catch(() => {
          // Non-fatal
        });
      }
    });

    return () => {
      unsubscribeSettings();
      unsubscribeTeams();
      unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    if (settings.tournamentName) {
      document.title = settings.tournamentName;
    }
  }, [settings.tournamentName]);

  const scrollToSection = (sectionId?: string) => {
    if (!sectionId) return;
    window.requestAnimationFrame(() => {
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleNavigateView = (view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'public') {
      scrollToSection(sectionId);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectTeamFromCard = (teamId: string) => {
    setSelectedTeamId(teamId);
    scrollToSection('register');
  };

  const displayedTeams =
    hasLoadedTeamsFromDb || settings.initialized ? teams : buildDefaultTeamRecords();
  const totalRegistered = displayedTeams.reduce((sum, team) => sum + team.playerCount, 0);
  const totalCapacity = displayedTeams.reduce((sum, team) => sum + team.maxPlayers, 0);
  const openTeamsCount = displayedTeams.filter(
    (team) => team.registrationOpen && team.playerCount < team.maxPlayers
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#070709] text-stone-100 pb-14 md:pb-0">
      <Navbar
        activeView={activeView}
        onNavigateView={handleNavigateView}
        isCeoAuthenticated={isCeoVerified}
        tournamentName={settings.tournamentName}
      />

      {teamsError && activeView === 'public' && (
        <div className="bg-rose-500/10 border-b border-rose-500/30 px-4 py-2 text-center text-xs text-rose-200">
          Unable to synchronize live team slots. Please refresh the page.
        </div>
      )}

      <main className="flex-1">
        {activeView === 'public' ? (
          <>
            <HeroSection
              settings={settings}
              totalTeams={displayedTeams.length}
              totalRegistered={totalRegistered}
              totalCapacity={totalCapacity}
              openTeamsCount={openTeamsCount}
              onRegisterClick={() => scrollToSection('register')}
              onTeamsClick={() => scrollToSection('teams')}
            />
            <TeamCardsSection
              teams={displayedTeams}
              tournamentName={settings.tournamentName}
              registrationGlobalOpen={settings.registrationGlobalOpen}
              selectedTeamId={selectedTeamId}
              onSelectTeam={handleSelectTeamFromCard}
            />
            <RegistrationSection
              teams={displayedTeams}
              tournamentName={settings.tournamentName}
              registrationGlobalOpen={settings.registrationGlobalOpen}
              selectedTeamId={selectedTeamId}
              onSelectedTeamChange={setSelectedTeamId}
            />
          </>
        ) : (
          <CeoDashboard
            teams={displayedTeams}
            settings={settings}
            user={user}
            authReady={authReady}
            isCeoVerified={isCeoVerified}
            onBackToPublic={() => handleNavigateView('public', 'top')}
          />
        )}
      </main>

      <Footer
        tournamentName={settings.tournamentName}
        founderName={settings.founderName}
        onNavigateView={handleNavigateView}
      />
      <MobileAppBar activeView={activeView} onNavigateView={handleNavigateView} />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <JplPortal />
    </ErrorBoundary>
  );
}
