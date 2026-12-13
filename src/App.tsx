/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
import {
  initialKingdomInfo,
  initialStudents,
  initialJobs,
  initialMarketItems,
  initialLaws,
  initialPetitions,
  initialQuests,
  initialBadges,
  initialChronicles,
  initialExpeditions,
} from './data/initialData';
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
  const [role, setRole] = useState<Role>('student');
  const [activeTab, setActiveTab] = useState<'map' | 'dashboard' | 'jobs' | 'economy' | 'laws' | 'quests'>('map');
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [isTeacherAuthOpen, setIsTeacherAuthOpen] = useState(false);

  // Persistent States (v3 school terminology)
  const [kingdom, setKingdom] = useState<KingdomInfo>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_info');
    return saved ? { ...initialKingdomInfo, ...JSON.parse(saved) } : initialKingdomInfo;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_students') || localStorage.getItem('class_kingdom_v2_students');
    return saved ? JSON.parse(saved) : initialStudents;
  });

  const [jobs, setJobs] = useState<Job[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_jobs');
    return saved ? JSON.parse(saved) : initialJobs;
  });

  const [marketItems, setMarketItems] = useState<MarketItem[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_market');
    return saved ? JSON.parse(saved) : initialMarketItems;
  });

  const [laws, setLaws] = useState<Law[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_laws') || localStorage.getItem('class_kingdom_v2_laws');
    return saved ? JSON.parse(saved) : initialLaws;
  });

  const [petitions, setPetitions] = useState<Petition[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_petitions') || localStorage.getItem('class_kingdom_v2_petitions');
    return saved ? JSON.parse(saved) : initialPetitions;
  });

  const [quests, setQuests] = useState<Quest[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_quests');
    return saved ? JSON.parse(saved) : initialQuests;
  });

  const [badges, setBadges] = useState<BadgeItem[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_badges');
    return saved ? JSON.parse(saved) : initialBadges;
  });

  const [chronicles, setChronicles] = useState<Chronicle[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_chronicles') || localStorage.getItem('class_kingdom_v2_chronicles');
    return saved ? JSON.parse(saved) : initialChronicles;
  });

  const [expeditions, setExpeditions] = useState<Expedition[]>(() => {
    const saved = localStorage.getItem('class_kingdom_v3_expeditions');
    return saved ? JSON.parse(saved) : initialExpeditions;
  });

  const [currentStudentId, setCurrentStudentId] = useState<string>(students[0]?.id || '');

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('class_kingdom_v3_info', JSON.stringify(kingdom));
    localStorage.setItem('class_kingdom_v3_students', JSON.stringify(students));
    localStorage.setItem('class_kingdom_v3_jobs', JSON.stringify(jobs));
    localStorage.setItem('class_kingdom_v3_market', JSON.stringify(marketItems));
    localStorage.setItem('class_kingdom_v3_laws', JSON.stringify(laws));
    localStorage.setItem('class_kingdom_v3_petitions', JSON.stringify(petitions));
    localStorage.setItem('class_kingdom_v3_quests', JSON.stringify(quests));
    localStorage.setItem('class_kingdom_v3_badges', JSON.stringify(badges));
    localStorage.setItem('class_kingdom_v3_chronicles', JSON.stringify(chronicles));
    localStorage.setItem('class_kingdom_v3_expeditions', JSON.stringify(expeditions));
  }, [kingdom, students, jobs, marketItems, laws, petitions, quests, badges, chronicles, expeditions]);

  const currentStudent = students.find((s) => s.id === currentStudentId) || students[0] || null;

  // Helper to add Class Growth Exp and check level up
  const addCastleExp = (amount: number) => {
    if (amount <= 0) return;
    setKingdom((prev) => {
      let newExp = prev.castleExp + amount;
      let newLevel = prev.castleLevel;
      let newMaxExp = prev.castleMaxExp;

      if (newExp >= newMaxExp && newLevel < 4) {
        newLevel += 1;
        newExp = newExp - newMaxExp;
        newMaxExp += 300;
      }
      return {
        ...prev,
        castleExp: newExp,
        castleLevel: newLevel,
        castleMaxExp: newMaxExp,
      };
    });
  };

  // --- Jobs (1인 1역) Handlers ---
  const handleApplyJob = (jobId: string, studentId: string) => {
    setJobs(jobs.map((j) => {
      if (j.id === jobId && !j.applicants.includes(studentId)) {
        return { ...j, applicants: [...j.applicants, studentId] };
      }
      return j;
    }));
  };

  const handleAssignJob = (jobId: string, studentId: string | null) => {
    setJobs(jobs.map((j) => (j.id === jobId ? { ...j, assignedStudentId: studentId } : j)));
    setStudents(students.map((s) => {
      if (studentId && s.id === studentId) return { ...s, jobId };
      if (s.jobId === jobId && s.id !== studentId) return { ...s, jobId: null };
      return s;
    }));
  };

  const handleAddJob = (newJob: Omit<Job, 'id' | 'assignedStudentId' | 'applicants'>) => {
    setJobs([...jobs, { ...newJob, id: 'j_' + Date.now(), assignedStudentId: null, applicants: [] }]);
  };

  const handleUpdateJob = (jobId: string, updated: Partial<Job>) => {
    setJobs(jobs.map((j) => (j.id === jobId ? { ...j, ...updated } : j)));
  };

  const handleDeleteJob = (jobId: string) => {
    setJobs(jobs.filter((j) => j.id !== jobId));
    setStudents(students.map((s) => (s.jobId === jobId ? { ...s, jobId: null } : s)));
  };

  const handleAddBadge = (studentId: string, badgeName: string) => {
    setStudents(students.map((s) => {
      if (s.id === studentId && !s.badges.includes(badgeName)) {
        return { ...s, badges: [...s.badges, badgeName] };
      }
      return s;
    }));
  };

  const handleRemoveBadge = (studentId: string, badgeName: string) => {
    setStudents(students.map((s) => {
      if (s.id === studentId) {
        return { ...s, badges: s.badges.filter((b) => b !== badgeName) };
      }
      return s;
    }));
  };

  // --- Economy (저축 & 매점) Handlers ---
  const handleBuyItem = (itemId: string, studentId: string) => {
    const item = marketItems.find((m) => m.id === itemId);
    const student = students.find((s) => s.id === studentId);
    if (!item || !student || student.gold < item.price || item.stock <= 0) return;

    setStudents(students.map((s) => (s.id === studentId ? { ...s, gold: s.gold - item.price } : s)));
    setMarketItems(marketItems.map((m) => (m.id === itemId ? { ...m, stock: m.stock - 1 } : m)));
  };

  const handleDeposit = (studentId: string, amount: number) => {
    const student = students.find((s) => s.id === studentId);
    if (!student || amount <= 0 || student.gold < amount) return;
    setStudents(students.map((s) => (s.id === studentId ? { ...s, gold: s.gold - amount, savings: s.savings + amount } : s)));
  };

  const handleWithdraw = (studentId: string, amount: number) => {
    const student = students.find((s) => s.id === studentId);
    if (!student || amount <= 0 || student.savings < amount) return;
    setStudents(students.map((s) => (s.id === studentId ? { ...s, gold: s.gold + amount, savings: s.savings - amount } : s)));
  };

  const handleBulkPaySalary = (amount: number) => {
    setStudents(students.map((s) => ({ ...s, gold: s.gold + amount })));
    setKingdom((prev) => ({ ...prev, treasuryGold: prev.treasuryGold + Math.floor(amount * students.length * 0.1) }));
    addCastleExp(50);
  };

  const handleAddMarketItem = (newItem: Omit<MarketItem, 'id'>) => {
    setMarketItems([...marketItems, { ...newItem, id: 'm_' + Date.now() }]);
  };

  const handleUpdateMarketItem = (itemId: string, updated: Partial<MarketItem>) => {
    setMarketItems(marketItems.map((m) => (m.id === itemId ? { ...m, ...updated } : m)));
  };

  const handleDeleteMarketItem = (itemId: string) => {
    setMarketItems(marketItems.filter((m) => m.id !== itemId));
  };

  // --- Laws & Petitions (학급 회의 & 규칙) Handlers ---
  const handleVoteLaw = (lawId: string, isYes: boolean) => {
    setLaws(laws.map((l) => {
      if (l.id === lawId) {
        return {
          ...l,
          votesYes: isYes ? l.votesYes + 1 : l.votesYes,
          votesNo: !isYes ? l.votesNo + 1 : l.votesNo,
        };
      }
      return l;
    }));
  };

  const handleAddLaw = (newLaw: Omit<Law, 'id' | 'votesYes' | 'votesNo' | 'status'>) => {
    setLaws([...laws, { ...newLaw, id: 'l_' + Date.now(), votesYes: 1, votesNo: 0, status: 'active' }]);
    addCastleExp(30);
  };

  const handleDeleteLaw = (lawId: string) => {
    setLaws(laws.filter((l) => l.id !== lawId));
  };

  const handleAddPetition = (newPetition: Omit<Petition, 'id' | 'status' | 'createdAt'>) => {
    const dateStr = new Date().toISOString().split('T')[0];
    setPetitions([...petitions, { ...newPetition, id: 'p_' + Date.now(), status: 'review', createdAt: dateStr }]);
  };

  const handleReplyPetition = (petitionId: string, response: string, markApproved: boolean) => {
    setPetitions(petitions.map((p) => (
      p.id === petitionId
        ? { ...p, response, status: markApproved ? 'approved' : p.status }
        : p
    )));
  };

  const handleDeletePetition = (petitionId: string) => {
    setPetitions(petitions.filter((p) => p.id !== petitionId));
  };

  // --- Quests & Badge Catalog (오늘의 미션 & 칭찬 도감) Handlers ---
  const handleCompleteQuest = (questId: string, studentId: string) => {
    const quest = quests.find((q) => q.id === questId);
    if (!quest || quest.participants.includes(studentId)) return;

    setQuests(quests.map((q) => (q.id === questId ? { ...q, participants: [...q.participants, studentId] } : q)));
    setStudents(students.map((s) => (
      s.id === studentId ? { ...s, gold: s.gold + quest.rewardGold, xp: s.xp + quest.rewardXp } : s
    )));
    addCastleExp(quest.rewardXp);
  };

  const handleAddQuest = (newQuest: Omit<Quest, 'id' | 'completed' | 'participants'>) => {
    setQuests([...quests, { ...newQuest, id: 'q_' + Date.now(), completed: false, participants: [] }]);
  };

  const handleUpdateQuest = (questId: string, updated: Partial<Quest>) => {
    setQuests(quests.map((q) => (q.id === questId ? { ...q, ...updated } : q)));
  };

  const handleDeleteQuest = (questId: string) => {
    setQuests(quests.filter((q) => q.id !== questId));
  };

  const handleResetQuestParticipants = (questId: string) => {
    setQuests(quests.map((q) => (q.id === questId ? { ...q, participants: [], completed: false } : q)));
  };

  const handleAddBadgeItem = (newBadge: Omit<BadgeItem, 'id'>) => {
    setBadges([...badges, { ...newBadge, id: 'b_' + Date.now() }]);
  };

  const handleUpdateBadgeItem = (badgeId: string, updated: Partial<BadgeItem>) => {
    setBadges(badges.map((b) => (b.id === badgeId ? { ...b, ...updated } : b)));
  };

  const handleDeleteBadgeItem = (badgeId: string) => {
    setBadges(badges.filter((b) => b.id !== badgeId));
  };

  // --- Expeditions (우리 반 공동 목표) & Chronicles (학급 일지) Handlers ---
  const handleAddExpeditionProgress = (expId: string, amount: number) => {
    setExpeditions(expeditions.map((e) => {
      if (e.id === expId) {
        const newCount = Math.max(0, Math.min(e.targetCount, e.currentCount + amount));
        return { ...e, currentCount: newCount, isCompleted: newCount >= e.targetCount };
      }
      return e;
    }));
    if (amount > 0) addCastleExp(40);
  };

  const handleAddExpedition = (newExp: Omit<Expedition, 'id' | 'currentCount' | 'isCompleted'>) => {
    setExpeditions([
      ...expeditions,
      { ...newExp, id: 'e_' + Date.now(), currentCount: 0, isCompleted: false },
    ]);
  };

  const handleUpdateExpedition = (expId: string, updated: Partial<Expedition>) => {
    setExpeditions(expeditions.map((e) => (e.id === expId ? { ...e, ...updated } : e)));
  };

  const handleDeleteExpedition = (expId: string) => {
    setExpeditions(expeditions.filter((e) => e.id !== expId));
  };

  const handleAddChronicle = (entry: Omit<Chronicle, 'id'>) => {
    setChronicles([{ ...entry, id: 'c_' + Date.now() }, ...chronicles]);
  };

  const handleDeleteChronicle = (id: string) => {
    setChronicles(chronicles.filter((c) => c.id !== id));
  };

  // --- Students & Points Handlers ---
  const handleAddGoldToAll = (amount: number) => {
    setStudents(students.map((s) => ({ ...s, gold: s.gold + amount })));
  };

  const handleAddGoldToStudent = (studentId: string, amount: number) => {
    setStudents(students.map((s) => (s.id === studentId ? { ...s, gold: s.gold + amount } : s)));
  };

  const handleAddStudent = (name: string, nickname: string, studentNo: number) => {
    const id = 's_' + Date.now();
    const newStudent: Student = {
      id,
      studentNo,
      name,
      nickname,
      gold: 0,
      savings: 0,
      jobId: null,
      badges: [],
      xp: 0,
    };
    setStudents([...students, newStudent]);
    if (!currentStudentId) setCurrentStudentId(id);
  };

  const handleDeleteStudent = (studentId: string) => {
    setStudents(students.filter((s) => s.id !== studentId));
    setJobs(jobs.map((j) => (j.assignedStudentId === studentId ? { ...j, assignedStudentId: null } : j)));
  };

  // --- Template Export / Import & New Class Reset ---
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

  const handleImportTemplate = (bundle: ClassTemplateBundle) => {
    const stamp = Date.now();
    setKingdom({
      ...initialKingdomInfo,
      name: bundle.kingdom.name || initialKingdomInfo.name,
      slogan: bundle.kingdom.slogan || initialKingdomInfo.slogan,
      notice: bundle.kingdom.notice || initialKingdomInfo.notice,
      castleMaxExp: Number(bundle.kingdom.castleMaxExp) || 300,
      kingType: bundle.kingdom.kingType || 'constitution',
      kingName: bundle.kingdom.kingName || initialKingdomInfo.kingName,
      castleLevel: 1,
      castleExp: 0,
      treasuryGold: 0,
    });
    if (Array.isArray(bundle.jobs)) {
      setJobs(
        bundle.jobs.map((j, idx) => ({
          id: `j_${stamp}_${idx}`,
          title: j.title,
          department: j.department || '학급자치부',
          description: j.description || '',
          icon: j.icon || 'Award',
          assignedStudentId: null,
          applicants: [],
        }))
      );
    }
    if (Array.isArray(bundle.marketItems)) {
      setMarketItems(
        bundle.marketItems.map((m, idx) => ({
          id: `m_${stamp}_${idx}`,
          name: m.name,
          description: m.description || '',
          price: Number(m.price) || 100,
          stock: Number(m.stock) || 5,
          category: m.category || 'privilege',
          icon: m.icon || 'Gift',
        }))
      );
    }
    if (Array.isArray(bundle.quests)) {
      setQuests(
        bundle.quests.map((q, idx) => ({
          id: `q_${stamp}_${idx}`,
          title: q.title,
          rewardGold: Number(q.rewardGold) || 50,
          rewardXp: Number(q.rewardXp) || 20,
          type: q.type || 'daily',
          completed: false,
          participants: [],
        }))
      );
    }
    if (Array.isArray(bundle.expeditions)) {
      setExpeditions(
        bundle.expeditions.map((e, idx) => ({
          id: `e_${stamp}_${idx}`,
          title: e.title,
          goalName: e.goalName || e.title,
          currentCount: 0,
          targetCount: Math.max(1, Number(e.targetCount) || 20),
          rewardDesc: e.rewardDesc || '학급 공동 보상',
          isCompleted: false,
        }))
      );
    }
    if (Array.isArray(bundle.badges)) {
      setBadges(
        bundle.badges.map((b, idx) => ({
          id: `b_${stamp}_${idx}`,
          name: b.name,
          desc: b.desc || '',
          icon: b.icon || '🏅',
        }))
      );
    }
    if (Array.isArray(bundle.laws)) {
      setLaws(
        bundle.laws.map((l, idx) => ({
          id: `l_${stamp}_${idx}`,
          category: l.category || 'rule',
          title: l.title,
          content: l.content || '',
          proposedBy: l.proposedBy || '담임선생님',
          votesYes: 0,
          votesNo: 0,
          status: 'active',
        }))
      );
    }
  };

  const handleStartNewClassKeepSettings = () => {
    setKingdom((prev) => ({
      ...prev,
      castleLevel: 1,
      castleExp: 0,
      treasuryGold: 0,
    }));
    setStudents([]);
    setJobs(jobs.map((j) => ({ ...j, assignedStudentId: null, applicants: [] })));
    setQuests(quests.map((q) => ({ ...q, completed: false, participants: [] })));
    setExpeditions(expeditions.map((e) => ({ ...e, currentCount: 0, isCompleted: false })));
    setLaws(laws.map((l) => ({ ...l, votesYes: 0, votesNo: 0 })));
    setPetitions([]);
    setChronicles([]);
    setCurrentStudentId('');
  };

  const handleResetAll = () => {
    setKingdom(initialKingdomInfo);
    setStudents(initialStudents);
    setJobs(initialJobs);
    setMarketItems(initialMarketItems);
    setLaws(initialLaws);
    setPetitions(initialPetitions);
    setQuests(initialQuests);
    setBadges(initialBadges);
    setChronicles(initialChronicles);
    setExpeditions(initialExpeditions);
    setCurrentStudentId('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-sky-50 text-purple-950 flex flex-col font-sans">
      <Header
        kingdom={kingdom}
        role={role}
        setRole={setRole}
        currentStudent={currentStudent}
        setCurrentStudentId={setCurrentStudentId}
        students={students}
        onOpenTeacherModal={() => setIsTeacherModalOpen(true)}
        onRequireTeacherAuth={() => setIsTeacherAuthOpen(true)}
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
            role={role}
            onUpdateKingdom={(updated) => setKingdom({ ...kingdom, ...updated })}
            onAddExpeditionProgress={handleAddExpeditionProgress}
            onAddExpedition={handleAddExpedition}
            onUpdateExpedition={handleUpdateExpedition}
            onDeleteExpedition={handleDeleteExpedition}
            onAddChronicle={handleAddChronicle}
            onDeleteChronicle={handleDeleteChronicle}
          />
        )}

        {activeTab === 'jobs' && (
          <JobsView
            jobs={jobs}
            badges={badges}
            students={students}
            currentStudent={currentStudent}
            role={role}
            onApplyJob={handleApplyJob}
            onAssignJob={handleAssignJob}
            onAddJob={handleAddJob}
            onUpdateJob={handleUpdateJob}
            onDeleteJob={handleDeleteJob}
            onAddBadge={handleAddBadge}
            onRemoveBadge={handleRemoveBadge}
          />
        )}

        {activeTab === 'economy' && (
          <EconomyView
            students={students}
            marketItems={marketItems}
            currentStudent={currentStudent}
            role={role}
            onBuyItem={handleBuyItem}
            onDeposit={handleDeposit}
            onWithdraw={handleWithdraw}
            onBulkPaySalary={handleBulkPaySalary}
            onAddMarketItem={handleAddMarketItem}
            onUpdateMarketItem={handleUpdateMarketItem}
            onDeleteMarketItem={handleDeleteMarketItem}
          />
        )}

        {activeTab === 'laws' && (
          <LawsView
            laws={laws}
            petitions={petitions}
            role={role}
            currentStudent={currentStudent}
            onVoteLaw={handleVoteLaw}
            onAddLaw={handleAddLaw}
            onDeleteLaw={handleDeleteLaw}
            onAddPetition={handleAddPetition}
            onReplyPetition={handleReplyPetition}
            onDeletePetition={handleDeletePetition}
          />
        )}

        {activeTab === 'quests' && (
          <QuestsView
            quests={quests}
            badges={badges}
            students={students}
            currentStudent={currentStudent}
            role={role}
            onCompleteQuest={handleCompleteQuest}
            onAddQuest={handleAddQuest}
            onUpdateQuest={handleUpdateQuest}
            onDeleteQuest={handleDeleteQuest}
            onResetQuestParticipants={handleResetQuestParticipants}
            onAddBadgeItem={handleAddBadgeItem}
            onUpdateBadgeItem={handleUpdateBadgeItem}
            onDeleteBadgeItem={handleDeleteBadgeItem}
          />
        )}
      </main>

      {/* Teacher Password Auth Modal */}
      <TeacherAuthModal
        isOpen={isTeacherAuthOpen}
        onClose={() => setIsTeacherAuthOpen(false)}
        onSuccess={() => {
          setIsTeacherAuthOpen(false);
          setRole('teacher');
          setIsTeacherModalOpen(true);
        }}
      />

      {/* Teacher Modal */}
      <TeacherModal
        isOpen={isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        students={students}
        kingdom={kingdom}
        onUpdateKingdom={(updated) => setKingdom({ ...kingdom, ...updated })}
        onAddGoldToAll={handleAddGoldToAll}
        onAddGoldToStudent={handleAddGoldToStudent}
        onAddStudent={handleAddStudent}
        onDeleteStudent={handleDeleteStudent}
        onExportTemplate={handleExportTemplate}
        onImportTemplate={handleImportTemplate}
        onStartNewClassKeepSettings={handleStartNewClassKeepSettings}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
