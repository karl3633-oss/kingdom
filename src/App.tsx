/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, collection, query, limit, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  KingdomInfo,
  Student,
  Job,
  MarketItem,
  Law,
  Petition,
  Quest,
  Chronicle,
  Expedition,
  BadgeItem,
  ClassTemplateBundle,
  Role,
} from './types';
import { initialKingdomInfo } from './data/initialData';
import * as svc from './services/classroomService';
import { ClassroomGate } from './components/ClassroomGate';
import { Header } from './components/Header';
import { KingdomDashboard } from './components/KingdomDashboard';
import { JobsView } from './components/JobsView';
import { EconomyView } from './components/EconomyView';
import { LawsView } from './components/LawsView';
import { QuestsView } from './components/QuestsView';
import { TeacherModal } from './components/TeacherModal';
import { TeacherAuthModal } from './components/TeacherAuthModal';
import { getTeacherPin, isStudentViewLocked, setStudentViewLocked } from './services/teacherPin';
import { Award, Coins, Scale, Sparkles, LayoutDashboard, TreeDeciduous } from 'lucide-react';

// The 3D plaza is heavy, so it loads on its own after sign-in.
const VillagePlaza = lazy(() => import('./components/VillagePlaza'));

export default function App() {
  // Firebase Auth & Classroom Selection State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [classrooms, setClassrooms] = useState<svc.ClassroomSummary[]>([]);
  const [loadingClassrooms, setLoadingClassrooms] = useState(false);
  const [activeClassroomId, setActiveClassroomId] = useState<string | null>(null);

  // Classroom Live State (synced from Firestore)
  const [ownerId, setOwnerId] = useState<string>('');
  const [joinCode, setJoinCode] = useState<string>('');
  const [kingdom, setKingdom] = useState<KingdomInfo>(initialKingdomInfo);
  const [students, setStudents] = useState<Student[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [marketItems, setMarketItems] = useState<MarketItem[]>([]);
  const [laws, setLaws] = useState<(Law & { voterUids?: string[] })[]>([]);
  const [petitions, setPetitions] = useState<Petition[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [chronicles, setChronicles] = useState<Chronicle[]>([]);
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);

  // UI State
  // Owners see the teacher screen unless this browser was handed to students
  const [studentView, setStudentViewState] = useState(isStudentViewLocked);
  const [activeTab, setActiveTab] = useState<'map' | 'dashboard' | 'jobs' | 'economy' | 'laws' | 'quests'>('map');
  const [currentStudentId, setCurrentStudentId] = useState<string>('');
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [teacherAuthMode, setTeacherAuthMode] = useState<'setup' | 'verify' | null>(null);

  const isClassroomOwner = Boolean(user && ownerId && user.uid === ownerId);
  const hasManuallySwitchedRef = useRef(false);

  const setStudentView = useCallback((locked: boolean) => {
    setStudentViewLocked(locked);
    setStudentViewState(locked);
  }, []);

  // Keep other open tabs of this browser in the same view
  useEffect(() => {
    const sync = () => setStudentViewState(isStudentViewLocked());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const refreshClassrooms = useCallback(async (u: User, autoOpenLast = false) => {
    setLoadingClassrooms(true);
    try {
      const profile = await svc.ensureUserProfile(u);
      const list = await svc.loadUserClassrooms(u, profile);
      setClassrooms(list);
      if (autoOpenLast && !hasManuallySwitchedRef.current && profile.lastClassroomId) {
        const matched = list.find((c) => c.id === profile.lastClassroomId);
        if (matched) {
          setActiveClassroomId((prev) => prev || matched.id);
        }
      }
    } finally {
      setLoadingClassrooms(false);
    }
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        refreshClassrooms(firebaseUser, true);
      } else {
        setClassrooms([]);
        setActiveClassroomId(null);
        setOwnerId('');
        // Signing back in as the teacher is the way out of a forgotten password
        setStudentView(false);
      }
    });
    return unsub;
  }, [refreshClassrooms, setStudentView]);

  // Live Firestore Subscriptions (strictly gated on authReady && user && activeClassroomId)
  const uid = user?.uid || null;

  useEffect(() => {
    if (!authReady || !uid || !activeClassroomId) return;

    const cid = activeClassroomId;
    const unsubs: Array<() => void> = [];

    // 1. Classroom Info Doc
    unsubs.push(
      onSnapshot(
        doc(db, 'classrooms', cid),
        (snap) => {
          if (!snap.exists()) {
            setActiveClassroomId(null);
            return;
          }
          const d = snap.data();
          const clsOwnerId = String(d.ownerId || '');
          setOwnerId(clsOwnerId);
          setJoinCode(String(d.joinCode || ''));
          setKingdom({
            name: String(d.name || initialKingdomInfo.name),
            slogan: String(d.slogan || initialKingdomInfo.slogan),
            notice: String(d.notice || initialKingdomInfo.notice),
            castleLevel: Number(d.castleLevel) || 1,
            castleExp: Number(d.castleExp) || 0,
            castleMaxExp: Number(d.castleMaxExp) || 300,
            treasuryGold: Number(d.treasuryGold) || 0,
            kingType: d.kingType === 'teacher' ? 'teacher' : 'constitution',
            kingName: String(d.kingName || initialKingdomInfo.kingName),
          });
        },
        (err) => handleFirestoreError(err, OperationType.GET, `classrooms/${cid}`)
      )
    );

    // 2. Members (Students)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'members'), limit(100)),
        (snap) => {
          const list: Student[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            if (d.role === 'student') {
              list.push({
                id: docSnap.id,
                studentNo: Number(d.studentNo) || 0,
                name: String(d.name || ''),
                nickname: String(d.nickname || ''),
                gold: Number(d.gold) || 0,
                savings: Number(d.savings) || 0,
                jobId: d.jobId ? String(d.jobId) : null,
                badges: Array.isArray(d.badges) ? d.badges.map(String) : [],
                xp: Number(d.xp) || 0,
              });
            }
          });
          list.sort((a, b) => a.studentNo - b.studentNo);
          setStudents(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/members`)
      )
    );

    // 3. Jobs (1인 1역)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'jobs'), limit(50)),
        (snap) => {
          const list: Job[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title || ''),
              department: String(d.department || ''),
              description: String(d.description || ''),
              icon: String(d.icon || 'Award'),
              assignedStudentId: d.assignedStudentId ? String(d.assignedStudentId) : null,
              applicants: Array.isArray(d.applicants) ? d.applicants.map(String) : [],
            };
          });
          setJobs(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/jobs`)
      )
    );

    // 4. Market Items
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'marketItems'), limit(50)),
        (snap) => {
          const list: MarketItem[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: String(d.name || ''),
              description: String(d.description || ''),
              price: Number(d.price) || 0,
              stock: Number(d.stock) || 0,
              category: (d.category as MarketItem['category']) || 'privilege',
              icon: String(d.icon || 'Gift'),
            };
          });
          setMarketItems(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/marketItems`)
      )
    );

    // 5. Laws
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'laws'), limit(50)),
        (snap) => {
          const list = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              category: (d.category as Law['category']) || 'rule',
              title: String(d.title || ''),
              content: String(d.content || ''),
              proposedBy: String(d.proposedBy || ''),
              votesYes: Number(d.votesYes) || 0,
              votesNo: Number(d.votesNo) || 0,
              voterUids: Array.isArray(d.voterUids) ? d.voterUids.map(String) : [],
              status: (d.status as Law['status']) || 'active',
            };
          });
          setLaws(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/laws`)
      )
    );

    // 6. Petitions
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'petitions'), limit(50)),
        (snap) => {
          const list: Petition[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title || ''),
              content: String(d.content || ''),
              author: String(d.author || ''),
              isAnonymous: Boolean(d.isAnonymous),
              status: (d.status as Petition['status']) || 'review',
              response: d.response ? String(d.response) : undefined,
              createdAt: String(d.createdDate || ''),
            };
          });
          setPetitions(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/petitions`)
      )
    );

    // 7. Quests
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'quests'), limit(50)),
        (snap) => {
          const list: Quest[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title || ''),
              rewardGold: Number(d.rewardGold) || 0,
              rewardXp: Number(d.rewardXp) || 0,
              type: (d.type as Quest['type']) || 'daily',
              completed: Boolean(d.completed),
              participants: Array.isArray(d.participants) ? d.participants.map(String) : [],
            };
          });
          setQuests(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/quests`)
      )
    );

    // 8. Badges Catalog
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'badges'), limit(50)),
        (snap) => {
          const list: BadgeItem[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: String(d.name || ''),
              desc: String(d.desc || ''),
              icon: String(d.icon || '🏅'),
            };
          });
          setBadges(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/badges`)
      )
    );

    // 9. Chronicles
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'chronicles'), limit(50)),
        (snap) => {
          const list: Chronicle[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              chapter: String(d.chapter || ''),
              title: String(d.title || ''),
              date: String(d.date || ''),
              description: String(d.description || ''),
              icon: String(d.icon || 'Star'),
            };
          });
          list.sort((a, b) => b.date.localeCompare(a.date));
          setChronicles(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/chronicles`)
      )
    );

    // 10. Expeditions
    unsubs.push(
      onSnapshot(
        query(collection(db, 'classrooms', cid, 'expeditions'), limit(30)),
        (snap) => {
          const list: Expedition[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title || ''),
              goalName: String(d.goalName || ''),
              currentCount: Number(d.currentCount) || 0,
              targetCount: Number(d.targetCount) || 1,
              rewardDesc: String(d.rewardDesc || ''),
              isCompleted: Boolean(d.isCompleted),
            };
          });
          setExpeditions(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `classrooms/${cid}/expeditions`)
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid, activeClassroomId]);

  // Show Google Login or Classroom Selection Gate when not in a classroom
  if (!authReady || !user || !activeClassroomId) {
    return (
      <ClassroomGate
        user={user}
        authReady={authReady}
        classrooms={classrooms}
        loadingClassrooms={loadingClassrooms}
        onSelectClassroom={(cid) => {
          hasManuallySwitchedRef.current = false;
          setActiveClassroomId(cid);
          if (user) {
            svc.setLastClassroomId(user.uid, cid).catch(() => {});
          }
        }}
        onClassroomsChanged={async () => {
          if (user) await refreshClassrooms(user, false);
        }}
      />
    );
  }

  // Logged-in student sees ONLY their own member record; owner previewing student view can pick any student
  const currentStudent = isClassroomOwner
    ? students.find((s) => s.id === currentStudentId) || students[0] || null
    : students.find((s) => s.id === user.uid) || null;

  const effectiveRole: Role = isClassroomOwner && !studentView ? 'teacher' : 'student';

  // Template export helper
  const handleExportTemplate = (): ClassTemplateBundle => ({
    version: 1,
    exportedAt: new Date().toISOString(),
    kingdom: {
      name: kingdom.name,
      slogan: kingdom.slogan,
      notice: kingdom.notice,
      castleMaxExp: kingdom.castleMaxExp,
      kingType: kingdom.kingType,
      kingName: kingdom.kingName,
    },
    jobs: jobs.map(({ title, department, description, icon }) => ({ title, department, description, icon })),
    marketItems: marketItems.map(({ name, description, price, stock, category, icon }) => ({
      name,
      description,
      price,
      stock,
      category,
      icon,
    })),
    quests: quests.map(({ title, rewardGold, rewardXp, type }) => ({ title, rewardGold, rewardXp, type })),
    expeditions: expeditions.map(({ title, goalName, targetCount, rewardDesc }) => ({
      title,
      goalName,
      targetCount,
      rewardDesc,
    })),
    badges: badges.map(({ name, desc, icon }) => ({ name, desc, icon })),
    laws: laws.map(({ category, title, content, proposedBy }) => ({ category, title, content, proposedBy })),
  });

  return (
    <div
      className={`text-slate-900 flex flex-col font-sans ${
        activeTab === 'map' ? 'relative h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      <Header
        overlay={activeTab === 'map'}
        kingdom={kingdom}
        joinCode={joinCode}
        isClassroomOwner={isClassroomOwner}
        role={effectiveRole}
        setRole={(nextRole) => {
          // Going back to the teacher screen only happens through onRequireTeacherAuth
          if (effectiveRole !== 'teacher' || nextRole !== 'student') return;
          if (getTeacherPin()) setStudentView(true);
          else setTeacherAuthMode('setup');
        }}
        currentStudent={currentStudent}
        setCurrentStudentId={setCurrentStudentId}
        students={students}
        userDisplayName={user.displayName || user.email || '사용자'}
        onOpenTeacherModal={() => setIsTeacherModalOpen(true)}
        onRequireTeacherAuth={() => {
          if (!isClassroomOwner) return;
          if (effectiveRole === 'teacher') {
            setIsTeacherModalOpen(true);
          } else {
            setTeacherAuthMode('verify');
          }
        }}
        onSwitchClassroom={() => {
          hasManuallySwitchedRef.current = true;
          setActiveClassroomId(null);
          svc.setLastClassroomId(user.uid, '').catch(() => {});
          refreshClassrooms(user, false);
        }}
        onSignOut={() => signOut(auth)}
      />

      {/* Main Navigation Tabs */}
      <nav
        className={
          activeTab === 'map'
            ? 'absolute inset-x-0 bottom-3 md:bottom-4 z-30 flex justify-center px-3 pointer-events-none'
            : 'bg-white border-b-2 border-slate-200 sticky top-0 z-40'
        }
      >
        <div
          className={`flex overflow-x-auto no-scrollbar ${
            activeTab === 'map' ? 'pointer-events-auto max-w-full rounded-2xl bg-white px-2 shadow-md' : 'max-w-7xl mx-auto px-4'
          }`}
        >
          {[
            { id: 'map', label: '마을 광장', icon: TreeDeciduous },
            { id: 'dashboard', label: '우리 반 교실', icon: LayoutDashboard },
            { id: 'jobs', label: '1인 1역 역할', icon: Award },
            { id: 'economy', label: '저축 & 매점', icon: Coins },
            { id: 'laws', label: '학급 회의 & 규칙', icon: Scale },
            { id: 'quests', label: '오늘의 미션', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-2 px-4 pt-3 pb-2 font-display text-base whitespace-nowrap transition-colors border-b-4 ${
                  isActive
                    ? 'border-pink-500 text-pink-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Content Body */}
      {activeTab === 'map' && (
        <main className="flex-1 min-h-0 flex flex-col">
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center p-10 font-display text-xl">마을로 가는 중이에요</div>
            }
          >
            <VillagePlaza
              kingdom={kingdom}
              students={students}
              jobs={jobs}
              currentStudent={currentStudent}
              role={effectiveRole}
              onSelectZone={(zone) => {
                setActiveTab(zone);
                window.scrollTo(0, 0);
              }}
            />
          </Suspense>
        </main>
      )}

      {activeTab !== 'map' && (
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">

        {activeTab === 'dashboard' && (
          <KingdomDashboard
            kingdom={kingdom}
            chronicles={chronicles}
            expeditions={expeditions}
            students={students}
            role={effectiveRole}
            onUpdateKingdom={(updated) => svc.updateClassroomInfo(activeClassroomId, updated, joinCode)}
            onAddExpeditionProgress={(expId, amount) => {
              const exp = expeditions.find((e) => e.id === expId);
              if (exp) svc.adjustExpeditionProgress(activeClassroomId, exp, kingdom, amount);
            }}
            onAddExpedition={(exp) => svc.addExpedition(activeClassroomId, exp)}
            onUpdateExpedition={(expId, updated) => svc.updateExpedition(activeClassroomId, expId, updated)}
            onDeleteExpedition={(expId) => svc.deleteExpedition(activeClassroomId, expId)}
            onAddChronicle={(entry) => svc.addChronicle(activeClassroomId, entry)}
            onDeleteChronicle={(id) => svc.deleteChronicle(activeClassroomId, id)}
          />
        )}

        {activeTab === 'jobs' && (
          <JobsView
            jobs={jobs}
            badges={badges}
            students={students}
            currentStudent={currentStudent}
            role={effectiveRole}
            onApplyJob={(jobId, studentId) => {
              const job = jobs.find((j) => j.id === jobId);
              if (job) svc.applyForJob(activeClassroomId, job, isClassroomOwner ? studentId : user.uid);
            }}
            onAssignJob={(jobId, studentId) => svc.assignJob(activeClassroomId, jobId, studentId, students)}
            onAddJob={(job) => svc.addJob(activeClassroomId, job)}
            onUpdateJob={(jobId, updated) => svc.updateJob(activeClassroomId, jobId, updated)}
            onDeleteJob={(jobId) => svc.deleteJob(activeClassroomId, jobId, students)}
            onAddBadge={(studentId, badgeName) => {
              const student = students.find((s) => s.id === studentId);
              if (student) svc.addStudentBadge(activeClassroomId, student, badgeName);
            }}
            onRemoveBadge={(studentId, badgeName) => {
              const student = students.find((s) => s.id === studentId);
              if (student) svc.removeStudentBadge(activeClassroomId, student, badgeName);
            }}
          />
        )}

        {activeTab === 'economy' && (
          <EconomyView
            students={students}
            marketItems={marketItems}
            currentStudent={currentStudent}
            role={effectiveRole}
            onBuyItem={(itemId, studentId) => {
              const item = marketItems.find((m) => m.id === itemId);
              const student = students.find((s) => s.id === studentId);
              if (item && student) svc.buyMarketItem(activeClassroomId, item, student);
            }}
            onDeposit={(studentId, amount) => {
              const student = students.find((s) => s.id === studentId);
              if (student) svc.depositOrWithdraw(activeClassroomId, student, amount, 'deposit');
            }}
            onWithdraw={(studentId, amount) => {
              const student = students.find((s) => s.id === studentId);
              if (student) svc.depositOrWithdraw(activeClassroomId, student, amount, 'withdraw');
            }}
            onBulkPaySalary={(amount) => svc.bulkPayStudents(activeClassroomId, students, kingdom, amount, true)}
            onAddMarketItem={(item) => svc.addMarketItem(activeClassroomId, item)}
            onUpdateMarketItem={(itemId, updated) => svc.updateMarketItem(activeClassroomId, itemId, updated)}
            onDeleteMarketItem={(itemId) => svc.deleteMarketItem(activeClassroomId, itemId)}
          />
        )}

        {activeTab === 'laws' && (
          <LawsView
            laws={laws}
            petitions={petitions}
            role={effectiveRole}
            currentStudent={currentStudent}
            onVoteLaw={(lawId, isYes) => {
              const law = laws.find((l) => l.id === lawId);
              if (law) svc.voteLaw(activeClassroomId, law, user.uid, isYes);
            }}
            onAddLaw={(law) => svc.addLaw(activeClassroomId, user.uid, kingdom, law)}
            onDeleteLaw={(lawId) => svc.deleteLaw(activeClassroomId, lawId)}
            onAddPetition={(petition) => svc.addPetition(activeClassroomId, user.uid, petition)}
            onReplyPetition={(petitionId, response, markApproved) =>
              svc.replyPetition(activeClassroomId, petitionId, response, markApproved)
            }
            onDeletePetition={(petitionId) => svc.deletePetition(activeClassroomId, petitionId)}
          />
        )}

        {activeTab === 'quests' && (
          <QuestsView
            quests={quests}
            badges={badges}
            students={students}
            currentStudent={currentStudent}
            role={effectiveRole}
            onCompleteQuest={(questId, studentId) => {
              const quest = quests.find((q) => q.id === questId);
              const student = students.find((s) => s.id === studentId);
              if (quest && student) svc.completeQuest(activeClassroomId, quest, student, kingdom);
            }}
            onAddQuest={(q) => svc.addQuest(activeClassroomId, q)}
            onUpdateQuest={(questId, updated) => svc.updateQuest(activeClassroomId, questId, updated)}
            onDeleteQuest={(questId) => svc.deleteQuest(activeClassroomId, questId)}
            onResetQuestParticipants={(questId) =>
              svc.updateQuest(activeClassroomId, questId, { participants: [], completed: false })
            }
            onAddBadgeItem={(badge) => svc.addBadgeCatalogItem(activeClassroomId, badge)}
            onUpdateBadgeItem={(badgeId, updated) => svc.updateBadgeCatalogItem(activeClassroomId, badgeId, updated)}
            onDeleteBadgeItem={(badgeId) => svc.deleteBadgeCatalogItem(activeClassroomId, badgeId)}
          />
        )}
      </main>
      )}

      {/* Teacher Password Modal: set before first Student preview, verified when returning on shared PC */}
      {isClassroomOwner && teacherAuthMode && (
        <TeacherAuthModal
          mode={teacherAuthMode}
          onClose={() => setTeacherAuthMode(null)}
          onSuccess={() => {
            setTeacherAuthMode(null);
            if (teacherAuthMode === 'setup') {
              setStudentView(true);
            } else {
              setStudentView(false);
              setIsTeacherModalOpen(true);
            }
          }}
        />
      )}

      {/* Teacher Modal */}
      {isClassroomOwner && (
        <TeacherModal
          isOpen={isTeacherModalOpen && effectiveRole === 'teacher'}
          onClose={() => setIsTeacherModalOpen(false)}
          joinCode={joinCode}
          students={students}
          kingdom={kingdom}
          onUpdateKingdom={(updated) => svc.updateClassroomInfo(activeClassroomId, updated, joinCode)}
          onAddGoldToAll={(amount) => svc.bulkPayStudents(activeClassroomId, students, kingdom, amount, false)}
          onAddGoldToStudent={(studentId, amount) => {
            const student = students.find((s) => s.id === studentId);
            if (student) svc.adjustStudentGold(activeClassroomId, student, amount);
          }}
          onAddStudent={(name, nickname, studentNo) =>
            svc.addManualStudent(activeClassroomId, name, nickname, studentNo)
          }
          onDeleteStudent={(studentId) => svc.deleteMember(activeClassroomId, studentId, jobs)}
          onExportTemplate={handleExportTemplate}
          onImportTemplate={(bundle) =>
            svc.importTemplateToClassroom(
              activeClassroomId,
              user.uid,
              bundle,
              jobs,
              marketItems,
              quests,
              badges,
              expeditions,
              laws
            )
          }
          onStartNewClassKeepSettings={() =>
            svc.startNewClassKeepSettings(
              activeClassroomId,
              students,
              jobs,
              quests,
              expeditions,
              laws,
              petitions,
              chronicles
            )
          }
          onResetAll={() =>
            svc.resetClassroomToFactoryDefault(
              activeClassroomId,
              user.uid,
              students,
              jobs,
              marketItems,
              quests,
              badges,
              expeditions,
              laws,
              petitions,
              chronicles
            )
          }
        />
      )}
    </div>
  );
}
