import React, { useState } from 'react';
import { Crown, Castle, Shield, User, Sparkles, LogOut, School, Copy, Check } from 'lucide-react';
import { KingdomInfo, Role, Student } from '../types';

interface HeaderProps {
  kingdom: KingdomInfo;
  joinCode: string;
  isClassroomOwner: boolean;
  role: Role;
  setRole: (role: Role) => void;
  currentStudent: Student | null;
  setCurrentStudentId: (id: string) => void;
  students: Student[];
  userDisplayName: string;
  onOpenTeacherModal: () => void;
  onRequireTeacherAuth: () => void;
  onSwitchClassroom: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  kingdom,
  joinCode,
  isClassroomOwner,
  role,
  setRole,
  currentStudent,
  setCurrentStudentId,
  students,
  userDisplayName,
  onOpenTeacherModal,
  onRequireTeacherAuth,
  onSwitchClassroom,
  onSignOut,
}) => {
  const castleLevelNames = ['새싹 교실', '성장 교실', '우수 교실', '최우수 학급'];
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (!joinCode) return;
    navigator.clipboard?.writeText(joinCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header className="bg-white text-slate-900 shadow-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Class Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-sm border border-amber-300">
            <Crown className="w-7 h-7 text-slate-950" />
            <span className="absolute -bottom-1 -right-1 bg-slate-900 text-amber-300 text-[10px] px-1.5 py-0.5 rounded-full font-black border border-white shadow">
              {kingdom.castleLevel}단계
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black tracking-wide text-slate-900">
                {kingdom.name}
              </h1>
              <span className="bg-amber-50 text-amber-700 text-xs px-2.5 py-0.5 rounded-full border border-amber-200 font-bold">
                {castleLevelNames[kingdom.castleLevel - 1] || '우리 반'}
              </span>
              {isClassroomOwner && joinCode && (
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-mono font-black px-2.5 py-0.5 rounded-full border border-slate-200 transition"
                  title="학생 참여 코드 복사"
                >
                  참여코드 {joinCode}
                  {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 font-medium">{kingdom.slogan}</p>
          </div>
        </div>

        {/* Quick Class Fund & Growth Stats */}
        <div className="flex items-center gap-4 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2">
            <img
              src="/src/assets/images/kingdom_gold_coin_1797138441042.jpg"
              alt="학급 포인트"
              className="w-6 h-6 rounded-full object-cover border border-amber-400 shadow-xs"
            />
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">학급 공금</div>
              <div className="text-sm font-black text-slate-900">{kingdom.treasuryGold.toLocaleString()} P</div>
            </div>
          </div>
          <div className="h-6 w-[1px] bg-slate-200"></div>
          <div className="flex items-center gap-2">
            <Castle className="w-5 h-5 text-amber-500" />
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">학급 성장 점수</div>
              <div className="text-sm font-black text-slate-900">
                {kingdom.castleExp} / {kingdom.castleMaxExp} 점
              </div>
            </div>
          </div>
        </div>

        {/* Role Switcher, Student Badge & Account Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isClassroomOwner ? (
            <>
              <div className="bg-slate-100 p-1 rounded-2xl border border-slate-200 flex items-center gap-1">
                <button
                  onClick={() => setRole('student')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
                    role === 'student'
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  학생 화면
                </button>
                <button
                  onClick={onRequireTeacherAuth}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
                    role === 'teacher'
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  선생님 화면
                </button>
              </div>

              {role === 'student' && (
                <select
                  value={currentStudent?.id || ''}
                  onChange={(e) => setCurrentStudentId(e.target.value)}
                  className="bg-white border border-slate-300 text-slate-800 text-xs rounded-xl px-3 py-2 font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 shadow-xs"
                >
                  {students.length === 0 ? (
                    <option value="">등록된 학생 없음</option>
                  ) : (
                    students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.studentNo}번 {s.name} ({s.nickname}) - {s.gold}P
                      </option>
                    ))
                  )}
                </select>
              )}

              {role === 'teacher' && (
                <button
                  onClick={onOpenTeacherModal}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition transform active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  선생님 관리실
                </button>
              )}
            </>
          ) : (
            <div className="bg-sky-50 border border-sky-200 text-sky-900 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-sky-600" />
              {currentStudent
                ? `${currentStudent.studentNo}번 ${currentStudent.name} · ${currentStudent.gold} P`
                : userDisplayName}
            </div>
          )}

          <button
            onClick={onSwitchClassroom}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-black px-3 py-2 rounded-xl text-xs flex items-center gap-1 transition"
            title="다른 학급 선택 또는 개설"
          >
            <School className="w-3.5 h-3.5" />
            학급 목록
          </button>

          <button
            onClick={onSignOut}
            className="bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-black px-2.5 py-2 rounded-xl text-xs flex items-center gap-1 transition"
            title={`${userDisplayName} 로그아웃`}
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
