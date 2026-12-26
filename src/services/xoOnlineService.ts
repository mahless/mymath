import { signInAnonymously } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../firebase/config';
import type { XOSeriesFormat, XOVariant } from '../engine/types';
import {
  buildNewRoomPayload,
  buildNextRoundPatch,
  buildResetSeriesPatch,
  computeOnlineMovePatch,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
} from '../engine/xoOnline';
import type { XORoomData } from '../engine/xoOnline';

const ROOMS_COLLECTION = 'xo_rooms';

export class OnlineRoomError extends Error {
  readonly code:
    | 'not_found'
    | 'room_full'
    | 'invalid_code'
    | 'not_signed_in'
    | 'already_ended'
    | 'invalid_move';
  readonly messageAr: string;

  constructor(
    code: OnlineRoomError['code'],
    messageAr: string
  ) {
    super(messageAr);
    this.code = code;
    this.messageAr = messageAr;
  }
}

let pendingAnonSignIn: Promise<User> | null = null;

export async function ensureOnlineAuthUser(): Promise<User> {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  if (!pendingAnonSignIn) {
    pendingAnonSignIn = signInAnonymously(auth)
      .then((cred) => cred.user)
      .finally(() => {
        pendingAnonSignIn = null;
      });
  }
  return pendingAnonSignIn;
}

export async function createOnlineXORoom(params: {
  user: User;
  playerName: string;
  variant: XOVariant;
  seriesFormat: XOSeriesFormat;
}): Promise<string> {
  if (!params.user?.uid) {
    throw new OnlineRoomError('not_signed_in', 'يرجى تسجيل الدخول بحساب Google أولاً.');
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateRoomCode();
    const path = `${ROOMS_COLLECTION}/${code}`;
    const ref = doc(db, ROOMS_COLLECTION, code);

    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        continue;
      }
    } catch (error) {
      // If a non-waiting room with this random code exists, getDoc returns permission-denied; retry with a fresh code.
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('permission')) {
        continue;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }

    const payload = buildNewRoomPayload({
      roomCode: code,
      variant: params.variant,
      seriesFormat: params.seriesFormat,
      hostUid: params.user.uid,
      hostName: sanitizeDisplayName(
        params.playerName || params.user.displayName,
        'لاعب 1'
      ),
    });

    try {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return code;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  throw new Error('تعذر إنشاء رمز غرفة فريد، حاول مرة أخرى.');
}

export async function joinOnlineXORoom(params: {
  user: User;
  playerName: string;
  rawCode: string;
}): Promise<XORoomData> {
  if (!params.user?.uid) {
    throw new OnlineRoomError('not_signed_in', 'يرجى تسجيل الدخول بحساب Google أولاً.');
  }

  const code = normalizeRoomCode(params.rawCode);
  if (!isValidRoomCode(code)) {
    throw new OnlineRoomError('invalid_code', 'أدخل رمز غرفة صحيح مكون من 6 أحرف أو أرقام.');
  }

  const path = `${ROOMS_COLLECTION}/${code}`;
  const ref = doc(db, ROOMS_COLLECTION, code);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new OnlineRoomError('not_found', 'لم يتم العثور على غرفة بهذا الرمز.');
      }

      const room = snap.data() as XORoomData;

      // Re-join if user is already host or guest
      if (room.hostUid === params.user.uid || room.guestUid === params.user.uid) {
        if (room.status === 'abandoned') {
          throw new OnlineRoomError('already_ended', 'هذه الغرفة انتهت بالفعل.');
        }
        return room;
      }

      if (room.status !== 'waiting' || room.guestUid !== null) {
        throw new OnlineRoomError('room_full', 'عذراً، هذه الغرفة ممتلئة بالفعل.');
      }

      const guestName = sanitizeDisplayName(
        params.playerName || params.user.displayName,
        'لاعب 2'
      );

      tx.update(ref, {
        guestUid: params.user.uid,
        guestName,
        status: 'playing',
        updatedAt: serverTimestamp(),
      });

      return {
        ...room,
        guestUid: params.user.uid,
        guestName,
        status: 'playing',
      };
    });
  } catch (error) {
    if (error instanceof OnlineRoomError) throw error;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToOnlineXORoom(
  roomCode: string,
  onUpdate: (room: XORoomData | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const code = normalizeRoomCode(roomCode);
  const path = `${ROOMS_COLLECTION}/${code}`;
  const ref = doc(db, ROOMS_COLLECTION, code);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(snapshot.data() as XORoomData);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function submitOnlineXOMove(params: {
  roomCode: string;
  actorUid: string;
  targetIndex: number;
  removeIndex?: number;
}): Promise<void> {
  const code = normalizeRoomCode(params.roomCode);
  const path = `${ROOMS_COLLECTION}/${code}`;
  const ref = doc(db, ROOMS_COLLECTION, code);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new OnlineRoomError('not_found', 'الغرفة غير موجودة.');
      }
      const room = snap.data() as XORoomData;
      const patch = computeOnlineMovePatch(
        room,
        params.actorUid,
        params.targetIndex,
        params.removeIndex
      );
      if (!patch) {
        throw new OnlineRoomError('invalid_move', 'النقلة غير صالحة أو ليس دورك الآن.');
      }
      tx.update(ref, {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof OnlineRoomError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function startNextOnlineRound(roomCode: string): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `${ROOMS_COLLECTION}/${code}`;
  const ref = doc(db, ROOMS_COLLECTION, code);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const room = snap.data() as XORoomData;
      if (room.status !== 'round_over') return;
      tx.update(ref, {
        ...buildNextRoundPatch(room),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetOnlineSeries(roomCode: string): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `${ROOMS_COLLECTION}/${code}`;
  const ref = doc(db, ROOMS_COLLECTION, code);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const room = snap.data() as XORoomData;
      if (room.status !== 'series_over') return;
      tx.update(ref, {
        ...buildResetSeriesPatch(room),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveOnlineXORoom(
  room: XORoomData,
  uid: string
): Promise<void> {
  const code = normalizeRoomCode(room.roomCode);
  const path = `${ROOMS_COLLECTION}/${code}`;
  const ref = doc(db, ROOMS_COLLECTION, code);

  try {
    if (room.status === 'waiting' && room.guestUid === null && room.hostUid === uid) {
      await deleteDoc(ref);
      return;
    }
    if (room.status !== 'abandoned') {
      await updateDoc(ref, {
        status: 'abandoned',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
