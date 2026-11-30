# JPL Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **CEO-Controlled Teams & Settings**: Only verified CEO Anirudh (`swamikrishna164@gmail.com`, `email_verified == true`) or explicitly listed `/admins/{uid}` documents can create, rename, edit, or delete teams in `/teams/{teamId}` and modify `/settings/tournament`.
2. **Roster Cap & Auto-Close**: No registration may be created for a team once `playerCount >= maxPlayers` or `registrationOpen == false` (or `registrationGlobalOpen == false`). Creating a registration MUST atomically increment the team's `playerCount` by `+1` and set `registrationOpen = false` when `playerCount == maxPlayers`.
3. **Minimal Registration Schema**: Registrations store ONLY `playerName`, `teamId`, `teamName`, `createdAt` (and optional `updatedAt` on CEO edit). No personal info (mobile, village, address) is permitted.
4. **CEO-Only Roster & Mutation Access**: Only verified CEO Anirudh (`swamikrishna164@gmail.com`, `email_verified == true`) or explicitly listed `/admins/{uid}` documents can read `/registrations`, edit registrations, delete registrations, or perform administrative updates on `/teams`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Registration**: `{ playerName: "Ravi", teamId: "swami-kings-xi", teamName: "SWAMI KINGS XI", createdAt: serverTime, role: "ceo" }` -> `PERMISSION_DENIED` (blocked by `keys().hasOnly`).
2. **PII / Forbidden Field Injection**: `{ playerName: "Ravi", mobile: "9999999999", teamId: "swami-kings-xi", teamName: "SWAMI KINGS XI", createdAt: serverTime }` -> `PERMISSION_DENIED`.
3. **Team Roster Overflow (>13)**: Attempt registration create when `teams/swami-kings-xi.playerCount == 13` -> `PERMISSION_DENIED`.
4. **Closed Team Bypass**: Attempt registration create when `teams/choudhary-club.registrationOpen == false` -> `PERMISSION_DENIED`.
5. **Non-Atomic Registration (Free-Ride)**: Create `/registrations/{id}` without atomically updating `/teams/{teamId}` -> `PERMISSION_DENIED` (`getAfter` check fails).
6. **Fake Count Increment Without Registration**: Update `/teams/{teamId}` `playerCount` without atomically creating `/registrations/{lastRegistrationId}` -> `PERMISSION_DENIED` (`existsAfter` check fails).
7. **Mismatched Team ID and Name**: `{ playerName: "Ravi", teamId: "swami-kings-xi", teamName: "CHOUDHARY CLUB", createdAt: serverTime }` -> `PERMISSION_DENIED`.
8. **Rogue Team Creation**: Create `/teams/hacker-fc` -> `PERMISSION_DENIED` (`isCanonicalTeamId` fails).
9. **ID Poisoning**: Create `/registrations/bad$id/with/..` or 500-char ID -> `PERMISSION_DENIED` (`isValidId` fails).
10. **Non-CEO Reading Registrations**: Non-admin user attempts `getDocs(collection(db, 'registrations'))` -> `PERMISSION_DENIED`.
11. **Non-CEO Deleting/Editing Registration**: Non-admin user attempts `deleteDoc` or `updateDoc` on `/registrations/{id}` -> `PERMISSION_DENIED`.
12. **Unverified Admin Email Spoof**: User with matching email but `email_verified: false` attempts admin read/write -> `PERMISSION_DENIED`.
