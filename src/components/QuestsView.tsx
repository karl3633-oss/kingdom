import React, { useState } from 'react';
import { Quest, Student, Role, BadgeItem } from '../types';
import { Sparkles, Award, Plus, Pencil, Trash2, Check, X, RotateCcw } from 'lucide-react';

interface QuestsViewProps {
  quests: Quest[];
  badges: BadgeItem[];
  students: Student[];
  currentStudent: Student | null;
  role: Role;
  onCompleteQuest: (questId: string, studentId: string) => void;
  onAddQuest: (quest: Omit<Quest, 'id' | 'completed' | 'participants'>) => void;
  onUpdateQuest: (questId: string, updated: Partial<Quest>) => void;
  onDeleteQuest: (questId: string) => void;
  onResetQuestParticipants: (questId: string) => void;
  onAddBadgeItem: (badge: Omit<BadgeItem, 'id'>) => void;
  onUpdateBadgeItem: (badgeId: string, updated: Partial<BadgeItem>) => void;
  onDeleteBadgeItem: (badgeId: string) => void;
}

export const QuestsView: React.FC<QuestsViewProps> = ({
  quests,
  badges,
  currentStudent,
  role,
  onCompleteQuest,
  onAddQuest,
  onUpdateQuest,
  onDeleteQuest,
  onResetQuestParticipants,
  onAddBadgeItem,
  onUpdateBadgeItem,
  onDeleteBadgeItem,
}) => {
  // Add quest form
  const [showAddQuest, setShowAddQuest] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'daily' | 'weekly' | 'class'>('daily');
  const [newRewardGold, setNewRewardGold] = useState('50');
  const [newRewardXp, setNewRewardXp] = useState('20');

  // Edit quest
  const [editingQuestId, setEditingQuestId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editType, setEditType] = useState<'daily' | 'weekly' | 'class'>('daily');
  const [editRewardGold, setEditRewardGold] = useState('50');
  const [editRewardXp, setEditRewardXp] = useState('20');

  // Add badge catalog item
  const [showAddBadge, setShowAddBadge] = useState(false);
  const [newBadgeIcon, setNewBadgeIcon] = useState('🏅');
  const [newBadgeName, setNewBadgeName] = useState('');
  const [newBadgeDesc, setNewBadgeDesc] = useState('');

  // Edit badge catalog item
  const [editingBadgeId, setEditingBadgeId] = useState<string | null>(null);
  const [editBadgeIcon, setEditBadgeIcon] = useState('');
  const [editBadgeName, setEditBadgeName] = useState('');
  const [editBadgeDesc, setEditBadgeDesc] = useState('');

  const getTypeLabel = (type: Quest['type']) => {
    if (type === 'daily') return '오늘의 미션';
    if (type === 'weekly') return '주간 미션';
    return '특별·수행 미션';
  };

  const getTypeBadgeStyle = (type: Quest['type']) => {
    if (type === 'daily') return 'bg-blue-100 text-blue-700 border-blue-200';
    if (type === 'weekly') return 'bg-purple-100 text-purple-700 border-purple-200';
    return 'bg-amber-100 text-amber-800 border-amber-200';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 text-slate-900 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 text-xs font-black px-3 py-1 rounded-full border border-amber-200 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            일일·주간 학급 미션 및 칭찬 도감
          </div>
          <h2 className="text-2xl font-black text-slate-900">오늘의 미션 및 도전 과제</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            수행평가 목표, 친구 칭찬하기, 독서 기록 등 학급 미션을 수행하고 포인트와 학급 성장 점수를 모아보세요!
          </p>
        </div>
        {role === 'teacher' && (
          <button
            onClick={() => setShowAddQuest(!showAddQuest)}
            className="bg-purple-600 hover:bg-purple-500 text-white font-black text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> 새 미션 추가
          </button>
        )}
      </div>

      {/* Add Quest Form (Teacher Only) */}
      {role === 'teacher' && showAddQuest && (
        <div className="bg-white rounded-3xl p-5 border-2 border-amber-300 shadow-md space-y-3">
          <div className="text-sm font-black text-slate-900">새 학급 미션 설정 (선생님 전용)</div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as Quest['type'])}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:outline-none"
            >
              <option value="daily">오늘의 미션</option>
              <option value="weekly">주간 미션</option>
              <option value="class">특별·수행 미션</option>
            </select>
            <input
              type="text"
              placeholder="미션 내용 (예: 수행평가 90점 이상 맞기)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder="보상 포인트 (P)"
              value={newRewardGold}
              onChange={(e) => setNewRewardGold(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder="성장 점수 (점)"
              value={newRewardXp}
              onChange={(e) => setNewRewardXp(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowAddQuest(false)}
              className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-black"
            >
              취소
            </button>
            <button
              onClick={() => {
                if (!newTitle.trim()) return;
                onAddQuest({
                  title: newTitle.trim(),
                  type: newType,
                  rewardGold: Math.max(0, Number(newRewardGold) || 0),
                  rewardXp: Math.max(0, Number(newRewardXp) || 0),
                });
                setNewTitle('');
                setNewRewardGold('50');
                setNewRewardXp('20');
                setShowAddQuest(false);
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-xs"
            >
              미션 등록
            </button>
          </div>
        </div>
      )}

      {/* Missions Grid */}
      {quests.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border-2 border-dashed border-purple-200 text-center text-xs text-purple-400 font-bold">
          등록된 미션이 없습니다. 선생님 화면에서 새 미션을 추가해보세요!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quests.map((q) => {
            const isCompletedByMe = Boolean(currentStudent && q.participants.includes(currentStudent.id));
            const isEditing = editingQuestId === q.id;

            if (isEditing && role === 'teacher') {
              return (
                <div key={q.id} className="bg-amber-50/70 rounded-3xl p-5 border-2 border-amber-300 shadow-md space-y-3">
                  <div className="text-xs font-black text-amber-900">미션 수정</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={editType}
                      onChange={(e) => setEditType(e.target.value as Quest['type'])}
                      className="bg-white border border-amber-200 rounded-xl px-2.5 py-2 text-xs font-black text-slate-900"
                    >
                      <option value="daily">오늘의 미션</option>
                      <option value="weekly">주간 미션</option>
                      <option value="class">특별·수행 미션</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={editRewardGold}
                      onChange={(e) => setEditRewardGold(e.target.value)}
                      placeholder="보상 P"
                      className="bg-white border border-amber-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900"
                    />
                    <input
                      type="number"
                      min={0}
                      value={editRewardXp}
                      onChange={(e) => setEditRewardXp(e.target.value)}
                      placeholder="성장 점수"
                      className="bg-white border border-amber-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingQuestId(null)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-black flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> 취소
                    </button>
                    <button
                      onClick={() => {
                        if (!editTitle.trim()) return;
                        onUpdateQuest(q.id, {
                          title: editTitle.trim(),
                          type: editType,
                          rewardGold: Math.max(0, Number(editRewardGold) || 0),
                          rewardXp: Math.max(0, Number(editRewardXp) || 0),
                        });
                        setEditingQuestId(null);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> 저장
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={q.id} className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <span className={`text-xs px-3 py-1 rounded-full font-black border ${getTypeBadgeStyle(q.type)}`}>
                      {getTypeLabel(q.type)}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 text-xs text-pink-600 font-black">
                        <span>🎁 +{q.rewardGold} P</span>
                        <span>✨ +{q.rewardXp} 점</span>
                      </div>
                      {role === 'teacher' && (
                        <div className="flex items-center gap-1 ml-1">
                          <button
                            onClick={() => {
                              setEditingQuestId(q.id);
                              setEditTitle(q.title);
                              setEditType(q.type);
                              setEditRewardGold(String(q.rewardGold));
                              setEditRewardXp(String(q.rewardXp));
                            }}
                            className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700"
                            title="미션 수정"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteQuest(q.id)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500"
                            title="미션 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <h3 className="font-black text-lg text-purple-900 mb-2">{q.title}</h3>
                  <p className="text-xs text-purple-600 mb-4 font-bold">
                    완료한 학생 수: <strong className="text-pink-600">{q.participants.length}명</strong>
                  </p>
                </div>

                <div className="pt-3 border-t border-purple-100 flex items-center justify-between">
                  <span className="text-xs text-purple-500 font-bold">
                    {isCompletedByMe ? '✅ 미션 완료!' : '참여 가능'}
                  </span>

                  {role === 'student' && currentStudent && (
                    <button
                      onClick={() => onCompleteQuest(q.id, currentStudent.id)}
                      disabled={isCompletedByMe}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition shadow ${
                        isCompletedByMe
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-300 cursor-default'
                          : 'bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-400 hover:to-purple-500'
                      }`}
                    >
                      {isCompletedByMe ? '완료됨' : '미션 완료 인증'}
                    </button>
                  )}

                  {role === 'teacher' && (
                    <button
                      onClick={() => onResetQuestParticipants(q.id)}
                      disabled={q.participants.length === 0}
                      className="text-xs bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-black px-3 py-1.5 rounded-xl flex items-center gap-1 transition"
                      title="오늘/이번 주 완료 기록만 초기화"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> 참여 기록 초기화
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Achievement Badges Showcase */}
      <div className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2">
            <Award className="w-6 h-6 text-pink-500" />
            <h3 className="font-black text-lg text-purple-900">우리 반 칭찬 배지 도감</h3>
          </div>
          {role === 'teacher' && (
            <button
              onClick={() => setShowAddBadge(!showAddBadge)}
              className="bg-purple-600 hover:bg-purple-500 text-white font-black text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" /> 배지 추가
            </button>
          )}
        </div>

        {role === 'teacher' && showAddBadge && (
          <div className="mb-5 p-4 rounded-2xl bg-amber-50/70 border border-amber-200 grid grid-cols-1 md:grid-cols-4 gap-2">
            <input
              type="text"
              placeholder="아이콘 이모지 (예: 🏅)"
              value={newBadgeIcon}
              onChange={(e) => setNewBadgeIcon(e.target.value)}
              className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <input
              type="text"
              placeholder="배지 이름 (예: 수행평가 만점왕)"
              value={newBadgeName}
              onChange={(e) => setNewBadgeName(e.target.value)}
              className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <input
              type="text"
              placeholder="획득 기준 (예: 수행평가 90점 이상)"
              value={newBadgeDesc}
              onChange={(e) => setNewBadgeDesc(e.target.value)}
              className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <button
              onClick={() => {
                if (!newBadgeName.trim()) return;
                onAddBadgeItem({
                  icon: newBadgeIcon.trim() || '🏅',
                  name: newBadgeName.trim(),
                  desc: newBadgeDesc.trim() || '우수 활동 칭찬 배지',
                });
                setNewBadgeIcon('🏅');
                setNewBadgeName('');
                setNewBadgeDesc('');
                setShowAddBadge(false);
              }}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs py-2 rounded-xl shadow-xs"
            >
              도감에 추가
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          {badges.map((badge) => {
            const isEditing = editingBadgeId === badge.id;
            if (isEditing && role === 'teacher') {
              return (
                <div key={badge.id} className="bg-amber-50 p-3 rounded-2xl border border-amber-300 space-y-1.5">
                  <input
                    type="text"
                    value={editBadgeIcon}
                    onChange={(e) => setEditBadgeIcon(e.target.value)}
                    className="w-full bg-white border border-amber-200 rounded-lg px-2 py-1 text-xs text-center font-bold"
                  />
                  <input
                    type="text"
                    value={editBadgeName}
                    onChange={(e) => setEditBadgeName(e.target.value)}
                    className="w-full bg-white border border-amber-200 rounded-lg px-2 py-1 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={editBadgeDesc}
                    onChange={(e) => setEditBadgeDesc(e.target.value)}
                    className="w-full bg-white border border-amber-200 rounded-lg px-2 py-1 text-[11px]"
                  />
                  <div className="flex justify-center gap-1 pt-1">
                    <button
                      onClick={() => setEditingBadgeId(null)}
                      className="px-2 py-1 rounded bg-white border border-slate-200 text-[10px] font-black"
                    >
                      취소
                    </button>
                    <button
                      onClick={() => {
                        if (!editBadgeName.trim()) return;
                        onUpdateBadgeItem(badge.id, {
                          icon: editBadgeIcon.trim() || '🏅',
                          name: editBadgeName.trim(),
                          desc: editBadgeDesc.trim(),
                        });
                        setEditingBadgeId(null);
                      }}
                      className="px-2 py-1 rounded bg-emerald-500 text-white text-[10px] font-black"
                    >
                      저장
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={badge.id} className="bg-purple-50/70 p-4 rounded-2xl border border-purple-100 text-center space-y-2 shadow-sm relative group">
                {role === 'teacher' && (
                  <div className="absolute top-1.5 right-1.5 flex gap-1">
                    <button
                      onClick={() => {
                        setEditingBadgeId(badge.id);
                        setEditBadgeIcon(badge.icon);
                        setEditBadgeName(badge.name);
                        setEditBadgeDesc(badge.desc);
                      }}
                      className="p-1 rounded bg-white/90 hover:bg-purple-100 text-purple-600 shadow-xs"
                      title="배지 수정"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDeleteBadgeItem(badge.id)}
                      className="p-1 rounded bg-white/90 hover:bg-rose-100 text-rose-500 shadow-xs"
                      title="배지 삭제"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <div className="text-3xl my-1">{badge.icon}</div>
                <div className="font-black text-xs text-purple-900">{badge.name}</div>
                <p className="text-[10px] text-purple-600 font-medium">{badge.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
