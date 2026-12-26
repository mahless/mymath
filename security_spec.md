# X.O Online Multiplayer Security Specification

## 1. Data Invariants
1. **Authenticated Identity (Anonymous or Google)**: Every read, create, update, and delete on `/xo_rooms/{roomId}` requires `request.auth != null` (automatic anonymous guest UID in background, or Google Auth).
2. **Strict Room ID**: `roomId` MUST match `^[A-Z0-9]{6}$` and equal `data.roomCode`.
3. **No PII**: Room documents store only public display names (`hostName`, `guestName` up to 40 chars) and Firebase UIDs — never emails, phone numbers, or addresses.
4. **No Scraping (`list` Disabled)**: `allow list: if false;` prevents enumerating active rooms. Friends access rooms solely via exact 6-character room code lookup (`getDoc`).
5. **Participant Isolation**: Once a room has a guest (`guestUid != null`), only `hostUid` or `guestUid` can `get` or `update` it.
6. **Turn Authority**: Only the active turn's player (`hostUid` when `turn == 'X'`, `guestUid` when `turn == 'O'`) can submit a move while `status == 'playing'`.
7. **Strict State Transitions**:
   - `create`: `status == 'waiting'`, `hostUid == request.auth.uid`, `guestUid == null`, `moveCount == 0`, `roundNumber == 1`, zero scores, `createdAt == request.time`.
   - `join`: `waiting -> playing`, `guestUid == request.auth.uid != hostUid`, only `guestUid`, `guestName`, `status`, `updatedAt` mutated.
   - `move`: `playing -> playing | round_over | series_over`, `moveCount == existing().moveCount + 1`, active player only.
   - `next_round`: `round_over -> playing`, `roundNumber == existing().roundNumber + 1`, `moveCount == 0`.
   - `reset_series`: `series_over -> playing`, scores reset to 0, `roundNumber == 1`, `moveCount == 0`.
   - `leave`: any non-abandoned state -> `abandoned`, only `status` and `updatedAt` mutated.
8. **Terminal State Lock**: Once `status == 'abandoned'`, zero further updates are allowed.
9. **Immutable Fields**: `roomCode`, `hostUid`, `variant`, `seriesFormat`, and `createdAt` never change after creation.
10. **Strict Server Timestamps**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read/create** (`request.auth == null`).
2. **Unverified email write** (`request.auth.token.email_verified == false`).
3. **Room ID poisoning** (`roomId = "a".repeat(200)` or `"abc-123"`).
4. **Shadow/ghost field on create** (extra key `isAdmin: true`).
5. **Host spoofing on create** (`hostUid != request.auth.uid`).
6. **Self-join attack** (`hostUid == guestUid` on join action).
7. **Third-party hijack/read** (non-participant `get` or `update` when `status == 'playing'`).
8. **Out-of-turn move** (`guestUid` moves when `existing().turn == 'X'`).
9. **Client timestamp forgery** (`updatedAt` set to a forged client timestamp instead of `request.time`).
10. **Value poisoning** (`board` of size 50, `hostName` of 500 chars, or `xWins: "hacked"`).
11. **Collection enumeration** (`list` query on `/xo_rooms`).
12. **Mutate abandoned room** (update when `existing().status == 'abandoned'`).
