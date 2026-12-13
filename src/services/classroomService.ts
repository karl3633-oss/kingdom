import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp,
  arrayUnion,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  KingdomInfo,
  Student,
  Job,
  MarketItem,
  Law,
  Petition,
  Quest,
  BadgeItem,
  Chronicle,
  Expedition,
  ClassTemplateBundle,
} from '../types';
import {
  initialKingdomInfo,
  initialJobs,
  initialMarketItems,
  initialQuests,
  initialBadges,
  initialExpeditions,
} from '../data/initialData';

export interface ClassroomSummary {
  id: string;
  name: string;
  slogan: string;
  joinCode: string;
  ownerId: string;
  isOwner: boolean;
}

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  joinedClassroomIds: string[];
  lastClassroomId?: string;
}

const clampStr = (val: string | undefined | null, maxLen: number, fallback = '') =>
  (val ?? fallback).trim().slice(0, maxLen);

const clampInt = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(Number.isFinite(val) ? val : min)));

export function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

// =========================================================================
// User Profile & Classroom Discovery
// =========================================================================

export async function ensureUserProfile(user: User): Promise<UserProfileDoc> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfileDoc;
      return {
        uid: data.uid,
        email: data.email,
        displayName: data.displayName,
        photoURL: data.photoURL ?? null,
        joinedClassroomIds: Array.isArray(data.joinedClassroomIds) ? data.joinedClassroomIds : [],
        lastClassroomId: data.lastClassroomId || '',
      };
    }

    const profile = {
      uid: user.uid,
      email: clampStr(user.email, 200, 'unknown@example.com'),
      displayName: clampStr(user.displayName, 80, '사용자'),
      photoURL: user.photoURL ? clampStr(user.photoURL, 500) : null,
      joinedClassroomIds: [] as string[],
      lastClassroomId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return {
      uid: profile.uid,
      email: profile.email,
      displayName: profile.displayName,
      photoURL: profile.photoURL,
      joinedClassroomIds: [],
      lastClassroomId: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function setLastClassroomId(uid: string, classroomId: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      lastClassroomId: classroomId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserClassrooms(user: User, profile: UserProfileDoc): Promise<ClassroomSummary[]> {
  const results = new Map<string, ClassroomSummary>();

  // 1. Owned classrooms (strictly scoped by ownerId == uid)
  try {
    const ownedQuery = query(
      collection(db, 'classrooms'),
      where('ownerId', '==', user.uid),
      limit(20)
    );
    const ownedSnap = await getDocs(ownedQuery);
    ownedSnap.forEach((docSnap) => {
      const d = docSnap.data();
      results.set(docSnap.id, {
        id: docSnap.id,
        name: String(d.name || '우리 반'),
        slogan: String(d.slogan || ''),
        joinCode: String(d.joinCode || ''),
        ownerId: String(d.ownerId || ''),
        isOwner: d.ownerId === user.uid,
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'classrooms');
  }

  // 2. Joined classrooms from user profile (direct getDoc, no blanket list)
  for (const cid of profile.joinedClassroomIds || []) {
    if (!cid || results.has(cid)) continue;
    try {
      const snap = await getDoc(doc(db, 'classrooms', cid));
      if (snap.exists()) {
        const d = snap.data();
        results.set(snap.id, {
          id: snap.id,
          name: String(d.name || '우리 반'),
          slogan: String(d.slogan || ''),
          joinCode: String(d.joinCode || ''),
          ownerId: String(d.ownerId || ''),
          isOwner: d.ownerId === user.uid,
        });
      }
    } catch {
      // Classroom may have been deleted or membership revoked; skip quietly
    }
  }

  return Array.from(results.values());
}

// =========================================================================
// Create Classroom (Teacher) & Join Classroom (Student)
// =========================================================================

export async function createClassroom(
  user: User,
  className: string,
  slogan: string
): Promise<string> {
  const classroomId = `cls_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const joinCode = generateJoinCode();
  const safeName = clampStr(className, 80, initialKingdomInfo.name);
  const safeSlogan = clampStr(slogan, 200, initialKingdomInfo.slogan);

  // Batch 1: Create classroom + joinCode lookup atomically
  try {
    const batch1 = writeBatch(db);
    batch1.set(doc(db, 'classrooms', classroomId), {
      ownerId: user.uid,
      joinCode,
      name: safeName,
      slogan: safeSlogan,
      notice: clampStr(initialKingdomInfo.notice, 500),
      castleLevel: 1,
      castleExp: 0,
      castleMaxExp: 300,
      treasuryGold: 0,
      kingType: 'constitution',
      kingName: clampStr(`${safeName} 자치회`, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'joinCodes', joinCode), {
      classroomId,
      ownerId: user.uid,
      className: safeName,
      createdAt: serverTimestamp(),
    });
    await batch1.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `classrooms/${classroomId}`);
  }

  // Batch 2: Create teacher member doc + seed default templates once
  try {
    const batch2 = writeBatch(db);
    batch2.set(doc(db, 'classrooms', classroomId, 'members', user.uid), {
      uid: user.uid,
      role: 'teacher',
      studentNo: 0,
      name: clampStr(user.displayName, 50, '담임선생님'),
      nickname: '담임선생님',
      gold: 0,
      savings: 0,
      jobId: null,
      badges: [],
      xp: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const j of initialJobs) {
      batch2.set(doc(db, 'classrooms', classroomId, 'jobs', j.id), {
        title: clampStr(j.title, 60),
        department: clampStr(j.department, 40),
        description: clampStr(j.description, 200),
        icon: clampStr(j.icon, 30, 'Award'),
        assignedStudentId: null,
        applicants: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const m of initialMarketItems) {
      batch2.set(doc(db, 'classrooms', classroomId, 'marketItems', m.id), {
        name: clampStr(m.name, 80),
        description: clampStr(m.description, 240),
        price: clampInt(m.price, 0, 1000000),
        stock: clampInt(m.stock, 0, 10000),
        category: m.category,
        icon: clampStr(m.icon, 30, 'Gift'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const q of initialQuests) {
      batch2.set(doc(db, 'classrooms', classroomId, 'quests', q.id), {
        title: clampStr(q.title, 120),
        rewardGold: clampInt(q.rewardGold, 0, 10000),
        rewardXp: clampInt(q.rewardXp, 0, 10000),
        type: q.type,
        completed: false,
        participants: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const b of initialBadges) {
      batch2.set(doc(db, 'classrooms', classroomId, 'badges', b.id), {
        name: clampStr(b.name, 50),
        desc: clampStr(b.desc, 120),
        icon: clampStr(b.icon, 16, '🏅'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const e of initialExpeditions) {
      batch2.set(doc(db, 'classrooms', classroomId, 'expeditions', e.id), {
        title: clampStr(e.title, 100),
        goalName: clampStr(e.goalName, 200),
        currentCount: 0,
        targetCount: clampInt(e.targetCount, 1, 1000000),
        rewardDesc: clampStr(e.rewardDesc, 200),
        isCompleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch2.update(doc(db, 'users', user.uid), {
      joinedClassroomIds: arrayUnion(classroomId),
      lastClassroomId: classroomId,
      updatedAt: serverTimestamp(),
    });

    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `classrooms/${classroomId}/seed`);
  }

  return classroomId;
}

export async function joinClassroomByCode(
  user: User,
  rawCode: string,
  studentNo: number,
  studentName: string,
  nickname: string
): Promise<string> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 6) {
    throw new Error('참여 코드는 영문/숫자 6자리입니다.');
  }

  const codePath = `joinCodes/${code}`;
  let classroomId = '';
  try {
    const snap = await getDoc(doc(db, 'joinCodes', code));
    if (!snap.exists()) {
      throw new Error('존재하지 않는 학급 참여 코드입니다. 선생님께 코드를 다시 확인해 주세요.');
    }
    classroomId = String(snap.data().classroomId || '');
  } catch (error) {
    if (error instanceof Error && error.message.includes('존재하지 않는')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, codePath);
  }

  const memberPath = `classrooms/${classroomId}/members/${user.uid}`;
  try {
    const memberRef = doc(db, 'classrooms', classroomId, 'members', user.uid);
    const existingMember = await getDoc(memberRef).catch(() => null);
    if (!existingMember || !existingMember.exists()) {
      const safeNo = clampInt(studentNo, 1, 999);
      await setDoc(memberRef, {
        uid: user.uid,
        role: 'student',
        studentNo: safeNo,
        name: clampStr(studentName, 50, user.displayName || '학생'),
        nickname: clampStr(nickname, 50, `${safeNo}번 학생`),
        gold: 0,
        savings: 0,
        jobId: null,
        badges: [],
        xp: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await updateDoc(doc(db, 'users', user.uid), {
      joinedClassroomIds: arrayUnion(classroomId),
      lastClassroomId: classroomId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, memberPath);
  }

  return classroomId;
}

// =========================================================================
// Classroom Mutations
// =========================================================================

export async function updateClassroomInfo(
  classroomId: string,
  updated: Partial<KingdomInfo>,
  joinCode?: string
): Promise<void> {
  const path = `classrooms/${classroomId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updated.name !== undefined) payload.name = clampStr(updated.name, 80, '우리 반');
  if (updated.slogan !== undefined) payload.slogan = clampStr(updated.slogan, 200);
  if (updated.notice !== undefined) payload.notice = clampStr(updated.notice, 500);
  if (updated.castleLevel !== undefined) payload.castleLevel = clampInt(updated.castleLevel, 1, 4);
  if (updated.castleExp !== undefined) payload.castleExp = clampInt(updated.castleExp, 0, 1000000);
  if (updated.castleMaxExp !== undefined) payload.castleMaxExp = clampInt(updated.castleMaxExp, 50, 1000000);
  if (updated.treasuryGold !== undefined) payload.treasuryGold = clampInt(updated.treasuryGold, 0, 100000000);
  if (updated.kingType !== undefined) payload.kingType = updated.kingType;
  if (updated.kingName !== undefined) payload.kingName = clampStr(updated.kingName, 80);

  try {
    await updateDoc(doc(db, 'classrooms', classroomId), payload);
    if (updated.name && joinCode) {
      await updateDoc(doc(db, 'joinCodes', joinCode), {
        className: clampStr(updated.name, 80, '우리 반'),
      }).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function computeNextGrowthState(kingdom: KingdomInfo, expDelta: number) {
  let newExp = kingdom.castleExp + expDelta;
  let newLevel = kingdom.castleLevel;
  let newMaxExp = kingdom.castleMaxExp;
  if (newExp >= newMaxExp && newLevel < 4) {
    newLevel += 1;
    newExp = newExp - newMaxExp;
    newMaxExp += 300;
  }
  return {
    castleLevel: clampInt(newLevel, 1, 4),
    castleExp: clampInt(newExp, 0, 1000000),
    castleMaxExp: clampInt(newMaxExp, 50, 1000000),
  };
}

// --- Members / Students ---
export async function addManualStudent(
  classroomId: string,
  name: string,
  nickname: string,
  studentNo: number
): Promise<void> {
  const id = `s_${Date.now()}`;
  const path = `classrooms/${classroomId}/members/${id}`;
  const safeNo = clampInt(studentNo, 1, 999);
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'members', id), {
      uid: null,
      role: 'student',
      studentNo: safeNo,
      name: clampStr(name, 50, '학생'),
      nickname: clampStr(nickname, 50, `${safeNo}번 학생`),
      gold: 0,
      savings: 0,
      jobId: null,
      badges: [],
      xp: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMember(classroomId: string, studentId: string, jobs: Job[]): Promise<void> {
  const path = `classrooms/${classroomId}/members/${studentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'classrooms', classroomId, 'members', studentId));
    for (const j of jobs) {
      if (j.assignedStudentId === studentId) {
        batch.update(doc(db, 'classrooms', classroomId, 'jobs', j.id), {
          assignedStudentId: null,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adjustStudentGold(
  classroomId: string,
  student: Student,
  delta: number
): Promise<void> {
  const path = `classrooms/${classroomId}/members/${student.id}`;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'members', student.id), {
      gold: clampInt(student.gold + delta, -1000000, 10000000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function bulkPayStudents(
  classroomId: string,
  students: Student[],
  kingdom: KingdomInfo,
  amount: number,
  includeTreasuryAndExp: boolean
): Promise<void> {
  if (students.length === 0) return;
  const path = `classrooms/${classroomId}/members`;
  try {
    const batch = writeBatch(db);
    for (const s of students) {
      batch.update(doc(db, 'classrooms', classroomId, 'members', s.id), {
        gold: clampInt(s.gold + amount, -1000000, 10000000),
        updatedAt: serverTimestamp(),
      });
    }
    if (includeTreasuryAndExp) {
      const nextGrowth = computeNextGrowthState(kingdom, 50);
      batch.update(doc(db, 'classrooms', classroomId), {
        treasuryGold: clampInt(
          kingdom.treasuryGold + Math.floor(Math.max(0, amount) * students.length * 0.1),
          0,
          100000000
        ),
        ...nextGrowth,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function depositOrWithdraw(
  classroomId: string,
  student: Student,
  amount: number,
  mode: 'deposit' | 'withdraw'
): Promise<void> {
  const safeAmount = clampInt(amount, 0, 10000000);
  if (safeAmount <= 0) return;
  if (mode === 'deposit' && student.gold < safeAmount) return;
  if (mode === 'withdraw' && student.savings < safeAmount) return;

  const nextGold = mode === 'deposit' ? student.gold - safeAmount : student.gold + safeAmount;
  const nextSavings = mode === 'deposit' ? student.savings + safeAmount : student.savings - safeAmount;
  const path = `classrooms/${classroomId}/members/${student.id}`;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'members', student.id), {
      gold: nextGold,
      savings: nextSavings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addStudentBadge(
  classroomId: string,
  student: Student,
  badgeName: string
): Promise<void> {
  const safe = clampStr(badgeName, 50);
  if (!safe || student.badges.includes(safe) || student.badges.length >= 50) return;
  const path = `classrooms/${classroomId}/members/${student.id}`;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'members', student.id), {
      badges: [...student.badges, safe],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeStudentBadge(
  classroomId: string,
  student: Student,
  badgeName: string
): Promise<void> {
  const path = `classrooms/${classroomId}/members/${student.id}`;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'members', student.id), {
      badges: student.badges.filter((b) => b !== badgeName),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Jobs (1인 1역) ---
export async function applyForJob(
  classroomId: string,
  job: Job,
  applicantId: string
): Promise<void> {
  if (job.applicants.includes(applicantId) || job.applicants.length >= 50) return;
  const path = `classrooms/${classroomId}/jobs/${job.id}`;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'jobs', job.id), {
      applicants: [...job.applicants, applicantId],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignJob(
  classroomId: string,
  jobId: string,
  studentId: string | null,
  students: Student[]
): Promise<void> {
  const path = `classrooms/${classroomId}/jobs/${jobId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'classrooms', classroomId, 'jobs', jobId), {
      assignedStudentId: studentId,
      updatedAt: serverTimestamp(),
    });
    for (const s of students) {
      if (studentId && s.id === studentId) {
        batch.update(doc(db, 'classrooms', classroomId, 'members', s.id), {
          jobId,
          updatedAt: serverTimestamp(),
        });
      } else if (s.jobId === jobId && s.id !== studentId) {
        batch.update(doc(db, 'classrooms', classroomId, 'members', s.id), {
          jobId: null,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addJob(
  classroomId: string,
  newJob: Omit<Job, 'id' | 'assignedStudentId' | 'applicants'>
): Promise<void> {
  const id = `j_${Date.now()}`;
  const path = `classrooms/${classroomId}/jobs/${id}`;
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'jobs', id), {
      title: clampStr(newJob.title, 60, '학급 역할'),
      department: clampStr(newJob.department, 40, '자치부'),
      description: clampStr(newJob.description, 200),
      icon: clampStr(newJob.icon, 30, 'Award'),
      assignedStudentId: null,
      applicants: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJob(
  classroomId: string,
  jobId: string,
  updated: Partial<Job>
): Promise<void> {
  const path = `classrooms/${classroomId}/jobs/${jobId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updated.title !== undefined) payload.title = clampStr(updated.title, 60, '학급 역할');
  if (updated.department !== undefined) payload.department = clampStr(updated.department, 40);
  if (updated.description !== undefined) payload.description = clampStr(updated.description, 200);
  if (updated.icon !== undefined) payload.icon = clampStr(updated.icon, 30, 'Award');
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'jobs', jobId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteJob(
  classroomId: string,
  jobId: string,
  students: Student[]
): Promise<void> {
  const path = `classrooms/${classroomId}/jobs/${jobId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'classrooms', classroomId, 'jobs', jobId));
    for (const s of students) {
      if (s.jobId === jobId) {
        batch.update(doc(db, 'classrooms', classroomId, 'members', s.id), {
          jobId: null,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Market Items (학급 매점) ---
export async function buyMarketItem(
  classroomId: string,
  item: MarketItem,
  student: Student
): Promise<void> {
  if (student.gold < item.price || item.stock <= 0) return;
  const path = `classrooms/${classroomId}/marketItems/${item.id}`;
  try {
    // Atomic batch satisfies getAfter gold check in security rules
    const batch = writeBatch(db);
    batch.update(doc(db, 'classrooms', classroomId, 'members', student.id), {
      gold: student.gold - item.price,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'classrooms', classroomId, 'marketItems', item.id), {
      stock: item.stock - 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addMarketItem(
  classroomId: string,
  item: Omit<MarketItem, 'id'>
): Promise<void> {
  const id = `m_${Date.now()}`;
  const path = `classrooms/${classroomId}/marketItems/${id}`;
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'marketItems', id), {
      name: clampStr(item.name, 80, '학급 쿠폰'),
      description: clampStr(item.description, 240),
      price: clampInt(item.price, 0, 1000000),
      stock: clampInt(item.stock, 0, 10000),
      category: item.category,
      icon: clampStr(item.icon, 30, 'Gift'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMarketItem(
  classroomId: string,
  itemId: string,
  updated: Partial<MarketItem>
): Promise<void> {
  const path = `classrooms/${classroomId}/marketItems/${itemId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updated.name !== undefined) payload.name = clampStr(updated.name, 80, '학급 쿠폰');
  if (updated.description !== undefined) payload.description = clampStr(updated.description, 240);
  if (updated.price !== undefined) payload.price = clampInt(updated.price, 0, 1000000);
  if (updated.stock !== undefined) payload.stock = clampInt(updated.stock, 0, 10000);
  if (updated.category !== undefined) payload.category = updated.category;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'marketItems', itemId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMarketItem(classroomId: string, itemId: string): Promise<void> {
  const path = `classrooms/${classroomId}/marketItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classroomId, 'marketItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Laws & Petitions ---
export async function addLaw(
  classroomId: string,
  uid: string,
  kingdom: KingdomInfo,
  newLaw: Omit<Law, 'id' | 'votesYes' | 'votesNo' | 'status'>
): Promise<void> {
  const id = `l_${Date.now()}`;
  const path = `classrooms/${classroomId}/laws/${id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'classrooms', classroomId, 'laws', id), {
      category: newLaw.category,
      title: clampStr(newLaw.title, 100, '학급 규칙'),
      content: clampStr(newLaw.content, 500),
      proposedBy: clampStr(newLaw.proposedBy, 80, '학생'),
      authorUid: uid,
      votesYes: 1,
      votesNo: 0,
      voterUids: [uid],
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const nextGrowth = computeNextGrowthState(kingdom, 30);
    batch.update(doc(db, 'classrooms', classroomId), {
      ...nextGrowth,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function voteLaw(
  classroomId: string,
  law: Law & { voterUids?: string[] },
  uid: string,
  isYes: boolean
): Promise<void> {
  const voters = law.voterUids || [];
  if (voters.includes(uid) || voters.length >= 50) return;
  const path = `classrooms/${classroomId}/laws/${law.id}`;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'laws', law.id), {
      votesYes: isYes ? law.votesYes + 1 : law.votesYes,
      votesNo: !isYes ? law.votesNo + 1 : law.votesNo,
      voterUids: [...voters, uid],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLaw(classroomId: string, lawId: string): Promise<void> {
  const path = `classrooms/${classroomId}/laws/${lawId}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classroomId, 'laws', lawId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addPetition(
  classroomId: string,
  uid: string,
  newPetition: Omit<Petition, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  const id = `p_${Date.now()}`;
  const path = `classrooms/${classroomId}/petitions/${id}`;
  const dateStr = new Date().toISOString().split('T')[0];
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'petitions', id), {
      title: clampStr(newPetition.title, 100, '건의사항'),
      content: clampStr(newPetition.content, 800),
      author: clampStr(newPetition.author, 60, '학생'),
      authorUid: uid,
      isAnonymous: Boolean(newPetition.isAnonymous),
      status: 'review',
      createdDate: dateStr,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyPetition(
  classroomId: string,
  petitionId: string,
  response: string,
  markApproved: boolean
): Promise<void> {
  const path = `classrooms/${classroomId}/petitions/${petitionId}`;
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'petitions', petitionId), {
      response: clampStr(response, 500),
      status: markApproved ? 'approved' : 'review',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePetition(classroomId: string, petitionId: string): Promise<void> {
  const path = `classrooms/${classroomId}/petitions/${petitionId}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classroomId, 'petitions', petitionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Quests & Badge Catalog ---
export async function completeQuest(
  classroomId: string,
  quest: Quest,
  student: Student,
  kingdom: KingdomInfo
): Promise<void> {
  if (quest.participants.includes(student.id) || quest.participants.length >= 50) return;
  const path = `classrooms/${classroomId}/quests/${quest.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'classrooms', classroomId, 'quests', quest.id), {
      participants: [...quest.participants, student.id],
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'classrooms', classroomId, 'members', student.id), {
      gold: clampInt(student.gold + Math.min(1000, quest.rewardGold), 0, 10000000),
      xp: clampInt(student.xp + Math.min(500, quest.rewardXp), 0, 10000000),
      updatedAt: serverTimestamp(),
    });
    const nextGrowth = computeNextGrowthState(kingdom, quest.rewardXp);
    batch.update(doc(db, 'classrooms', classroomId), {
      ...nextGrowth,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addQuest(
  classroomId: string,
  newQuest: Omit<Quest, 'id' | 'completed' | 'participants'>
): Promise<void> {
  const id = `q_${Date.now()}`;
  const path = `classrooms/${classroomId}/quests/${id}`;
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'quests', id), {
      title: clampStr(newQuest.title, 120, '학급 미션'),
      rewardGold: clampInt(newQuest.rewardGold, 0, 1000),
      rewardXp: clampInt(newQuest.rewardXp, 0, 500),
      type: newQuest.type,
      completed: false,
      participants: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuest(
  classroomId: string,
  questId: string,
  updated: Partial<Quest>
): Promise<void> {
  const path = `classrooms/${classroomId}/quests/${questId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updated.title !== undefined) payload.title = clampStr(updated.title, 120, '학급 미션');
  if (updated.rewardGold !== undefined) payload.rewardGold = clampInt(updated.rewardGold, 0, 1000);
  if (updated.rewardXp !== undefined) payload.rewardXp = clampInt(updated.rewardXp, 0, 500);
  if (updated.type !== undefined) payload.type = updated.type;
  if (updated.participants !== undefined) payload.participants = updated.participants.slice(0, 50);
  if (updated.completed !== undefined) payload.completed = Boolean(updated.completed);
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'quests', questId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuest(classroomId: string, questId: string): Promise<void> {
  const path = `classrooms/${classroomId}/quests/${questId}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classroomId, 'quests', questId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addBadgeCatalogItem(
  classroomId: string,
  badge: Omit<BadgeItem, 'id'>
): Promise<void> {
  const id = `b_${Date.now()}`;
  const path = `classrooms/${classroomId}/badges/${id}`;
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'badges', id), {
      name: clampStr(badge.name, 50, '칭찬 배지'),
      desc: clampStr(badge.desc, 120),
      icon: clampStr(badge.icon, 16, '🏅'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBadgeCatalogItem(
  classroomId: string,
  badgeId: string,
  updated: Partial<BadgeItem>
): Promise<void> {
  const path = `classrooms/${classroomId}/badges/${badgeId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updated.name !== undefined) payload.name = clampStr(updated.name, 50, '칭찬 배지');
  if (updated.desc !== undefined) payload.desc = clampStr(updated.desc, 120);
  if (updated.icon !== undefined) payload.icon = clampStr(updated.icon, 16, '🏅');
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'badges', badgeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBadgeCatalogItem(classroomId: string, badgeId: string): Promise<void> {
  const path = `classrooms/${classroomId}/badges/${badgeId}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classroomId, 'badges', badgeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Expeditions (우리 반 공동 목표) & Chronicles ---
export async function adjustExpeditionProgress(
  classroomId: string,
  exp: Expedition,
  kingdom: KingdomInfo,
  delta: number
): Promise<void> {
  const nextCount = clampInt(exp.currentCount + delta, 0, exp.targetCount);
  const path = `classrooms/${classroomId}/expeditions/${exp.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'classrooms', classroomId, 'expeditions', exp.id), {
      currentCount: nextCount,
      isCompleted: nextCount >= exp.targetCount,
      updatedAt: serverTimestamp(),
    });
    if (delta > 0) {
      const nextGrowth = computeNextGrowthState(kingdom, 40);
      batch.update(doc(db, 'classrooms', classroomId), {
        ...nextGrowth,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addExpedition(
  classroomId: string,
  exp: Omit<Expedition, 'id' | 'currentCount' | 'isCompleted'>
): Promise<void> {
  const id = `e_${Date.now()}`;
  const path = `classrooms/${classroomId}/expeditions/${id}`;
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'expeditions', id), {
      title: clampStr(exp.title, 100, '학급 공동 목표'),
      goalName: clampStr(exp.goalName, 200, '목표 내용'),
      currentCount: 0,
      targetCount: clampInt(exp.targetCount, 1, 1000000),
      rewardDesc: clampStr(exp.rewardDesc, 200, '학급 공동 보상'),
      isCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpedition(
  classroomId: string,
  expId: string,
  updated: Partial<Expedition>
): Promise<void> {
  const path = `classrooms/${classroomId}/expeditions/${expId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updated.title !== undefined) payload.title = clampStr(updated.title, 100, '학급 공동 목표');
  if (updated.goalName !== undefined) payload.goalName = clampStr(updated.goalName, 200, '목표 내용');
  if (updated.currentCount !== undefined) payload.currentCount = clampInt(updated.currentCount, 0, 1000000);
  if (updated.targetCount !== undefined) payload.targetCount = clampInt(updated.targetCount, 1, 1000000);
  if (updated.rewardDesc !== undefined) payload.rewardDesc = clampStr(updated.rewardDesc, 200);
  if (updated.isCompleted !== undefined) payload.isCompleted = Boolean(updated.isCompleted);
  try {
    await updateDoc(doc(db, 'classrooms', classroomId, 'expeditions', expId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpedition(classroomId: string, expId: string): Promise<void> {
  const path = `classrooms/${classroomId}/expeditions/${expId}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classroomId, 'expeditions', expId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addChronicle(
  classroomId: string,
  entry: Omit<Chronicle, 'id'>
): Promise<void> {
  const id = `c_${Date.now()}`;
  const path = `classrooms/${classroomId}/chronicles/${id}`;
  try {
    await setDoc(doc(db, 'classrooms', classroomId, 'chronicles', id), {
      chapter: clampStr(entry.chapter, 40, '학급 기록'),
      title: clampStr(entry.title, 100, '학급 일지'),
      date: clampStr(entry.date, 20),
      description: clampStr(entry.description, 500),
      icon: clampStr(entry.icon, 30, 'Star'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChronicle(classroomId: string, id: string): Promise<void> {
  const path = `classrooms/${classroomId}/chronicles/${id}`;
  try {
    await deleteDoc(doc(db, 'classrooms', classroomId, 'chronicles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- New Class Reset & Template Import ---
export async function startNewClassKeepSettings(
  classroomId: string,
  students: Student[],
  jobs: Job[],
  quests: Quest[],
  expeditions: Expedition[],
  laws: Law[],
  petitions: Petition[],
  chronicles: Chronicle[]
): Promise<void> {
  const path = `classrooms/${classroomId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'classrooms', classroomId), {
      castleLevel: 1,
      castleExp: 0,
      treasuryGold: 0,
      updatedAt: serverTimestamp(),
    });
    for (const s of students) {
      batch.delete(doc(db, 'classrooms', classroomId, 'members', s.id));
    }
    for (const j of jobs) {
      batch.update(doc(db, 'classrooms', classroomId, 'jobs', j.id), {
        assignedStudentId: null,
        applicants: [],
        updatedAt: serverTimestamp(),
      });
    }
    for (const q of quests) {
      batch.update(doc(db, 'classrooms', classroomId, 'quests', q.id), {
        completed: false,
        participants: [],
        updatedAt: serverTimestamp(),
      });
    }
    for (const e of expeditions) {
      batch.update(doc(db, 'classrooms', classroomId, 'expeditions', e.id), {
        currentCount: 0,
        isCompleted: false,
        updatedAt: serverTimestamp(),
      });
    }
    for (const l of laws) {
      batch.update(doc(db, 'classrooms', classroomId, 'laws', l.id), {
        votesYes: 0,
        votesNo: 0,
        voterUids: [],
        updatedAt: serverTimestamp(),
      });
    }
    for (const p of petitions) {
      batch.delete(doc(db, 'classrooms', classroomId, 'petitions', p.id));
    }
    for (const c of chronicles) {
      batch.delete(doc(db, 'classrooms', classroomId, 'chronicles', c.id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function importTemplateToClassroom(
  classroomId: string,
  uid: string,
  bundle: ClassTemplateBundle,
  currentJobs: Job[],
  currentMarket: MarketItem[],
  currentQuests: Quest[],
  currentBadges: BadgeItem[],
  currentExpeditions: Expedition[],
  currentLaws: Law[]
): Promise<void> {
  const path = `classrooms/${classroomId}/templateImport`;
  const stamp = Date.now();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'classrooms', classroomId), {
      name: clampStr(bundle.kingdom.name, 80, initialKingdomInfo.name),
      slogan: clampStr(bundle.kingdom.slogan, 200, initialKingdomInfo.slogan),
      notice: clampStr(bundle.kingdom.notice, 500, initialKingdomInfo.notice),
      castleMaxExp: clampInt(Number(bundle.kingdom.castleMaxExp) || 300, 50, 1000000),
      kingType: bundle.kingdom.kingType || 'constitution',
      kingName: clampStr(bundle.kingdom.kingName, 80, initialKingdomInfo.kingName),
      updatedAt: serverTimestamp(),
    });

    for (const j of currentJobs) batch.delete(doc(db, 'classrooms', classroomId, 'jobs', j.id));
    for (const m of currentMarket) batch.delete(doc(db, 'classrooms', classroomId, 'marketItems', m.id));
    for (const q of currentQuests) batch.delete(doc(db, 'classrooms', classroomId, 'quests', q.id));
    for (const b of currentBadges) batch.delete(doc(db, 'classrooms', classroomId, 'badges', b.id));
    for (const e of currentExpeditions) batch.delete(doc(db, 'classrooms', classroomId, 'expeditions', e.id));
    for (const l of currentLaws) batch.delete(doc(db, 'classrooms', classroomId, 'laws', l.id));

    (bundle.jobs || []).slice(0, 30).forEach((j, idx) => {
      batch.set(doc(db, 'classrooms', classroomId, 'jobs', `j_${stamp}_${idx}`), {
        title: clampStr(j.title, 60, '학급 역할'),
        department: clampStr(j.department, 40, '자치부'),
        description: clampStr(j.description, 200),
        icon: clampStr(j.icon, 30, 'Award'),
        assignedStudentId: null,
        applicants: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    (bundle.marketItems || []).slice(0, 30).forEach((m, idx) => {
      batch.set(doc(db, 'classrooms', classroomId, 'marketItems', `m_${stamp}_${idx}`), {
        name: clampStr(m.name, 80, '학급 쿠폰'),
        description: clampStr(m.description, 240),
        price: clampInt(Number(m.price) || 100, 0, 1000000),
        stock: clampInt(Number(m.stock) || 5, 0, 10000),
        category: m.category || 'privilege',
        icon: clampStr(m.icon, 30, 'Gift'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    (bundle.quests || []).slice(0, 30).forEach((q, idx) => {
      batch.set(doc(db, 'classrooms', classroomId, 'quests', `q_${stamp}_${idx}`), {
        title: clampStr(q.title, 120, '학급 미션'),
        rewardGold: clampInt(Number(q.rewardGold) || 50, 0, 1000),
        rewardXp: clampInt(Number(q.rewardXp) || 20, 0, 500),
        type: q.type || 'daily',
        completed: false,
        participants: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    (bundle.badges || []).slice(0, 30).forEach((b, idx) => {
      batch.set(doc(db, 'classrooms', classroomId, 'badges', `b_${stamp}_${idx}`), {
        name: clampStr(b.name, 50, '칭찬 배지'),
        desc: clampStr(b.desc, 120),
        icon: clampStr(b.icon, 16, '🏅'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    (bundle.expeditions || []).slice(0, 20).forEach((e, idx) => {
      batch.set(doc(db, 'classrooms', classroomId, 'expeditions', `e_${stamp}_${idx}`), {
        title: clampStr(e.title, 100, '학급 목표'),
        goalName: clampStr(e.goalName, 200, '목표 내용'),
        currentCount: 0,
        targetCount: clampInt(Number(e.targetCount) || 20, 1, 1000000),
        rewardDesc: clampStr(e.rewardDesc, 200, '학급 공동 보상'),
        isCompleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    (bundle.laws || []).slice(0, 30).forEach((l, idx) => {
      batch.set(doc(db, 'classrooms', classroomId, 'laws', `l_${stamp}_${idx}`), {
        category: l.category || 'rule',
        title: clampStr(l.title, 100, '학급 규칙'),
        content: clampStr(l.content, 500, '학급 약속'),
        proposedBy: clampStr(l.proposedBy, 80, '담임선생님'),
        authorUid: uid,
        votesYes: 1,
        votesNo: 0,
        voterUids: [uid],
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetClassroomToFactoryDefault(
  classroomId: string,
  uid: string,
  students: Student[],
  jobs: Job[],
  marketItems: MarketItem[],
  quests: Quest[],
  badges: BadgeItem[],
  expeditions: Expedition[],
  laws: Law[],
  petitions: Petition[],
  chronicles: Chronicle[]
): Promise<void> {
  await startNewClassKeepSettings(
    classroomId,
    students,
    jobs,
    quests,
    expeditions,
    laws,
    petitions,
    chronicles
  );
  await importTemplateToClassroom(
    classroomId,
    uid,
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      kingdom: {
        name: initialKingdomInfo.name,
        slogan: initialKingdomInfo.slogan,
        notice: initialKingdomInfo.notice,
        castleMaxExp: initialKingdomInfo.castleMaxExp,
        kingType: initialKingdomInfo.kingType,
        kingName: initialKingdomInfo.kingName,
      },
      jobs: initialJobs,
      marketItems: initialMarketItems,
      quests: initialQuests,
      expeditions: initialExpeditions,
      badges: initialBadges,
      laws: [],
    },
    jobs,
    marketItems,
    quests,
    badges,
    expeditions,
    laws
  );
}
