import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { registerPlayer } from '../lib/firebase';
import {
  PLAYER_NAME_MAX_LENGTH,
  PLAYER_NAME_MIN_LENGTH,
  type TeamRecord
} from '../types/tournament';

interface RegistrationSectionProps {
  teams: TeamRecord[];
  tournamentName: string;
  registrationGlobalOpen: boolean;
  selectedTeamId: string;
  onSelectedTeamChange: (teamId: string) => void;
}

interface ConfirmationReceipt {
  registrationId: string;
  playerName: string;
  teamName: string;
  newCount: number;
  maxPlayers: number;
}

export function RegistrationSection({
  teams,
  tournamentName,
  registrationGlobalOpen,
  selectedTeamId,
  onSelectedTeamChange
}: RegistrationSectionProps) {
  const [playerName, setPlayerName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ConfirmationReceipt | null>(null);

  const openTeams = teams.filter(
    (team) => team.registrationOpen && team.playerCount < team.maxPlayers
  );
  const totalRegistered = teams.reduce((sum, team) => sum + team.playerCount, 0);
  const totalCapacity = teams.reduce((sum, team) => sum + team.maxPlayers, 0);
  const allTeamsClosed =
    !registrationGlobalOpen ||
    openTeams.length === 0 ||
    (totalCapacity > 0 && totalRegistered >= totalCapacity);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!registrationGlobalOpen) {
      setErrorMessage('Registration is currently paused by the tournament CEO.');
      return;
    }

    const trimmedName = playerName.trim().replace(/\s+/g, ' ');
    if (trimmedName.length < PLAYER_NAME_MIN_LENGTH || trimmedName.length > PLAYER_NAME_MAX_LENGTH) {
      setErrorMessage(
        `Please enter a player name between ${PLAYER_NAME_MIN_LENGTH} and ${PLAYER_NAME_MAX_LENGTH} characters.`
      );
      return;
    }

    if (!selectedTeamId) {
      setErrorMessage('Please select one of the open teams.');
      return;
    }

    const chosenTeam = teams.find((t) => t.id === selectedTeamId);
    if (!chosenTeam || !chosenTeam.registrationOpen || chosenTeam.playerCount >= chosenTeam.maxPlayers) {
      setErrorMessage(
        'This team has reached its player limit or is closed. Please choose another open team.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerPlayer(trimmedName, selectedTeamId);
      setReceipt(result);
      setPlayerName('');
      onSelectedTeamChange('');
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Unable to complete registration.';
      try {
        const parsed = JSON.parse(msg);
        if (parsed && typeof parsed.error === 'string') {
          msg = 'Registration could not be completed. The selected team may have just filled.';
        }
      } catch {
        // Keep friendly string
      }
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="register" className="py-16 lg:py-24 bg-[#0B0B0F] border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Context Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="text-xs font-medium tracking-wider text-amber-400 uppercase">
              Player Entry
            </div>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Register for {tournamentName}
            </h2>
            <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
              Entry takes seconds. Provide only your Player Name and choose your team—no mobile
              number, village name, or address is required.
            </p>

            <div className="pt-4 border-t border-white/10 space-y-3 text-sm text-stone-300">
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Total Tournament Slots</span>
                <span className="font-mono-tabular font-semibold text-white">
                  {totalRegistered} / {totalCapacity}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Confirmed Teams</span>
                <span className="font-mono-tabular font-semibold text-white">{teams.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Teams Currently Open</span>
                <span className="font-mono-tabular font-semibold text-amber-400">
                  {registrationGlobalOpen ? `${openTeams.length} of ${teams.length}` : 'Paused'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Form Column (Strictly 2 Fields Only) */}
          <div className="lg:col-span-7">
            <div className="bg-[#121218] border border-amber-500/20 rounded-xl p-6 sm:p-8">
              {allTeamsClosed ? (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto">
                    <Lock className="w-6 h-6 text-rose-400" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Tournament Registration Closed
                  </h3>
                  <p className="text-sm text-stone-400 max-w-md mx-auto leading-relaxed">
                    {!registrationGlobalOpen
                      ? `${tournamentName} registration is currently paused by the Founder & CEO.`
                      : `All ${tournamentName} teams have reached their maximum capacity or have been closed by management.`}
                  </p>
                </div>
              ) : receipt ? (
                <div className="py-4 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-display text-2xl font-bold text-white">
                        Registration Confirmed
                      </h3>
                      <p className="text-sm text-stone-300 mt-1">
                        Your player entry has been saved to the official {tournamentName} database.
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#0B0B0F] border border-white/10 rounded-lg p-4 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">Player Name</span>
                      <span className="font-semibold text-white">{receipt.playerName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">Selected Team</span>
                      <span className="font-semibold text-amber-400">{receipt.teamName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-400">Updated Squad Count</span>
                      <span className="font-mono-tabular font-semibold text-white">
                        {receipt.newCount} / {receipt.maxPlayers}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReceipt(null)}
                    className="w-full py-3 px-5 rounded-lg bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    Register Another Player
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  {errorMessage && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {/* Field 1: Player Name */}
                  <div>
                    <label
                      htmlFor="jpl-player-name"
                      className="block text-sm font-medium text-stone-200 mb-2"
                    >
                      Player Name
                    </label>
                    <input
                      id="jpl-player-name"
                      name="playerName"
                      type="text"
                      required
                      minLength={PLAYER_NAME_MIN_LENGTH}
                      maxLength={PLAYER_NAME_MAX_LENGTH}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Enter player full name"
                      autoComplete="name"
                      className="w-full px-4 py-3 rounded-lg bg-[#070709] border border-white/15 text-white placeholder:text-stone-500 text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors"
                    />
                  </div>

                  {/* Field 2: Select Team Name */}
                  <div>
                    <label
                      htmlFor="jpl-team-select"
                      className="block text-sm font-medium text-stone-200 mb-2"
                    >
                      Select Team Name
                    </label>
                    <select
                      id="jpl-team-select"
                      name="teamId"
                      required
                      value={selectedTeamId}
                      onChange={(e) => onSelectedTeamChange(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg bg-[#070709] border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-colors"
                    >
                      <option value="" disabled className="bg-[#121218] text-stone-400">
                        Choose a confirmed team
                      </option>
                      {teams.map((team) => {
                        const isFull = team.playerCount >= team.maxPlayers;
                        const isClosed = !team.registrationOpen || isFull;
                        const slotsLeft = Math.max(0, team.maxPlayers - team.playerCount);

                        return (
                          <option
                            key={team.id}
                            value={team.id}
                            disabled={isClosed}
                            className="bg-[#121218] text-white"
                          >
                            {team.name} —{' '}
                            {isClosed
                              ? `Closed (${team.playerCount}/${team.maxPlayers})`
                              : `${slotsLeft} slots left (${team.playerCount}/${team.maxPlayers})`}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg bg-amber-500 text-stone-950 font-bold text-sm sm:text-base hover:bg-amber-400 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting Registration...</span>
                      </>
                    ) : (
                      <span>Submit Player Registration</span>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
