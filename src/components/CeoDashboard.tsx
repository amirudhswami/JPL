import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { type User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Download,
  Edit3,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import {
  addTeamByCeo,
  deleteRegistrationByCeo,
  deleteTeamByCeo,
  registerPlayer,
  signInCeoWithGoogle,
  signOutCeo,
  subscribeToRegistrations,
  syncTeamCountsByCeo,
  updateRegistrationByCeo,
  updateTeamByCeo,
  updateTournamentSettingsByCeo
} from '../lib/firebase';
import {
  FOUNDER_CEO_NAME,
  MAX_TEAM_CAPACITY,
  MIN_TEAM_CAPACITY,
  PLAYER_NAME_MAX_LENGTH,
  PLAYER_NAME_MIN_LENGTH,
  PRESET_TEAM_CRESTS,
  SHORT_CODE_MAX_LENGTH,
  TAGLINE_MAX_LENGTH,
  TEAM_NAME_MAX_LENGTH,
  TEAM_NAME_MIN_LENGTH,
  type RegistrationRecord,
  type TeamRecord,
  type TournamentSettings
} from '../types/tournament';

interface CeoDashboardProps {
  teams: TeamRecord[];
  settings: TournamentSettings;
  user: User | null;
  authReady: boolean;
  isCeoVerified: boolean;
  onBackToPublic: () => void;
}

type DashboardTab = 'players' | 'teams' | 'settings';

function formatTimestamp(date: Date | null): string {
  if (!date) return 'Pending sync';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function CeoDashboard({
  teams,
  settings,
  user,
  authReady,
  isCeoVerified,
  onBackToPublic
}: CeoDashboardProps) {
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<DashboardTab>('players');
  const [searchQuery, setSearchQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState<string>('all');

  // Add player modal
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerTeamId, setNewPlayerTeamId] = useState('');
  const [addingPlayer, setAddingPlayer] = useState(false);

  // Edit player modal
  const [editingPlayer, setEditingPlayer] = useState<RegistrationRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editTeamId, setEditTeamId] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete player confirmation modal
  const [deletingPlayer, setDeletingPlayer] = useState<RegistrationRecord | null>(null);
  const [deletingInProgress, setDeletingInProgress] = useState(false);

  // Add team modal
  const [showAddTeamModal, setShowAddTeamModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamShortCode, setNewTeamShortCode] = useState('');
  const [newTeamTagline, setNewTeamTagline] = useState('');
  const [newTeamMaxPlayers, setNewTeamMaxPlayers] = useState(settings.defaultMaxPlayers);
  const [newTeamImageUrl, setNewTeamImageUrl] = useState(PRESET_TEAM_CRESTS[2].url);
  const [addingTeam, setAddingTeam] = useState(false);

  // Edit team modal
  const [editingTeam, setEditingTeam] = useState<TeamRecord | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamShortCode, setEditTeamShortCode] = useState('');
  const [editTeamTagline, setEditTeamTagline] = useState('');
  const [editTeamMaxPlayers, setEditTeamMaxPlayers] = useState(13);
  const [editTeamImageUrl, setEditTeamImageUrl] = useState('');
  const [editTeamOrder, setEditTeamOrder] = useState(1);
  const [savingTeamEdit, setSavingTeamEdit] = useState(false);

  // Delete team confirmation modal
  const [deletingTeam, setDeletingTeam] = useState<TeamRecord | null>(null);
  const [deletingTeamInProgress, setDeletingTeamInProgress] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    tournamentName: settings.tournamentName,
    founderName: settings.founderName,
    heroHeadline: settings.heroHeadline,
    heroSubtitle: settings.heroSubtitle,
    announcementBanner: settings.announcementBanner,
    defaultMaxPlayers: settings.defaultMaxPlayers,
    registrationGlobalOpen: settings.registrationGlobalOpen
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const [busyTeamId, setBusyTeamId] = useState<string | null>(null);
  const [syncingCounts, setSyncingCounts] = useState(false);

  useEffect(() => {
    setSettingsForm({
      tournamentName: settings.tournamentName,
      founderName: settings.founderName,
      heroHeadline: settings.heroHeadline,
      heroSubtitle: settings.heroSubtitle,
      announcementBanner: settings.announcementBanner,
      defaultMaxPlayers: settings.defaultMaxPlayers,
      registrationGlobalOpen: settings.registrationGlobalOpen
    });
  }, [settings]);

  useEffect(() => {
    if (!authReady || !isCeoVerified) {
      setRegistrations([]);
      setLoadingRegistrations(false);
      return;
    }

    setLoadingRegistrations(true);
    setDashboardError(null);

    const unsubscribe = subscribeToRegistrations(
      (records) => {
        setRegistrations(records);
        setLoadingRegistrations(false);
      },
      (err) => {
        setDashboardError(err.message);
        setLoadingRegistrations(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, isCeoVerified]);

  const handleCeoLogin = async () => {
    setAuthLoading(true);
    setDashboardError(null);
    try {
      await signInCeoWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        setDashboardError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    setDashboardError(null);
    try {
      await signOutCeo();
    } finally {
      setAuthLoading(false);
    }
  };

  const teamWiseLiveCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const team of teams) {
      counts.set(team.id, 0);
    }
    for (const reg of registrations) {
      counts.set(reg.teamId, (counts.get(reg.teamId) || 0) + 1);
    }
    return counts;
  }, [teams, registrations]);

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (teamFilter !== 'all' && reg.teamId !== teamFilter) {
        return false;
      }
      if (q && !reg.playerName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [registrations, searchQuery, teamFilter]);

  const totalRegistered = registrations.length;
  const totalCapacity = teams.reduce((sum, team) => sum + team.maxPlayers, 0);
  const remainingSlots = Math.max(0, totalCapacity - totalRegistered);
  const fullTeamsCount = teams.filter((t) => t.playerCount >= t.maxPlayers).length;
  const openTeamsCount = teams.filter(
    (t) => t.registrationOpen && t.playerCount < t.maxPlayers
  ).length;

  const openAddPlayerModal = () => {
    const firstOpen = teams.find((t) => t.playerCount < t.maxPlayers) || teams[0];
    setNewPlayerName('');
    setNewPlayerTeamId(firstOpen ? firstOpen.id : '');
    setDashboardError(null);
    setShowAddPlayerModal(true);
  };

  const handleAddPlayerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPlayerTeamId) {
      setDashboardError('Please select a team.');
      return;
    }
    setAddingPlayer(true);
    setDashboardError(null);
    try {
      const res = await registerPlayer(newPlayerName, newPlayerTeamId, true);
      setActionNotice(`Added ${res.playerName} to ${res.teamName}.`);
      setShowAddPlayerModal(false);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Unable to add player.');
    } finally {
      setAddingPlayer(false);
    }
  };

  const openEditModal = (player: RegistrationRecord) => {
    setEditingPlayer(player);
    setEditName(player.playerName);
    setEditTeamId(player.teamId);
    setDashboardError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPlayer) return;
    setSavingEdit(true);
    setDashboardError(null);
    try {
      await updateRegistrationByCeo(editingPlayer.id, editName, editTeamId);
      setActionNotice(`Updated registration for ${editName.trim()}.`);
      setEditingPlayer(null);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to update player.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPlayer) return;
    setDeletingInProgress(true);
    setDashboardError(null);
    try {
      await deleteRegistrationByCeo(deletingPlayer.id);
      setActionNotice(`Removed ${deletingPlayer.playerName} from ${deletingPlayer.teamName}.`);
      setDeletingPlayer(null);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to delete registration.');
    } finally {
      setDeletingInProgress(false);
    }
  };

  const openAddTeamModal = () => {
    setNewTeamName('');
    setNewTeamShortCode('');
    setNewTeamTagline('United in Spirit. Built to Win.');
    setNewTeamMaxPlayers(settings.defaultMaxPlayers);
    setNewTeamImageUrl(PRESET_TEAM_CRESTS[2].url);
    setDashboardError(null);
    setShowAddTeamModal(true);
  };

  const handleAddTeamSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAddingTeam(true);
    setDashboardError(null);
    try {
      const created = await addTeamByCeo({
        name: newTeamName,
        shortCode: newTeamShortCode,
        tagline: newTeamTagline,
        imageUrl: newTeamImageUrl,
        maxPlayers: newTeamMaxPlayers,
        order: teams.length + 1
      });
      setActionNotice(`Added new team ${created.name}.`);
      setShowAddTeamModal(false);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to create new team.');
    } finally {
      setAddingTeam(false);
    }
  };

  const openEditTeamModal = (team: TeamRecord) => {
    setEditingTeam(team);
    setEditTeamName(team.name);
    setEditTeamShortCode(team.shortCode);
    setEditTeamTagline(team.tagline);
    setEditTeamMaxPlayers(team.maxPlayers);
    setEditTeamImageUrl(team.imageUrl);
    setEditTeamOrder(team.order);
    setDashboardError(null);
  };

  const handleSaveTeamEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    setSavingTeamEdit(true);
    setDashboardError(null);
    try {
      await updateTeamByCeo(
        editingTeam.id,
        {
          name: editTeamName,
          shortCode: editTeamShortCode,
          tagline: editTeamTagline,
          maxPlayers: editTeamMaxPlayers,
          imageUrl: editTeamImageUrl,
          order: editTeamOrder
        },
        registrations
      );
      setActionNotice(`Saved updates for ${editTeamName.trim().toUpperCase()}.`);
      setEditingTeam(null);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to update team.');
    } finally {
      setSavingTeamEdit(false);
    }
  };

  const handleConfirmDeleteTeam = async () => {
    if (!deletingTeam) return;
    setDeletingTeamInProgress(true);
    setDashboardError(null);
    try {
      await deleteTeamByCeo(deletingTeam.id, registrations);
      setActionNotice(`Deleted team ${deletingTeam.name}.`);
      if (teamFilter === deletingTeam.id) {
        setTeamFilter('all');
      }
      setDeletingTeam(null);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to delete team.');
    } finally {
      setDeletingTeamInProgress(false);
    }
  };

  const handleToggleTeamOpen = async (team: TeamRecord) => {
    if (!team.registrationOpen && team.playerCount >= team.maxPlayers) {
      setDashboardError(
        `${team.name} already has ${team.playerCount}/${team.maxPlayers} players. Increase squad cap or remove a player first.`
      );
      return;
    }

    setBusyTeamId(team.id);
    setDashboardError(null);
    try {
      await updateTeamByCeo(team.id, { registrationOpen: !team.registrationOpen });
      setActionNotice(
        `${team.name} registration is now ${!team.registrationOpen ? 'Open' : 'Closed'}.`
      );
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to update team status.');
    } finally {
      setBusyTeamId(null);
    }
  };

  const handleSyncCounts = async () => {
    setSyncingCounts(true);
    setDashboardError(null);
    try {
      await syncTeamCountsByCeo(teams, registrations);
      setActionNotice('Team player counts synchronized with live registrations.');
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to synchronize team counts.');
    } finally {
      setSyncingCounts(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setDashboardError(null);
    try {
      await updateTournamentSettingsByCeo(settingsForm);
      setActionNotice('Tournament settings saved and published live.');
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to save tournament settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportCsv = () => {
    const header = 'No,Player Name,Team Name,Registered At\n';
    const rows = registrations
      .map((reg, index) => {
        const safeName = `"${reg.playerName.replace(/"/g, '""')}"`;
        const safeTeam = `"${reg.teamName.replace(/"/g, '""')}"`;
        const safeDate = `"${formatTimestamp(reg.createdAt)}"`;
        return `${index + 1},${safeName},${safeTeam},${safeDate}`;
      })
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${settings.tournamentName.toLowerCase()}-registered-players.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <section className="min-h-[calc(100vh-4rem)] bg-[#070709] flex items-center justify-center px-4 py-16">
        <div className="flex items-center gap-3 text-stone-300 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
          <span>Verifying CEO session...</span>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="min-h-[calc(100vh-4rem)] bg-[#070709] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-[#121218] border border-amber-500/25 rounded-2xl p-8 text-center">
          <div className="w-14 h-14 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto mb-5">
            <Crown className="w-7 h-7 text-amber-400" />
          </div>
          <div className="text-xs font-medium tracking-wider text-amber-400 uppercase mb-2">
            Private Executive Access
          </div>
          <h1 className="font-display text-3xl font-bold text-white mb-2">
            {settings.tournamentName} CEO Admin Portal
          </h1>
          <p className="text-sm text-stone-400 leading-relaxed mb-6">
            Restricted to Founder &amp; CEO{' '}
            <span className="text-stone-200 font-semibold">{settings.founderName}</span>. Sign in
            with your verified Google account to add teams, edit tournament settings, and manage
            all registrations from any device.
          </p>

          {dashboardError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-left text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{dashboardError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={handleCeoLogin}
            className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-5 rounded-lg bg-amber-500 text-stone-950 font-bold text-sm hover:bg-amber-400 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            {authLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            <span>Sign in with CEO Google Account</span>
          </button>

          <button
            type="button"
            onClick={onBackToPublic}
            className="mt-4 text-xs text-stone-400 hover:text-amber-300 transition-colors"
          >
            Return to Public Registration Page
          </button>
        </div>
      </section>
    );
  }

  if (!isCeoVerified) {
    return (
      <section className="min-h-[calc(100vh-4rem)] bg-[#070709] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-[#121218] border border-rose-500/30 rounded-2xl p-8 text-center">
          <div className="w-14 h-14 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-7 h-7 text-rose-400" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white mb-2">
            CEO Access Restricted
          </h1>
          <p className="text-sm text-stone-300 leading-relaxed mb-2">
            Signed in as <span className="font-medium text-white">{user.email}</span>.
          </p>
          <p className="text-sm text-stone-400 leading-relaxed mb-6">
            Only Founder &amp; CEO{' '}
            <span className="text-amber-400 font-semibold">
              {settings.founderName || FOUNDER_CEO_NAME}
            </span>{' '}
            is authorized to manage {settings.tournamentName}.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={authLoading}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-white/10 text-white text-sm font-medium hover:bg-white/15 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={onBackToPublic}
              className="flex-1 inline-flex items-center justify-center py-2.5 px-4 rounded-lg bg-amber-500 text-stone-950 text-sm font-semibold hover:bg-amber-400 transition-colors"
            >
              Public Site
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[calc(100vh-4rem)] bg-[#070709] py-8 lg:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Top Executive Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium mb-1">
              <Crown className="w-4 h-4" />
              <span>Founder &amp; CEO: {settings.founderName}</span>
              <span aria-hidden="true" className="text-stone-600">
                ·
              </span>
              <span className="text-stone-400">{user.email}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {settings.tournamentName} CEO Command Center
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openAddTeamModal}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Team</span>
            </button>

            <button
              type="button"
              onClick={openAddPlayerModal}
              disabled={teams.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-amber-500/35 bg-[#121218] text-xs font-semibold text-amber-300 hover:bg-amber-500/10 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Player</span>
            </button>

            <button
              type="button"
              onClick={handleSyncCounts}
              disabled={syncingCounts}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/15 bg-[#121218] text-xs font-medium text-stone-200 hover:border-amber-500/40 hover:text-amber-300 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingCounts ? 'animate-spin' : ''}`} />
              <span>Sync Counts</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={registrations.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/15 bg-[#121218] text-xs font-medium text-stone-200 hover:border-amber-500/40 hover:text-amber-300 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {dashboardError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{dashboardError}</span>
            </div>
            <button
              type="button"
              onClick={() => setDashboardError(null)}
              aria-label="Dismiss error"
              className="text-rose-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {actionNotice && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{actionNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              aria-label="Dismiss notice"
              className="text-emerald-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Overview KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#121218] border border-white/10 rounded-xl p-5">
            <div className="text-xs text-stone-400">Total Registered Players</div>
            <div className="font-mono-tabular text-3xl font-semibold text-white mt-2">
              {totalRegistered}
              <span className="text-base text-stone-500 font-normal">/{totalCapacity}</span>
            </div>
          </div>

          <div className="bg-[#121218] border border-white/10 rounded-xl p-5">
            <div className="text-xs text-stone-400">Remaining Slots</div>
            <div className="font-mono-tabular text-3xl font-semibold text-amber-400 mt-2">
              {remainingSlots}
            </div>
          </div>

          <div className="bg-[#121218] border border-white/10 rounded-xl p-5">
            <div className="text-xs text-stone-400">Open Teams</div>
            <div className="font-mono-tabular text-3xl font-semibold text-emerald-400 mt-2">
              {openTeamsCount}
              <span className="text-base text-stone-500 font-normal">/{teams.length}</span>
            </div>
          </div>

          <div className="bg-[#121218] border border-white/10 rounded-xl p-5">
            <div className="text-xs text-stone-400">Full Teams</div>
            <div className="font-mono-tabular text-3xl font-semibold text-white mt-2">
              {fullTeamsCount}
              <span className="text-base text-stone-500 font-normal">/{teams.length}</span>
            </div>
          </div>
        </div>

        {/* Team-Wise Player Counts */}
        {teams.length > 0 && (
          <div>
            <div className="text-xs font-medium tracking-wider text-stone-400 uppercase mb-3">
              Team-Wise Player Counts
            </div>
            <div
              className={`grid gap-4 ${
                teams.length <= 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {teams.map((team) => {
                const liveCount = teamWiseLiveCounts.get(team.id) ?? team.playerCount;
                const isFull = liveCount >= team.maxPlayers;
                const isClosed = !team.registrationOpen || isFull;
                const activeSelected = activeTab === 'players' && teamFilter === team.id;

                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => {
                      setActiveTab('players');
                      setTeamFilter((prev) => (prev === team.id ? 'all' : team.id));
                    }}
                    className={`text-left bg-[#121218] border rounded-xl p-4 transition-colors ${
                      activeSelected
                        ? 'border-amber-400'
                        : 'border-white/10 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                      <span className="font-mono-tabular text-amber-400">{team.shortCode}</span>
                      <span>{isClosed ? 'Closed' : 'Open'}</span>
                    </div>
                    <div className="font-display text-lg font-bold text-white mt-1 truncate">
                      {team.name}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-mono-tabular text-stone-200 font-semibold">
                        {liveCount} / {team.maxPlayers} Players
                      </span>
                      <span className="text-stone-400">
                        {Math.max(0, team.maxPlayers - liveCount)} left
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Workspace Section Switcher */}
        <div className="flex items-center justify-between gap-4 flex-wrap border-b border-white/10 pb-4">
          <div className="inline-flex items-center gap-1 p-1 bg-[#121218] border border-white/10 rounded-lg overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setActiveTab('players')}
              className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'players'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Players ({registrations.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('teams')}
              className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'teams'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Manage Teams ({teams.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Tournament Settings</span>
            </button>
          </div>

          {activeTab === 'players' && (
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search player name..."
                  aria-label="Search registered players"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#121218] border border-white/15 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <select
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                aria-label="Filter by team"
                className="px-3 py-2 rounded-lg bg-[#121218] border border-white/15 text-sm text-stone-200 focus:outline-none focus:border-amber-400"
              >
                <option value="all" className="bg-[#121218]">
                  All Confirmed Teams
                </option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id} className="bg-[#121218]">
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Tab 1: Registered Players */}
        {activeTab === 'players' && (
          <div className="bg-[#121218] border border-white/10 rounded-xl overflow-hidden">
            {loadingRegistrations ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="h-11 rounded-lg bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-3">
                <Users className="w-10 h-10 text-stone-500 mx-auto" />
                <h2 className="font-display text-2xl font-bold text-white">
                  {registrations.length === 0
                    ? 'No Players Registered Yet'
                    : 'No Matching Players Found'}
                </h2>
                <p className="text-sm text-stone-400 max-w-md mx-auto">
                  {registrations.length === 0
                    ? 'Player registrations submitted publicly or added by you will appear here in real time.'
                    : 'Try clearing the search query or selecting All Confirmed Teams.'}
                </p>
                <div className="flex justify-center gap-3 pt-1">
                  {(searchQuery || teamFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setTeamFilter('all');
                      }}
                      className="px-4 py-2 rounded-lg border border-white/15 text-xs font-semibold text-stone-200 hover:text-white transition-colors"
                    >
                      Clear Filters
                    </button>
                  )}
                  {teams.length > 0 && (
                    <button
                      type="button"
                      onClick={openAddPlayerModal}
                      className="px-4 py-2 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400 transition-colors"
                    >
                      Add First Player
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#0B0B0F] text-xs font-medium text-stone-400">
                      <th className="py-3 px-4 w-14">#</th>
                      <th className="py-3 px-4">Player Name</th>
                      <th className="py-3 px-4">Team</th>
                      <th className="py-3 px-4 hidden sm:table-cell">Registered</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {filteredRegistrations.map((player, index) => (
                      <tr key={player.id} className="hover:bg-white/[0.03] transition-colors h-12">
                        <td className="py-2.5 px-4 font-mono-tabular text-xs text-stone-500">
                          {String(index + 1).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-white">{player.playerName}</td>
                        <td className="py-2.5 px-4 text-amber-300 font-medium">
                          {player.teamName}
                        </td>
                        <td className="py-2.5 px-4 hidden sm:table-cell font-mono-tabular text-xs text-stone-400">
                          {formatTimestamp(player.createdAt)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(player)}
                              aria-label={`Edit ${player.playerName}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/15 text-xs font-medium text-stone-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingPlayer(player)}
                              aria-label={`Delete ${player.playerName}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Manage Teams (Add, Edit, Open/Close, Delete) */}
        {activeTab === 'teams' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#121218] border border-amber-500/20 rounded-xl p-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Teams &amp; Franchise Control
                </h2>
                <p className="text-xs sm:text-sm text-stone-400 mt-1">
                  Add new teams anytime, rename existing teams, adjust player limits, or toggle
                  registrations.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddTeamModal}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-stone-950 text-xs sm:text-sm font-bold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Team</span>
              </button>
            </div>

            {teams.length === 0 ? (
              <div className="bg-[#121218] border border-white/10 rounded-xl p-10 text-center space-y-3">
                <h3 className="font-display text-2xl font-bold text-white">No Teams Configured</h3>
                <p className="text-sm text-stone-400">Add your first tournament team to begin.</p>
                <button
                  type="button"
                  onClick={openAddTeamModal}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400"
                >
                  Add First Team
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {teams.map((team) => {
                  const liveCount = teamWiseLiveCounts.get(team.id) ?? team.playerCount;
                  const isFull = liveCount >= team.maxPlayers;
                  const isBusy = busyTeamId === team.id;

                  return (
                    <div
                      key={team.id}
                      className="bg-[#121218] border border-white/10 rounded-xl p-5 space-y-4"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-lg overflow-hidden border border-amber-500/30 bg-black shrink-0 flex items-center justify-center">
                          <img
                            src={team.imageUrl}
                            alt={`${team.name} logo`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 text-xs text-stone-400">
                            <span className="font-mono-tabular text-amber-400 font-semibold">
                              {team.shortCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">
                              {liveCount} / {team.maxPlayers} Players
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{team.registrationOpen && !isFull ? 'Open' : 'Closed'}</span>
                          </div>
                          <h3 className="font-display text-2xl font-bold text-white mt-0.5 truncate">
                            {team.name}
                          </h3>
                          <p className="text-xs text-stone-400 mt-1 line-clamp-2">{team.tagline}</p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleTeamOpen(team)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            team.registrationOpen && !isFull
                              ? 'bg-rose-500/15 text-rose-200 border border-rose-500/30 hover:bg-rose-500/25'
                              : 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 hover:bg-emerald-500/25'
                          }`}
                        >
                          {team.registrationOpen && !isFull ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Close Reg</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Open Reg</span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditTeamModal(team)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-stone-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Team</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTeam(team)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Tournament Settings (Edit Anything) */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-[#121218] border border-white/10 rounded-xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Tournament-Wide Control
                </h2>
                <p className="text-xs sm:text-sm text-stone-400 mt-1">
                  Customize tournament identity, hero text, announcements, and global registration
                  status.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSettingsForm((prev) => ({
                    ...prev,
                    registrationGlobalOpen: !prev.registrationGlobalOpen
                  }))
                }
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  settingsForm.registrationGlobalOpen
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                }`}
              >
                {settingsForm.registrationGlobalOpen ? (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>Global Registration: OPEN</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Global Registration: PAUSED</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">
                  Tournament Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  value={settingsForm.tournamentName}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, tournamentName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">
                  Founder &amp; CEO Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={settingsForm.founderName}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, founderName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">
                  Default Max Players / New Team
                </label>
                <input
                  type="number"
                  required
                  min={MIN_TEAM_CAPACITY}
                  max={MAX_TEAM_CAPACITY}
                  value={settingsForm.defaultMaxPlayers}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      defaultMaxPlayers: Number(e.target.value) || 13
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Hero Main Headline
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={100}
                value={settingsForm.heroHeadline}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, heroHeadline: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Hero Description
              </label>
              <textarea
                rows={3}
                required
                minLength={4}
                maxLength={240}
                value={settingsForm.heroSubtitle}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, heroSubtitle: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1.5">
                Live Announcement Banner (Optional — leave empty to hide)
              </label>
              <input
                type="text"
                maxLength={160}
                value={settingsForm.announcementBanner}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, announcementBanner: e.target.value }))
                }
                placeholder="e.g., Matches start 28 Nov at Stadium Ground — Register before squads fill!"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-amber-500 text-stone-950 text-sm font-bold hover:bg-amber-400 disabled:opacity-50 transition-colors"
              >
                {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save All Tournament Changes</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Modal: Add Player Manually (CEO) */}
      {showAddPlayerModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-player-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#121218] border border-amber-500/30 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 id="add-player-title" className="font-display text-2xl font-bold text-white">
                Add Player to Squad
              </h2>
              <button
                type="button"
                onClick={() => setShowAddPlayerModal(false)}
                aria-label="Close modal"
                className="text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPlayerSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="ceo-add-player-name"
                  className="block text-xs font-medium text-stone-300 mb-1.5"
                >
                  Player Name
                </label>
                <input
                  id="ceo-add-player-name"
                  type="text"
                  required
                  minLength={PLAYER_NAME_MIN_LENGTH}
                  maxLength={PLAYER_NAME_MAX_LENGTH}
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Enter player full name"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  htmlFor="ceo-add-player-team"
                  className="block text-xs font-medium text-stone-300 mb-1.5"
                >
                  Select Team
                </label>
                <select
                  id="ceo-add-player-team"
                  value={newPlayerTeamId}
                  onChange={(e) => setNewPlayerTeamId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  {teams.map((team) => {
                    const liveCount = teamWiseLiveCounts.get(team.id) ?? team.playerCount;
                    const isFull = liveCount >= team.maxPlayers;
                    return (
                      <option
                        key={team.id}
                        value={team.id}
                        disabled={isFull}
                        className="bg-[#121218]"
                      >
                        {team.name} ({liveCount}/{team.maxPlayers})
                        {isFull ? ' — Full' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPlayerModal(false)}
                  className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-stone-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingPlayer}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50"
                >
                  {addingPlayer && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Add Player</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Player */}
      {editingPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-player-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#121218] border border-amber-500/30 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 id="edit-player-title" className="font-display text-2xl font-bold text-white">
                Edit Player Details
              </h2>
              <button
                type="button"
                onClick={() => setEditingPlayer(null)}
                aria-label="Close modal"
                className="text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label
                  htmlFor="edit-player-name"
                  className="block text-xs font-medium text-stone-300 mb-1.5"
                >
                  Player Name
                </label>
                <input
                  id="edit-player-name"
                  type="text"
                  required
                  minLength={PLAYER_NAME_MIN_LENGTH}
                  maxLength={PLAYER_NAME_MAX_LENGTH}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-player-team"
                  className="block text-xs font-medium text-stone-300 mb-1.5"
                >
                  Assigned Team
                </label>
                <select
                  id="edit-player-team"
                  value={editTeamId}
                  onChange={(e) => setEditTeamId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  {teams.map((team) => {
                    const liveCount = teamWiseLiveCounts.get(team.id) ?? team.playerCount;
                    const isSameTeam = team.id === editingPlayer.teamId;
                    const isFull = !isSameTeam && liveCount >= team.maxPlayers;
                    return (
                      <option
                        key={team.id}
                        value={team.id}
                        disabled={isFull}
                        className="bg-[#121218]"
                      >
                        {team.name} ({liveCount}/{team.maxPlayers})
                        {isFull ? ' — Full' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlayer(null)}
                  className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-stone-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50"
                >
                  {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Delete Player */}
      {deletingPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-player-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#121218] border border-rose-500/35 rounded-xl p-6 space-y-4">
            <h2 id="delete-player-title" className="font-display text-2xl font-bold text-white">
              Delete Registration
            </h2>
            <p className="text-sm text-stone-300 leading-relaxed">
              Remove <span className="font-semibold text-white">{deletingPlayer.playerName}</span>{' '}
              from <span className="font-semibold text-amber-400">{deletingPlayer.teamName}</span>?
              This frees one squad slot immediately.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingPlayer(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-stone-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingInProgress}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 disabled:opacity-50"
              >
                {deletingInProgress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Player</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add New Team */}
      {showAddTeamModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-team-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="max-w-lg w-full bg-[#121218] border border-amber-500/30 rounded-xl p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h2 id="add-team-title" className="font-display text-2xl font-bold text-white">
                Add New Team
              </h2>
              <button
                type="button"
                onClick={() => setShowAddTeamModal(false)}
                aria-label="Close modal"
                className="text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTeamSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Team Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={TEAM_NAME_MIN_LENGTH}
                    maxLength={TEAM_NAME_MAX_LENGTH}
                    value={newTeamName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewTeamName(val);
                      if (!newTeamShortCode || newTeamShortCode.length <= 3) {
                        const auto = val
                          .trim()
                          .split(/\s+/)
                          .map((w) => w[0] || '')
                          .join('')
                          .toUpperCase()
                          .slice(0, 4);
                        if (auto.length >= 2) {
                          setNewTeamShortCode(auto);
                        }
                      }
                    }}
                    placeholder="e.g., ROYAL STRIKERS"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Short Code
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={SHORT_CODE_MAX_LENGTH}
                    value={newTeamShortCode}
                    onChange={(e) => setNewTeamShortCode(e.target.value.toUpperCase())}
                    placeholder="RST"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Team Tagline
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={TAGLINE_MAX_LENGTH}
                    value={newTeamTagline}
                    onChange={(e) => setNewTeamTagline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Max Players
                  </label>
                  <input
                    type="number"
                    required
                    min={MIN_TEAM_CAPACITY}
                    max={MAX_TEAM_CAPACITY}
                    value={newTeamMaxPlayers}
                    onChange={(e) => setNewTeamMaxPlayers(Number(e.target.value) || 13)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-2">
                  Choose Team Crest / Logo
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mb-3">
                  {PRESET_TEAM_CRESTS.map((crest) => (
                    <button
                      key={crest.url}
                      type="button"
                      onClick={() => setNewTeamImageUrl(crest.url)}
                      title={crest.label}
                      className={`aspect-square rounded-lg overflow-hidden border bg-black p-1 transition-all ${
                        newTeamImageUrl === crest.url
                          ? 'border-amber-400 ring-1 ring-amber-400'
                          : 'border-white/15 hover:border-amber-500/40'
                      }`}
                    >
                      <img
                        src={crest.url}
                        alt={crest.label}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={500}
                  value={newTeamImageUrl}
                  onChange={(e) => setNewTeamImageUrl(e.target.value)}
                  placeholder="Or paste custom logo image URL"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#070709] border border-white/15 text-xs text-stone-300 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTeamModal(false)}
                  className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-stone-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingTeam}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50"
                >
                  {addingTeam && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Create Team</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Team */}
      {editingTeam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-team-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="max-w-lg w-full bg-[#121218] border border-amber-500/30 rounded-xl p-6 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h2 id="edit-team-title" className="font-display text-2xl font-bold text-white">
                Edit Team Details
              </h2>
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                aria-label="Close modal"
                className="text-stone-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeamEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Team Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={TEAM_NAME_MIN_LENGTH}
                    maxLength={TEAM_NAME_MAX_LENGTH}
                    value={editTeamName}
                    onChange={(e) => setEditTeamName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Short Code
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={SHORT_CODE_MAX_LENGTH}
                    value={editTeamShortCode}
                    onChange={(e) => setEditTeamShortCode(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Team Tagline
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={TAGLINE_MAX_LENGTH}
                    value={editTeamTagline}
                    onChange={(e) => setEditTeamTagline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Max Players
                  </label>
                  <input
                    type="number"
                    required
                    min={Math.max(MIN_TEAM_CAPACITY, editingTeam.playerCount)}
                    max={MAX_TEAM_CAPACITY}
                    value={editTeamMaxPlayers}
                    onChange={(e) => setEditTeamMaxPlayers(Number(e.target.value) || 13)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Logo URL or Path
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={500}
                    value={editTeamImageUrl}
                    onChange={(e) => setEditTeamImageUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-xs text-stone-200 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={1000}
                    value={editTeamOrder}
                    onChange={(e) => setEditTeamOrder(Number(e.target.value) || 1)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070709] border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {PRESET_TEAM_CRESTS.map((crest) => (
                  <button
                    key={crest.url}
                    type="button"
                    onClick={() => setEditTeamImageUrl(crest.url)}
                    title={crest.label}
                    className={`aspect-square rounded-lg overflow-hidden border bg-black p-1 transition-all ${
                      editTeamImageUrl === crest.url
                        ? 'border-amber-400 ring-1 ring-amber-400'
                        : 'border-white/15 hover:border-amber-500/40'
                    }`}
                  >
                    <img
                      src={crest.url}
                      alt={crest.label}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTeam(null)}
                  className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-stone-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTeamEdit}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-500 text-stone-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50"
                >
                  {savingTeamEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Team Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Delete Team */}
      {deletingTeam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-team-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-[#121218] border border-rose-500/35 rounded-xl p-6 space-y-4">
            <h2 id="delete-team-title" className="font-display text-2xl font-bold text-white">
              Delete Team
            </h2>
            <p className="text-sm text-stone-300 leading-relaxed">
              Delete <span className="font-semibold text-amber-400">{deletingTeam.name}</span>?{' '}
              {(teamWiseLiveCounts.get(deletingTeam.id) ?? deletingTeam.playerCount) > 0
                ? `This will also remove its ${
                    teamWiseLiveCounts.get(deletingTeam.id) ?? deletingTeam.playerCount
                  } registered player(s).`
                : 'This team currently has 0 registered players.'}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTeam(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-stone-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingTeamInProgress}
                onClick={handleConfirmDeleteTeam}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 disabled:opacity-50"
              >
                {deletingTeamInProgress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Team</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
