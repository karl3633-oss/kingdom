/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { KingdomMapView } from './components/KingdomMapView';
import { KingdomDashboard } from './components/KingdomDashboard';
import { JobsView } from './components/JobsView';
import { EconomyView } from './components/EconomyView';
import { LawsView } from './components/LawsView';
import { QuestsView } from './components/QuestsView';
import { TeacherModal } from './components/TeacherModal';
import { TeacherAuthModal } from './components/TeacherAuthModal';
import { Award, Coins, Scale, Sparkles, LayoutDashboard, Compass } from 'lucide-react';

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
  const [role, setRole] = useState<Role>('student');
  const [activeTab, setActiveTab] = useState<'map' | 'dashboard' | 'jobs' | 'economy' | 'laws' | 'quests'>('map');
  const [currentStudentId, setCurrentStudentId] = useState<string>('');
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [isTeacherAuthOpen, setIsTeacherAuthOpen] = useState(false);

  const isClassroomOwner = Boolean(user && ownerId && user.uid === ownerId);
  const hasManuallySwitchedRef = useRef(false);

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
          setRole(matched.isOwner ? 'teacher' : 'student');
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
        setRole('student');
      }
    });
    return unsub;
  }, [refreshClassrooms]);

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
          // Default to teacher mode for owner on entry; students locked to student mode
          if (clsOwnerId !== uid) {
            setRole('student');
          }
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
          const selected = classrooms.find((c) => c.id === cid);
          setRole(selected?.isOwner ? 'teacher' : 'student');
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

  const effectiveRole: Role = isClassroomOwner ? role : 'student';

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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-sky-50 text-purple-950 flex flex-col font-sans">
      <Header
        kingdom={kingdom}
        joinCode={joinCode}
        isClassroomOwner={isClassroomOwner}
        role={effectiveRole}
        setRole={(nextRole) => {
          if (isClassroomOwner) setRole(nextRole);
        }}
        currentStudent={currentStudent}
        setCurrentStudentId={setCurrentStudentId}
        students={students}
        userDisplayName={user.displayName || user.email || '사용자'}
        onOpenTeacherModal={() => setIsTeacherModalOpen(true)}
        onRequireTeacherAuth={() => {
          if (!isClassroomOwner) return;
          if (role === 'teacher') {
            setIsTeacherModalOpen(true);
          } else {
            setIsTeacherAuthOpen(true);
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
      <nav className="bg-white/85 backdrop-blur-md border-b border-purple-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto no-scrollbar">
          {[
            { id: 'map', label: '학교 전체 맵', icon: Compass },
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
                className={`flex items-center gap-2 px-5 py-3.5 text-xs font-black whitespace-nowrap transition border-b-4 ${
                  isActive
                    ? 'border-amber-500 text-amber-700 bg-amber-50/80 shadow-inner'
                    : 'border-transparent text-purple-700 hover:text-purple-950 hover:bg-purple-100/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-500' : 'text-purple-500'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {activeTab === 'map' && (
          <KingdomMapView
            kingdom={kingdom}
            students={students}
            onSelectZone={(zone) => setActiveTab(zone)}
          />
        )}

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

      {/* Teacher Password Auth Modal (for owner returning from Student preview on shared PC) */}
      {isClassroomOwner && (
        <TeacherAuthModal
          isOpen={isTeacherAuthOpen}
          onClose={() => setIsTeacherAuthOpen(false)}
          onSuccess={() => {
            setIsTeacherAuthOpen(false);
            setRole('teacher');
            setIsTeacherModalOpen(true);
          }}
        />
      )}

      {/* Teacher Modal */}
      {isClassroomOwner && (
        <TeacherModal
          isOpen={isTeacherModalOpen}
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
