// JPL Firestore Security Rules Verification Matrix
// Validates all 12 adversarial payloads from security_spec.md against firestore.rules invariants.

export interface DirtyDozenCheck {
  id: number;
  name: string;
  targetCollection: 'registrations' | 'teams' | 'admins';
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CHECKS: DirtyDozenCheck[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Registration',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "data.keys().hasOnly(['playerName', 'teamId', 'teamName', 'createdAt'])"
  },
  {
    id: 2,
    name: 'Forbidden Personal Info Field Injection (mobile/village/address)',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "data.keys().hasOnly(['playerName', 'teamId', 'teamName', 'createdAt'])"
  },
  {
    id: 3,
    name: 'Team Roster Overflow (>13 Players)',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'teamBefore.playerCount < 13 && data.playerCount <= 13'
  },
  {
    id: 4,
    name: 'Closed Team Registration Bypass',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'teamBefore.registrationOpen == true'
  },
  {
    id: 5,
    name: 'Non-Atomic Registration Without Team Increment',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'teamAfter.playerCount == teamBefore.playerCount + 1 && teamAfter.lastRegistrationId == regId'
  },
  {
    id: 6,
    name: 'Fake Team Counter Increment Without Registration',
    targetCollection: 'teams',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: '!exists(reg) && getAfter(reg).data.teamId == teamId'
  },
  {
    id: 7,
    name: 'Mismatched Team ID and Team Name',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'teamBefore.name == incoming().teamName'
  },
  {
    id: 8,
    name: 'Unauthorized Non-CEO Team Creation',
    targetCollection: 'teams',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() || isInitialSeedTeam(teamId)'
  },
  {
    id: 9,
    name: 'Document ID Poisoning',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(registrationId) -> id.matches('^[a-zA-Z0-9_\\\\-]+$')"
  },
  {
    id: 10,
    name: 'Non-CEO Listing Registrations',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if isAdmin()'
  },
  {
    id: 11,
    name: 'Non-CEO Deleting or Editing Registrations',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update, delete: if isAdmin()'
  },
  {
    id: 12,
    name: 'Unverified Email Spoofing CEO Identity',
    targetCollection: 'registrations',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'request.auth.token.email_verified == true'
  }
];
