export interface TeamRecord {
  id: string;
  name: string;
  shortCode: string;
  tagline: string;
  imageUrl: string;
  maxPlayers: number;
  playerCount: number;
  registrationOpen: boolean;
  order: number;
  createdByCeo: boolean;
  lastRegistrationId?: string;
  updatedAt?: Date | null;
}

export interface TournamentSettings {
  id: 'tournament';
  tournamentName: string;
  founderName: string;
  heroHeadline: string;
  heroSubtitle: string;
  announcementBanner: string;
  defaultMaxPlayers: number;
  registrationGlobalOpen: boolean;
  initialized: boolean;
  updatedAt?: Date | null;
}

export interface RegistrationRecord {
  id: string;
  playerName: string;
  teamId: string;
  teamName: string;
  createdAt: Date | null;
  updatedAt?: Date | null;
}

export interface CrestOption {
  label: string;
  url: string;
}

export const TOURNAMENT_NAME = 'JPL';
export const FOUNDER_CEO_NAME = 'ANIRUDH';
export const DEFAULT_MAX_PLAYERS_PER_TEAM = 13;
export const MIN_TEAM_CAPACITY = 1;
export const MAX_TEAM_CAPACITY = 50;
export const PLAYER_NAME_MIN_LENGTH = 2;
export const PLAYER_NAME_MAX_LENGTH = 60;
export const TEAM_NAME_MIN_LENGTH = 2;
export const TEAM_NAME_MAX_LENGTH = 50;
export const TAGLINE_MIN_LENGTH = 2;
export const TAGLINE_MAX_LENGTH = 120;
export const SHORT_CODE_MIN_LENGTH = 2;
export const SHORT_CODE_MAX_LENGTH = 6;
export const IMAGE_URL_MAX_LENGTH = 500;
export const CEO_PRIMARY_EMAIL = 'swamikrishna164@gmail.com';

export const JPL_HERO_IMAGE = '/src/assets/images/jpl_stadium_hero_1795604331204.jpg';
export const JPL_CREST_IMAGE = '/src/assets/images/jpl_logo_crest_1795604330710.jpg';

export const LEGACY_REMOVED_TEAM_IDS = ['gusainsar-worriers', 'veer-tejaji-challengers'];

export const PRESET_TEAM_CRESTS: CrestOption[] = [
  {
    label: 'Swami Kings XI',
    url: '/assets/aistudio/file_00000000016481faaef50b3e4737180d_2b7471a4.png'
  },
  {
    label: 'Choudhary Club',
    url: '/assets/aistudio/IMG_20261125_143641_69329c85.jpg'
  },
  {
    label: 'JPL Crown Shield',
    url: '/src/assets/images/jpl_logo_crest_1795604330710.jpg'
  },
  {
    label: 'Royal Crown & Bats',
    url: '/src/assets/images/team_swami_kings_1795604330725.jpg'
  },
  {
    label: 'Golden Lion Crest',
    url: '/src/assets/images/team_choudhary_club_1795604330678.jpg'
  },
  {
    label: 'Warrior Shield',
    url: '/src/assets/images/team_gusainsar_worriers_1795604330959.jpg'
  },
  {
    label: 'Golden Stallion',
    url: '/src/assets/images/team_veer_tejaji_1795604330605.jpg'
  }
];

export const DEFAULT_TOURNAMENT_SETTINGS: TournamentSettings = {
  id: 'tournament',
  tournamentName: TOURNAMENT_NAME,
  founderName: FOUNDER_CEO_NAME,
  heroHeadline: 'JPL Official Cricket Championship',
  heroSubtitle:
    'Confirmed squads competing for the JPL title under lights. Submit your official player entry with just your name and team selection.',
  announcementBanner: '',
  defaultMaxPlayers: DEFAULT_MAX_PLAYERS_PER_TEAM,
  registrationGlobalOpen: true,
  initialized: true,
  updatedAt: null
};

export const INITIAL_CONFIRMED_TEAMS: TeamRecord[] = [
  {
    id: 'swami-kings-xi',
    name: 'SWAMI KINGS XI',
    shortCode: 'SKX',
    tagline: 'Royal Discipline. Relentless Batting.',
    imageUrl: '/assets/aistudio/file_00000000016481faaef50b3e4737180d_2b7471a4.png',
    maxPlayers: DEFAULT_MAX_PLAYERS_PER_TEAM,
    playerCount: 0,
    registrationOpen: true,
    order: 1,
    createdByCeo: true,
    updatedAt: null
  },
  {
    id: 'choudhary-club',
    name: 'CHOUDHARY CLUB',
    shortCode: 'CHC',
    tagline: 'Friendship · Unity · Brotherhood.',
    imageUrl: '/assets/aistudio/IMG_20261125_143641_69329c85.jpg',
    maxPlayers: DEFAULT_MAX_PLAYERS_PER_TEAM,
    playerCount: 0,
    registrationOpen: true,
    order: 2,
    createdByCeo: true,
    updatedAt: null
  }
];
