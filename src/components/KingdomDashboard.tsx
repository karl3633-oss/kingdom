import React, { useState } from 'react';
import { KingdomInfo, Chronicle, Expedition, Student, Role } from '../types';
import { Crown, Castle, Sparkles, BookOpen, Flame, Plus, Pencil, Trash2, Check, X } from 'lucide-react';

interface KingdomDashboardProps {
  kingdom: KingdomInfo;
  chronicles: Chronicle[];
  expeditions: Expedition[];
  students: Student[];
  role: Role;
  onUpdateKingdom: (updated: Partial<KingdomInfo>) => void;
  onAddExpeditionProgress: (expId: string, amount: number) => void;
  onAddExpedition: (exp: Omit<Expedition, 'id' | 'currentCount' | 'isCompleted'>) => void;
  onUpdateExpedition: (expId: string, updated: Partial<Expedition>) => void;
  onDeleteExpedition: (expId: string) => void;
  onAddChronicle: (entry: Omit<Chronicle, 'id'>) => void;
  onDeleteChronicle: (id: string) => void;
}

export const KingdomDashboard: React.FC<KingdomDashboardProps> = ({
  kingdom,
  chronicles,
  expeditions,
  students,
  role,
  onUpdateKingdom,
  onAddExpeditionProgress,
  onAddExpedition,
  onUpdateExpedition,
  onDeleteExpedition,
  onAddChronicle,
  onDeleteChronicle,
}) => {
  const castleStages = [
    { level: 1, name: '새싹 교실', desc: '새 학기를 힘차게 시작하는 우리 반', icon: '🌱', minExp: 0 },
    { level: 2, name: '성장 교실', desc: '역할과 규칙이 자리 잡은 활기찬 교실', icon: '🏫', minExp: 300 },
    { level: 3, name: '우수 교실', desc: '배려와 협동이 빛나는 모범 학급', icon: '🏆', minExp: 800 },
    { level: 4, name: '최우수 학급', desc: '모두가 함께 만들어낸 최고의 우리 반', icon: '🌟', minExp: 1500 },
  ];

  // Notice editor state
  const [editingNotice, setEditingNotice] = useState(false);
  const [noticeDraft, setNoticeDraft] = useState(kingdom.notice || '');
  const [noticeAuthorDraft, setNoticeAuthorDraft] = useState(kingdom.kingName || '');

  // New goal form state
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalDesc, setNewGoalDesc] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('20');
  const [newGoalReward, setNewGoalReward] = useState('');

  // Edit goal state
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editGoalTitle, setEditGoalTitle] = useState('');
  const [editGoalDesc, setEditGoalDesc] = useState('');
  const [editGoalCurrent, setEditGoalCurrent] = useState('0');
  const [editGoalTarget, setEditGoalTarget] = useState('20');
  const [editGoalReward, setEditGoalReward] = useState('');

  // New chronicle form state
  const [showAddChronicle, setShowAddChronicle] = useState(false);
  const [newChapter, setNewChapter] = useState('');
  const [newChronicleTitle, setNewChronicleTitle] = useState('');
  const [newChronicleDesc, setNewChronicleDesc] = useState('');
  const [newChronicleDate, setNewChronicleDate] = useState(() => new Date().toISOString().split('T')[0]);

  const totalStudentGold = students.reduce((acc, s) => acc + s.gold + s.savings, 0);
  const noticeText =
    kingdom.notice ||
    '우리 반 친구들, 이번 주 목표를 확인하고 서로 배려하며 즐거운 학교 생활을 만들어가요!';

  const startEditGoal = (exp: Expedition) => {
    setEditingGoalId(exp.id);
    setEditGoalTitle(exp.title);
    setEditGoalDesc(exp.goalName);
    setEditGoalCurrent(String(exp.currentCount));
    setEditGoalTarget(String(exp.targetCount));
    setEditGoalReward(exp.rewardDesc);
  };

  const saveEditGoal = (expId: string) => {
    const target = Math.max(1, Number(editGoalTarget) || 1);
    const current = Math.max(0, Math.min(target, Number(editGoalCurrent) || 0));
    if (!editGoalTitle.trim()) return;
    onUpdateExpedition(expId, {
      title: editGoalTitle.trim(),
      goalName: editGoalDesc.trim() || editGoalTitle.trim(),
      currentCount: current,
      targetCount: target,
      rewardDesc: editGoalReward.trim() || '학급 공동 보상',
      isCompleted: current >= target,
    });
    setEditingGoalId(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Hero Banner with Class Growth Progress */}
      <div className="relative rounded-3xl overflow-hidden shadow-sm border border-slate-200 bg-white text-slate-900 p-6 md:p-8">
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-4">
            <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-amber-700 text-xs font-black tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              우리 반 공동 성장 현황
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900">
              {kingdom.name} 성장 단계
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl font-medium">
              개인 경쟁이 아닌, 우리 반 모두의 협동과 칭찬 누적으로 학급 단계가 올라갑니다!
              독서와 학급 미션을 완료하여 성장 점수를 모아보세요.
            </p>

            {/* Progress Bar */}
            <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="flex justify-between items-center text-xs font-black">
                <span className="text-slate-700 flex items-center gap-1.5">
                  <Castle className="w-4 h-4 text-amber-500" />
                  현재 단계: {castleStages[kingdom.castleLevel - 1]?.name || '새싹 교실'}
                </span>
                <span className="text-amber-600">
                  {kingdom.castleExp} / {kingdom.castleMaxExp} 점 ({Math.floor((kingdom.castleExp / kingdom.castleMaxExp) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden p-0.5">
                <div
                  className="bg-gradient-to-r from-amber-400 to-yellow-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (kingdom.castleExp / kingdom.castleMaxExp) * 100)}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Class Stage Showcase Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 text-center shadow-sm flex flex-col items-center justify-center relative text-slate-900">
            <div className="absolute -top-3 bg-amber-400 text-slate-950 text-xs font-black px-3 py-0.5 rounded-full shadow-xs">
              {kingdom.castleLevel}단계
            </div>
            <div className="text-6xl my-3">
              {castleStages[kingdom.castleLevel - 1]?.icon || '🌱'}
            </div>
            <div className="text-lg font-black text-slate-900">
              {castleStages[kingdom.castleLevel - 1]?.name}
            </div>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              {castleStages[kingdom.castleLevel - 1]?.desc}
            </p>
          </div>
        </div>
      </div>

      {/* Grid: Class Notice & Active Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Notice Banner */}
        <div className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Crown className="w-6 h-6 text-pink-500" />
                <h3 className="font-black text-lg text-purple-900">오늘의 학급 알림장</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs bg-pink-100 text-pink-700 px-2.5 py-1 rounded-full font-black">
                  {kingdom.kingType === 'constitution' ? '학급 자치' : '담임 공지'}
                </span>
                {role === 'teacher' && !editingNotice && (
                  <button
                    onClick={() => {
                      setNoticeDraft(noticeText);
                      setNoticeAuthorDraft(kingdom.kingName);
                      setEditingNotice(true);
                    }}
                    className="p-1.5 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-700 transition"
                    title="알림장 수정"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {editingNotice && role === 'teacher' ? (
              <div className="bg-purple-50/80 p-4 rounded-2xl border border-purple-200 space-y-2.5">
                <textarea
                  value={noticeDraft}
                  onChange={(e) => setNoticeDraft(e.target.value)}
                  rows={3}
                  placeholder="오늘 학생들에게 전할 알림장 내용을 입력하세요."
                  className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-950 font-bold focus:outline-none resize-none"
                />
                <input
                  type="text"
                  value={noticeAuthorDraft}
                  onChange={(e) => setNoticeAuthorDraft(e.target.value)}
                  placeholder="작성자 표기 (예: 담임선생님, 5학년 2반 자치회)"
                  className="w-full bg-white border border-purple-200 rounded-xl px-3 py-1.5 text-xs text-purple-950 font-bold focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setEditingNotice(false)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-purple-200 text-purple-700 text-xs font-black"
                  >
                    취소
                  </button>
                  <button
                    onClick={() => {
                      onUpdateKingdom({
                        notice: noticeDraft.trim() || noticeText,
                        kingName: noticeAuthorDraft.trim() || kingdom.kingName,
                      });
                      setEditingNotice(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> 저장
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-purple-50/80 p-4 rounded-2xl border border-purple-100 shadow-sm space-y-2">
                <p className="text-sm font-bold text-purple-950 leading-relaxed whitespace-pre-line">
                  "{noticeText}"
                </p>
                <div className="text-xs text-purple-600 font-extrabold text-right">
                  - {kingdom.kingName} -
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-purple-100 grid grid-cols-2 gap-4 text-center">
            <div className="bg-purple-50 p-3 rounded-2xl border border-purple-100">
              <div className="text-xs text-purple-600 font-black">전체 학생 수</div>
              <div className="text-xl font-black text-purple-950">{students.length}명</div>
            </div>
            <div className="bg-pink-50 p-3 rounded-2xl border border-pink-100">
              <div className="text-xs text-pink-600 font-black">학급 총 포인트</div>
              <div className="text-xl font-black text-purple-950">{totalStudentGold} P</div>
            </div>
          </div>
        </div>

        {/* Class Projects (학급 공동 목표) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Flame className="w-6 h-6 text-orange-500" />
                <h3 className="font-black text-lg text-purple-900">우리 반 공동 목표 (학급 챌린지)</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-orange-100 text-orange-700 px-3 py-1 rounded-full font-black">
                  총 {expeditions.length}개 목표
                </span>
                {role === 'teacher' && (
                  <button
                    onClick={() => setShowAddGoal(!showAddGoal)}
                    className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-1 shadow-xs transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> 목표 추가
                  </button>
                )}
              </div>
            </div>

            {/* Add New Goal Form (Teacher Only) */}
            {role === 'teacher' && showAddGoal && (
              <div className="mb-4 p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                <div className="text-xs font-black text-amber-900">새 학급 공동 목표 만들기 (선생님 설정)</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="목표 제목 (예: 수행평가 90점 이상 도전)"
                    value={newGoalTitle}
                    onChange={(e) => setNewGoalTitle(e.target.value)}
                    className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="세부 기준 (예: 수행평가 90점 이상 20명 달성)"
                    value={newGoalDesc}
                    onChange={(e) => setNewGoalDesc(e.target.value)}
                    className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="목표 수치 (예: 20, 90, 100)"
                    value={newGoalTarget}
                    onChange={(e) => setNewGoalTarget(e.target.value)}
                    className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="달성 보상 (예: 간식 파티 + 전원 200 P)"
                    value={newGoalReward}
                    onChange={(e) => setNewGoalReward(e.target.value)}
                    className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setShowAddGoal(false)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-black"
                  >
                    취소
                  </button>
                  <button
                    onClick={() => {
                      if (!newGoalTitle.trim()) return;
                      onAddExpedition({
                        title: newGoalTitle.trim(),
                        goalName: newGoalDesc.trim() || newGoalTitle.trim(),
                        targetCount: Math.max(1, Number(newGoalTarget) || 10),
                        rewardDesc: newGoalReward.trim() || '학급 공동 보상',
                      });
                      setNewGoalTitle('');
                      setNewGoalDesc('');
                      setNewGoalTarget('20');
                      setNewGoalReward('');
                      setShowAddGoal(false);
                    }}
                    className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-xs"
                  >
                    목표 등록
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {expeditions.length === 0 && (
                <div className="text-center py-8 text-xs text-purple-400 font-medium bg-purple-50/40 rounded-2xl border border-dashed border-purple-200">
                  등록된 공동 목표가 없습니다. 선생님 화면에서 우리 반만의 목표를 추가해보세요!
                </div>
              )}

              {expeditions.map((exp) => {
                const percent = Math.min(100, Math.floor((exp.currentCount / Math.max(1, exp.targetCount)) * 100));
                const isEditing = editingGoalId === exp.id;

                if (isEditing && role === 'teacher') {
                  return (
                    <div key={exp.id} className="bg-amber-50/60 p-4 rounded-2xl border border-amber-300 space-y-2.5">
                      <div className="text-xs font-black text-amber-900">목표 내용 수정</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editGoalTitle}
                          onChange={(e) => setEditGoalTitle(e.target.value)}
                          placeholder="목표 제목"
                          className="bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                        <input
                          type="text"
                          value={editGoalDesc}
                          onChange={(e) => setEditGoalDesc(e.target.value)}
                          placeholder="세부 기준"
                          className="bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                        <div className="flex items-center gap-2">
                          <label className="text-[11px] font-black text-slate-600 whitespace-nowrap">현재:</label>
                          <input
                            type="number"
                            min={0}
                            value={editGoalCurrent}
                            onChange={(e) => setEditGoalCurrent(e.target.value)}
                            className="w-full bg-white border border-amber-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900"
                          />
                          <label className="text-[11px] font-black text-slate-600 whitespace-nowrap">목표:</label>
                          <input
                            type="number"
                            min={1}
                            value={editGoalTarget}
                            onChange={(e) => setEditGoalTarget(e.target.value)}
                            className="w-full bg-white border border-amber-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900"
                          />
                        </div>
                        <input
                          type="text"
                          value={editGoalReward}
                          onChange={(e) => setEditGoalReward(e.target.value)}
                          placeholder="달성 보상"
                          className="bg-white border border-amber-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingGoalId(null)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-black flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> 취소
                        </button>
                        <button
                          onClick={() => saveEditGoal(exp.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> 저장
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={exp.id} className="bg-purple-50/60 p-4 rounded-2xl border border-purple-100 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-purple-600 font-black">{exp.title}</div>
                        <div className="text-sm font-black text-purple-950">{exp.goalName}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-pink-100 text-pink-700 px-2.5 py-1 rounded-xl font-black border border-pink-200">
                          달성 보상: {exp.rewardDesc}
                        </span>
                        {role === 'teacher' && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => startEditGoal(exp)}
                              className="p-1.5 rounded-lg bg-white hover:bg-purple-100 border border-purple-200 text-purple-700 transition"
                              title="목표 수정"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteExpedition(exp.id)}
                              className="p-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-500 transition"
                              title="목표 삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-purple-700 font-bold">
                        <span>달성 현황: {exp.currentCount} / {exp.targetCount}</span>
                        <span className="text-pink-600 font-black">{exp.isCompleted ? '달성 완료! 🎉' : `${percent}%`}</span>
                      </div>
                      <div className="w-full bg-purple-200 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-orange-400 to-pink-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                    </div>

                    {role === 'teacher' && (
                      <div className="flex flex-wrap justify-end gap-1.5 pt-1">
                        {exp.currentCount > 0 && (
                          <button
                            onClick={() => onAddExpeditionProgress(exp.id, -1)}
                            className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-black text-xs px-2.5 py-1 rounded-xl transition"
                          >
                            -1
                          </button>
                        )}
                        {!exp.isCompleted && (
                          <>
                            <button
                              onClick={() => onAddExpeditionProgress(exp.id, 1)}
                              className="bg-purple-500 hover:bg-purple-400 text-white font-black text-xs px-3 py-1 rounded-xl shadow-xs transition"
                            >
                              +1 올리기
                            </button>
                            <button
                              onClick={() => onAddExpeditionProgress(exp.id, 5)}
                              className="bg-pink-500 hover:bg-pink-400 text-white font-black text-xs px-3 py-1 rounded-xl shadow-xs transition"
                            >
                              +5 올리기
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Class Journal Timeline */}
      <div className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-purple-600" />
            <h3 className="font-black text-lg text-purple-900">우리 반 학급 일지 (추억 타임라인)</h3>
          </div>
          {role === 'teacher' && (
            <button
              onClick={() => setShowAddChronicle(!showAddChronicle)}
              className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-1 shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" /> 학급 일지 기록
            </button>
          )}
        </div>

        {role === 'teacher' && showAddChronicle && (
          <div className="mb-5 p-4 rounded-2xl bg-purple-50 border border-purple-200 space-y-2.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="구분 (예: 3월, 1학기, 현장체험)"
                value={newChapter}
                onChange={(e) => setNewChapter(e.target.value)}
                className="bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-bold text-purple-950 focus:outline-none"
              />
              <input
                type="text"
                placeholder="일지 제목 (예: 첫 체육대회 우승!)"
                value={newChronicleTitle}
                onChange={(e) => setNewChronicleTitle(e.target.value)}
                className="bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-bold text-purple-950 focus:outline-none"
              />
              <input
                type="date"
                value={newChronicleDate}
                onChange={(e) => setNewChronicleDate(e.target.value)}
                className="bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-bold text-purple-950 focus:outline-none"
              />
            </div>
            <textarea
              placeholder="우리 반의 소중한 추억이나 기록할 내용을 적어주세요."
              value={newChronicleDesc}
              onChange={(e) => setNewChronicleDesc(e.target.value)}
              rows={2}
              className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-bold text-purple-950 focus:outline-none resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAddChronicle(false)}
                className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-purple-700 text-xs font-black"
              >
                취소
              </button>
              <button
                onClick={() => {
                  if (!newChronicleTitle.trim()) return;
                  onAddChronicle({
                    chapter: newChapter.trim() || '학급 기록',
                    title: newChronicleTitle.trim(),
                    date: newChronicleDate,
                    description: newChronicleDesc.trim(),
                    icon: 'Star',
                  });
                  setNewChapter('');
                  setNewChronicleTitle('');
                  setNewChronicleDesc('');
                  setShowAddChronicle(false);
                }}
                className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black"
              >
                일지 저장
              </button>
            </div>
          </div>
        )}

        {chronicles.length === 0 ? (
          <div className="text-center py-8 text-xs text-purple-400 font-medium bg-purple-50/40 rounded-2xl border border-dashed border-purple-200">
            아직 기록된 학급 일지가 없습니다. 우리 반의 첫 이야기를 만들어 보세요!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {chronicles.map((c) => (
              <div key={c.id} className="bg-purple-50/70 p-5 rounded-2xl border border-purple-100 relative flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs bg-purple-200 text-purple-800 font-black px-2.5 py-0.5 rounded-md">
                      {c.chapter}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-purple-500 font-bold">{c.date}</span>
                      {role === 'teacher' && (
                        <button
                          onClick={() => onDeleteChronicle(c.id)}
                          className="text-rose-400 hover:text-rose-600 p-0.5 rounded"
                          title="일지 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <h4 className="font-black text-base text-purple-950 mb-1">{c.title}</h4>
                  <p className="text-xs text-purple-700 leading-relaxed font-medium">{c.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-purple-200 flex items-center justify-between text-xs text-purple-600 font-black">
                  <span>기록 완료</span>
                  <span>✨ 기록</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
