import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Lock, Shield, Users } from 'lucide-react';
import { type TeamRecord } from '../types/tournament';

interface TeamCardsSectionProps {
  teams: TeamRecord[];
  tournamentName: string;
  registrationGlobalOpen: boolean;
  selectedTeamId: string;
  onSelectTeam: (teamId: string) => void;
}

export function TeamCardsSection({
  teams,
  tournamentName,
  registrationGlobalOpen,
  selectedTeamId,
  onSelectTeam
}: TeamCardsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const gridClass =
    teams.length <= 2
      ? 'grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-8'
      : teams.length === 3
      ? 'grid grid-cols-1 md:grid-cols-3 gap-6'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6';

  return (
    <section id="teams" className="py-16 lg:py-24 bg-[#070709] border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs font-medium tracking-wider text-amber-400 uppercase mb-2">
              Confirmed Franchises
            </div>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Confirmed Teams of {tournamentName}
            </h2>
          </div>
          <p className="text-sm text-stone-400 max-w-md leading-relaxed">
            Live team rosters managed by the CEO. Each team closes automatically once its
            squad cap is reached.
          </p>
        </div>

        {teams.length === 0 ? (
          <div className="bg-[#101016] border border-white/10 rounded-xl p-10 text-center space-y-2">
            <Shield className="w-10 h-10 text-amber-400 mx-auto" />
            <h3 className="font-display text-2xl font-bold text-white">No Teams Added Yet</h3>
            <p className="text-sm text-stone-400">
              The CEO can add teams anytime from the CEO Portal.
            </p>
          </div>
        ) : (
          <div className={gridClass}>
            {teams.map((team, index) => {
              const isFull = team.playerCount >= team.maxPlayers;
              const isClosed = !registrationGlobalOpen || !team.registrationOpen || isFull;
              const remaining = Math.max(0, team.maxPlayers - team.playerCount);
              const fillPercent = Math.min(
                100,
                Math.round((team.playerCount / Math.max(1, team.maxPlayers)) * 100)
              );
              const isSelected = selectedTeamId === team.id;
              const hasImageError = Boolean(imageErrors[team.id]);

              return (
                <motion.article
                  key={team.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.35,
                    delay: index * 0.05,
                    ease: [0.16, 1, 0.3, 1]
                  }}
                  className={`flex flex-col rounded-xl overflow-hidden bg-[#101016] border transition-colors duration-150 ${
                    isSelected
                      ? 'border-amber-400'
                      : 'border-white/10 hover:border-amber-500/40'
                  }`}
                >
                  {/* 1:1 Team Logo Frame */}
                  <div className="relative aspect-square bg-black overflow-hidden border-b border-white/10 p-3 flex items-center justify-center">
                    {team.imageUrl && !hasImageError ? (
                      <img
                        src={team.imageUrl}
                        alt={`${team.name} official logo`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImageErrors((prev) => ({
                            ...prev,
                            [team.id]: true
                          }))
                        }
                        className="w-full h-full object-contain transition-transform duration-300 hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#1b160c] to-[#08080a] flex flex-col items-center justify-center p-4 text-center">
                        <Shield className="w-10 h-10 text-amber-400 mb-2" />
                        <span className="font-display text-lg font-bold text-amber-300">
                          {team.shortCode}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-400 mb-1.5">
                      <span>Confirmed Team {String(index + 1).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-amber-400/90">{team.shortCode}</span>
                    </div>

                    <h3 className="font-display text-2xl font-bold tracking-tight text-white leading-tight">
                      {team.name}
                    </h3>

                    <p className="text-xs text-stone-400 mt-1.5 line-clamp-2">{team.tagline}</p>

                    {/* Roster Capacity Bar */}
                    <div className="mt-5 pt-4 border-t border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-stone-300">
                          <Users className="w-3.5 h-3.5 text-amber-400" />
                          <span className="font-mono-tabular font-medium">
                            {team.playerCount} / {team.maxPlayers} Players
                          </span>
                        </span>
                        <span className="font-mono-tabular text-stone-400">
                          {isClosed ? '0 left' : `${remaining} left`}
                        </span>
                      </div>

                      <div
                        className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden"
                        role="progressbar"
                        aria-valuenow={team.playerCount}
                        aria-valuemin={0}
                        aria-valuemax={team.maxPlayers}
                        aria-label={`${team.name} squad fill`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isFull ? 'bg-stone-500' : 'bg-amber-400'
                          }`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>

                      <div className="flex items-center gap-1.5 text-xs pt-0.5">
                        {isClosed ? (
                          <>
                            <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            <span className="text-rose-300 font-medium">
                              {isFull
                                ? `Squad Full (${team.maxPlayers}/${team.maxPlayers}) · Closed`
                                : 'Registration Closed'}
                            </span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="text-emerald-300 font-medium">Registration Open</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-5">
                      <button
                        type="button"
                        disabled={isClosed}
                        onClick={() => onSelectTeam(team.id)}
                        className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          isClosed
                            ? 'bg-white/5 text-stone-500 border border-white/10 cursor-not-allowed'
                            : isSelected
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500 hover:text-stone-950'
                        }`}
                      >
                        {isClosed
                          ? 'Registration Closed'
                          : isSelected
                          ? 'Selected for Registration'
                          : 'Select Team'}
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
