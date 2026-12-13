/**
 * Security rules verification suite (Dirty Dozen payloads)
 * Run with Firebase Emulator Suite (`@firebase/rules-unit-testing`) when testing locally.
 */

export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: 'student' | 'outsider' | 'unverified_admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    name: '1. Self-Role Escalation on Join',
    operation: 'create',
    path: '/classrooms/cls_1/members/student_uid',
    actor: 'student',
    payload: {
      uid: 'student_uid',
      role: 'teacher',
      studentNo: 1,
      name: 'Kim',
      nickname: 'Hacker',
      gold: 0,
      savings: 0,
      jobId: null,
      badges: [],
      xp: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Free Gold Minting on Join',
    operation: 'create',
    path: '/classrooms/cls_1/members/student_uid',
    actor: 'student',
    payload: {
      uid: 'student_uid',
      role: 'student',
      studentNo: 1,
      name: 'Kim',
      nickname: 'Rich',
      gold: 99999,
      savings: 0,
      jobId: null,
      badges: [],
      xp: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Fake Deposit Inflation (breaks gold + savings conservation)',
    operation: 'update',
    path: '/classrooms/cls_1/members/student_uid',
    actor: 'student',
    payload: { gold: 100, savings: 5000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow Field Injection (ghost isAdmin field)',
    operation: 'update',
    path: '/classrooms/cls_1/members/student_uid',
    actor: 'student',
    payload: { gold: 50, savings: 50, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Cross-Student Tampering',
    operation: 'update',
    path: '/classrooms/cls_1/members/other_student_uid',
    actor: 'student',
    payload: { gold: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. PII Snooping on /users/{otherUid}',
    operation: 'get',
    path: '/users/other_uid',
    actor: 'outsider',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. JoinCode Collection Enumeration',
    operation: 'list',
    path: '/joinCodes',
    actor: 'outsider',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Unauthorized Classroom Scraping',
    operation: 'list',
    path: '/classrooms',
    actor: 'outsider',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Spoofed Admin Email with email_verified == false',
    operation: 'delete',
    path: '/classrooms/cls_1',
    actor: 'unverified_admin',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. ID Poisoning (>128 chars or invalid chars)',
    operation: 'create',
    path: '/classrooms/' + 'a'.repeat(150),
    actor: 'student',
    payload: { name: 'Bad' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Backdated Client Timestamp Forgery',
    operation: 'create',
    path: '/classrooms/cls_1/laws/law_bad',
    actor: 'student',
    payload: {
      category: 'rule',
      title: 'Test',
      content: 'Test',
      proposedBy: 'Kim',
      authorUid: 'student_uid',
      votesYes: 1,
      votesNo: 0,
      voterUids: ['student_uid'],
      status: 'active',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Student Modifying Petition Status/Response',
    operation: 'update',
    path: '/classrooms/cls_1/petitions/pet_1',
    actor: 'student',
    payload: { status: 'approved', response: 'Approved myself' },
    expected: 'PERMISSION_DENIED',
  },
];
