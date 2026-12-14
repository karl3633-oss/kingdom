import React, { useState } from 'react';
import { Law, Petition, Role, Student } from '../types';
import { Scale, MessageSquarePlus, ThumbsUp, ThumbsDown, Trash2, CheckCircle } from 'lucide-react';

interface LawsViewProps {
  laws: Law[];
  petitions: Petition[];
  role: Role;
  currentStudent: Student | null;
  onVoteLaw: (lawId: string, isYes: boolean) => void;
  onAddLaw: (law: Omit<Law, 'id' | 'votesYes' | 'votesNo' | 'status'>) => void;
  onDeleteLaw: (lawId: string) => void;
  onAddPetition: (petition: Omit<Petition, 'id' | 'status' | 'createdAt'>) => void;
  onReplyPetition: (petitionId: string, response: string, markApproved: boolean) => void;
  onDeletePetition: (petitionId: string) => void;
}

export const LawsView: React.FC<LawsViewProps> = ({
  laws,
  petitions,
  role,
  currentStudent,
  onVoteLaw,
  onAddLaw,
  onDeleteLaw,
  onAddPetition,
  onReplyPetition,
  onDeletePetition,
}) => {
  // New Law state
  const [newLawTitle, setNewLawTitle] = useState('');
  const [newLawContent, setNewLawContent] = useState('');
  const [newLawCategory, setNewLawCategory] = useState<'constitution' | 'rule' | 'custom'>('rule');

  // New Petition state
  const [newPetitionTitle, setNewPetitionTitle] = useState('');
  const [newPetitionContent, setNewPetitionContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Teacher reply drafts per petition
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 text-slate-900 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 text-xs font-black px-3 py-1 rounded-full border border-amber-200 mb-2">
            <Scale className="w-3.5 h-3.5" />
            학급 자치 규칙 및 학급 회의
          </div>
          <h2 className="text-2xl font-black text-slate-900">학급 규칙 및 학급 회의 투표</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            우리 반 규칙을 함께 정하고, 새로운 안건을 학급 회의 투표로 결정하며, 마음의 소리 건의함으로 불편사항을 해결합니다.
          </p>
        </div>
      </div>

      {/* Grid: Class Rules & Meeting Voting */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class Rules */}
        <div className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Scale className="w-6 h-6 text-pink-500" />
              <h3 className="font-black text-lg text-purple-900">우리 반 학급 규칙</h3>
            </div>
            <span className="text-xs bg-pink-100 text-pink-700 px-3 py-1 rounded-full font-black">
              총 {laws.length}개 규칙
            </span>
          </div>

          <div className="space-y-3">
            {laws.length === 0 && (
              <div className="text-center py-8 text-xs text-purple-600 font-medium bg-purple-50/40 rounded-2xl border border-dashed border-purple-200">
                아직 정해진 학급 규칙이 없습니다. 아래에서 우리 반의 첫 규칙을 제안해 보세요!
              </div>
            )}
            {laws.map((law) => {
              return (
                <div key={law.id} className="bg-purple-50/70 p-4 rounded-2xl border border-purple-100 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs bg-pink-100 text-pink-700 px-2.5 py-0.5 rounded-md font-black border border-pink-200">
                      {law.category === 'constitution' ? '핵심 약속' : law.category === 'rule' ? '생활 규칙' : '학급 문화'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-purple-500 font-bold">제안자: {law.proposedBy}</span>
                      {role === 'teacher' && (
                        <button
                          onClick={() => onDeleteLaw(law.id)}
                          className="p-1 rounded-lg bg-white hover:bg-rose-50 text-rose-500 border border-rose-200"
                          title="규칙 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-black text-base text-purple-950">{law.title}</h4>
                    <p className="text-xs text-purple-700 mt-1 leading-relaxed font-medium">{law.content}</p>
                  </div>

                  {/* Voting stats */}
                  <div className="flex items-center justify-between pt-2 border-t border-purple-200/60 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-emerald-600 font-black">찬성 {law.votesYes}표</span>
                      <span className="text-rose-600 font-black">반대 {law.votesNo}표</span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => onVoteLaw(law.id, true)}
                        className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-300 font-black flex items-center gap-1 transition shadow-xs"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" /> 찬성
                      </button>
                      <button
                        onClick={() => onVoteLaw(law.id, false)}
                        className="bg-rose-100 hover:bg-rose-200 text-rose-800 px-3 py-1.5 rounded-xl border border-rose-300 font-black flex items-center gap-1 transition shadow-xs"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" /> 반대
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Propose new rule */}
          <div className="bg-purple-50 p-4 rounded-2xl border border-purple-200 space-y-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-black text-purple-900">새 학급 규칙 제안하기</div>
              <select
                value={newLawCategory}
                onChange={(e) => setNewLawCategory(e.target.value as Law['category'])}
                className="bg-white border border-purple-200 rounded-xl px-2.5 py-1 text-xs font-black text-purple-900 focus:outline-none"
              >
                <option value="constitution">핵심 약속</option>
                <option value="rule">생활 규칙</option>
                <option value="custom">학급 문화</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="규칙 제목 (예: 쉬는 시간 복도에서 뛰지 않기)"
              value={newLawTitle}
              onChange={(e) => setNewLawTitle(e.target.value)}
              className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
            />
            <textarea
              placeholder="규칙 상세 내용 및 제안 이유"
              value={newLawContent}
              onChange={(e) => setNewLawContent(e.target.value)}
              className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none h-20 resize-none"
            />
            <button
              onClick={() => {
                if (newLawTitle.trim() && newLawContent.trim()) {
                  onAddLaw({
                    category: newLawCategory,
                    title: newLawTitle.trim(),
                    content: newLawContent.trim(),
                    proposedBy:
                      role === 'teacher'
                        ? '담임선생님'
                        : currentStudent
                        ? `${currentStudent.name} (${currentStudent.nickname})`
                        : '학생',
                  });
                  setNewLawTitle('');
                  setNewLawContent('');
                }
              }}
              className="w-full bg-pink-500 hover:bg-pink-400 text-white font-black text-xs py-2.5 rounded-xl shadow transition"
            >
              학급 회의 안건 올리기
            </button>
          </div>
        </div>

        {/* Suggestion Box (마음의 소리 건의함) */}
        <div className="bg-white rounded-3xl p-6 border-2 border-purple-200 shadow-xl text-purple-950 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-6 h-6 text-pink-500" />
                <h3 className="font-black text-lg text-purple-900">우리 반 마음의 소리 (건의함)</h3>
              </div>
              <span className="text-xs bg-pink-100 text-pink-700 px-3 py-1 rounded-full font-black">
                익명/실명 건의
              </span>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {petitions.length === 0 && (
                <div className="text-center py-8 text-xs text-purple-600 font-medium bg-purple-50/40 rounded-2xl border border-dashed border-purple-200">
                  아직 등록된 건의사항이 없습니다.
                </div>
              )}
              {petitions.map((p) => (
                <div key={p.id} className="bg-purple-50/70 p-4 rounded-2xl border border-purple-100 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs px-2.5 py-0.5 rounded-md font-black ${
                      p.status === 'approved' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-pink-100 text-pink-700 border border-pink-200'
                    }`}>
                      {p.status === 'approved' ? '해결 완료' : '검토 중'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-purple-500 font-bold">
                        작성자: {p.isAnonymous ? '익명 학생' : p.author} ({p.createdAt})
                      </span>
                      {role === 'teacher' && (
                        <button
                          onClick={() => onDeletePetition(p.id)}
                          className="p-1 rounded-lg bg-white hover:bg-rose-50 text-rose-500 border border-rose-200"
                          title="건의 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h4 className="font-black text-base text-purple-950">{p.title}</h4>
                  <p className="text-xs text-purple-700 leading-relaxed font-medium">{p.content}</p>

                  {p.response && (
                    <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 text-xs text-emerald-900 mt-2 font-medium">
                      <strong>선생님·자치회 답변:</strong> {p.response}
                    </div>
                  )}

                  {role === 'teacher' && (
                    <div className="pt-2 border-t border-purple-200/60 flex gap-2">
                      <input
                        type="text"
                        placeholder="선생님 답변을 입력하세요..."
                        value={replyDrafts[p.id] ?? p.response ?? ''}
                        onChange={(e) => setReplyDrafts({ ...replyDrafts, [p.id]: e.target.value })}
                        className="w-full bg-white border border-purple-200 rounded-xl px-3 py-1.5 text-xs font-bold text-purple-900 focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const text = (replyDrafts[p.id] ?? p.response ?? '').trim();
                          if (text) {
                            onReplyPetition(p.id, text, true);
                          }
                        }}
                        className="bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs px-3 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1 shadow-xs"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> 답변·완료
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* New Suggestion Form */}
          <div className="bg-purple-50 p-4 rounded-2xl border border-purple-200 space-y-3 mt-4">
            <div className="text-xs font-black text-purple-900">건의사항 작성하기</div>
            <input
              type="text"
              placeholder="건의 제목"
              value={newPetitionTitle}
              onChange={(e) => setNewPetitionTitle(e.target.value)}
              className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none"
            />
            <textarea
              placeholder="불편사항이나 학급 개선 아이디어를 남겨주세요."
              value={newPetitionContent}
              onChange={(e) => setNewPetitionContent(e.target.value)}
              className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-purple-900 font-black focus:outline-none h-20 resize-none"
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-purple-800 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded border-purple-300 bg-white text-pink-500 focus:ring-pink-400 w-4 h-4"
                />
                익명으로 건의하기
              </label>
              <button
                onClick={() => {
                  if (newPetitionTitle.trim() && newPetitionContent.trim()) {
                    onAddPetition({
                      title: newPetitionTitle.trim(),
                      content: newPetitionContent.trim(),
                      author: currentStudent ? currentStudent.name : '학생',
                      isAnonymous,
                    });
                    setNewPetitionTitle('');
                    setNewPetitionContent('');
                  }
                }}
                className="bg-pink-500 hover:bg-pink-400 text-white font-black text-xs px-4 py-2 rounded-xl shadow transition"
              >
                건의 등록
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
