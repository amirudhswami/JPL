import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Crown, Megaphone, Shield, Trophy } from 'lucide-react';
import {
  JPL_CREST_IMAGE,
  JPL_HERO_IMAGE,
  type TournamentSettings
} from '../types/tournament';
import { PWAInstallButton } from './PWAInstallControls';

interface HeroSectionProps {
  settings: TournamentSettings;
  totalTeams: number;
  totalRegistered: number;
  totalCapacity: number;
  openTeamsCount: number;
  onRegisterClick: () => void;
  onTeamsClick: () => void;
}

export function HeroSection({
  settings,
  totalTeams,
  totalRegistered,
  totalCapacity,
  openTeamsCount,
  onRegisterClick,
  onTeamsClick
}: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [heroImageError, setHeroImageError] = useState(false);
  const [crestImageError, setCrestImageError] = useState(false);

  const remainingSlots = Math.max(0, totalCapacity - totalRegistered);
  const isTournamentFull =
    !settings.registrationGlobalOpen ||
    (totalCapacity > 0 && totalRegistered >= totalCapacity) ||
    openTeamsCount === 0;

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-amber-500/15 bg-[#070709]"
    >
      {/* Stadium Background Layer */}
      <div className="absolute inset-0 pointer-events-none">
        {!heroImageError ? (
          <img
            src={JPL_HERO_IMAGE}
            alt={`${settings.tournamentName} night cricket stadium under golden floodlights`}
            referrerPolicy="no-referrer"
            onError={() => setHeroImageError(true)}
            className="w-full h-full object-cover object-center opacity-55"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#13110b] via-[#09090d] to-[#070709]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/80 to-[#070709]/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070709]/95 via-[#070709]/60 to-transparent" />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-24 lg:pb-24">
        {settings.announcementBanner && (
          <div className="mb-8 inline-flex items-center gap-2.5 rounded-lg bg-[#121218]/90 border border-amber-500/35 px-4 py-2.5 text-xs sm:text-sm text-amber-200 max-w-2xl">
            <Megaphone className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{settings.announcementBanner}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-amber-300/90 tracking-wide">
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <Crown className="w-4 h-4 shrink-0" />
                <span>Founder &amp; CEO: {settings.founderName}</span>
              </span>
              <span aria-hidden="true" className="text-stone-600">
                ·
              </span>
              <span className="text-stone-300">
                {totalTeams} {totalTeams === 1 ? 'Team' : 'Teams'}
              </span>
              <span aria-hidden="true" className="text-stone-600">
                ·
              </span>
              <span className="text-stone-300 font-mono-tabular">
                {totalCapacity} Total Slots
              </span>
            </div>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[0.98]"
              style={{
                fontSize: 'clamp(2.75rem, 5.5vw, 4.75rem)',
                textWrap: 'balance'
              }}
            >
              {settings.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg text-stone-300 max-w-xl leading-relaxed">
              {settings.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onRegisterClick}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-amber-500 text-stone-950 font-bold text-base hover:bg-amber-400 active:scale-[0.98] transition-all duration-150 shadow-lg shadow-amber-500/15 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <span>{isTournamentFull ? 'View Registration Status' : 'Register as Player'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onTeamsClick}
                className="inline-flex items-center justify-center px-5 py-3.5 rounded-lg border border-amber-500/30 bg-[#121218]/80 text-stone-200 font-semibold text-sm hover:border-amber-400/60 hover:text-amber-300 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Explore Teams
              </button>

              <PWAInstallButton />
            </div>
          </motion.div>

          {/* Right Column: Official Emblem Card */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex justify-center lg:justify-end"
          >
            <div className="w-full max-w-sm bg-[#101015]/90 backdrop-blur-md border border-amber-500/25 rounded-2xl p-6 text-center">
              <div className="w-40 h-40 sm:w-44 sm:h-44 mx-auto rounded-xl overflow-hidden border border-amber-500/30 bg-black flex items-center justify-center mb-5">
                {!crestImageError ? (
                  <img
                    src={JPL_CREST_IMAGE}
                    alt={`Official ${settings.tournamentName} Emblem`}
                    referrerPolicy="no-referrer"
                    onError={() => setCrestImageError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-amber-400">
                    <Trophy className="w-12 h-12" />
                    <span className="font-display text-2xl font-bold tracking-widest">
                      {settings.tournamentName}
                    </span>
                  </div>
                )}
              </div>

              <div className="font-display text-3xl font-bold tracking-widest text-amber-400">
                {settings.tournamentName}
              </div>
              <div className="mt-1 flex items-center justify-center gap-2 text-xs text-stone-400">
                <Shield className="w-3.5 h-3.5 text-amber-400/80" />
                <span>Led by Founder &amp; CEO {settings.founderName}</span>
              </div>

              <div className="mt-5 pt-5 border-t border-white/10 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="font-mono-tabular text-xl font-semibold text-white">
                    {totalRegistered}/{totalCapacity}
                  </div>
                  <div className="text-xs text-stone-400 mt-0.5">Registered</div>
                </div>
                <div>
                  <div className="font-mono-tabular text-xl font-semibold text-amber-400">
                    {remainingSlots}
                  </div>
                  <div className="text-xs text-stone-400 mt-0.5">Slots Left</div>
                </div>
                <div>
                  <div className="font-mono-tabular text-xl font-semibold text-white">
                    {openTeamsCount}/{totalTeams}
                  </div>
                  <div className="text-xs text-stone-400 mt-0.5">Open Teams</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Metric Strip */}
        <div className="mt-12 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-stone-400">Tournament Name</div>
            <div className="font-display text-2xl font-bold text-amber-400 mt-1">
              {settings.tournamentName}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-400">Founder &amp; CEO</div>
            <div className="font-display text-2xl font-bold text-white mt-1">
              {settings.founderName}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-400">Default Squad Limit</div>
            <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
              {settings.defaultMaxPlayers} Players / Team
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-400">Active Franchises</div>
            <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
              {totalTeams} Confirmed
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
