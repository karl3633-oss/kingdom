import React, { useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  ClassroomSummary,
  createClassroom,
  joinClassroomByCode,
} from '../services/classroomService';
import { Crown, LogIn, LogOut, Plus, KeyRound, School, ArrowRight, Sparkles } from 'lucide-react';

interface ClassroomGateProps {
  user: User | null;
  authReady: boolean;
  classrooms: ClassroomSummary[];
  loadingClassrooms: boolean;
  onSelectClassroom: (classroomId: string) => void;
  onClassroomsChanged: () => Promise<void>;
}

export const ClassroomGate: React.FC<ClassroomGateProps> = ({
  user,
  authReady,
  classrooms,
  loadingClassrooms,
  onSelectClassroom,
  onClassroomsChanged,
}) => {
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Student Join Form
  const [joinCode, setJoinCode] = useState('');
  const [studentNo, setStudentNo] = useState('1');
  const [studentName, setStudentName] = useState(user?.displayName || '');
  const [studentNickname, setStudentNickname] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  // Teacher Create Classroom Form
  const [newClassName, setNewClassName] = useState('');
  const [newClassSlogan, setNewClassSlogan] = useState('함께 배우고 서로 존중하는 행복한 우리 교실');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const handleGoogleLogin = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('로그인 창이 닫혔습니다. 다시 시도해 주세요.');
      } else {
        setAuthError('구글 로그인에 실패했습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-sky-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-3xl px-8 py-6 shadow-sm text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-2xl bg-amber-400 flex items-center justify-center animate-pulse">
            <Crown className="w-5 h-5 text-slate-950" />
          </div>
          <p className="text-sm font-black text-slate-700">학급 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  // Step 1: Google Sign-In Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-sky-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-6 text-center">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-md border border-amber-300">
            <Crown className="w-9 h-9 text-slate-950" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-black px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              실시간 학급 자치·성장 플랫폼
            </div>
            <h1 className="text-2xl font-black text-slate-900">우리 반 학급 홈</h1>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              선생님과 학생 모두 구글 계정으로 로그인해<br />
              우리 반 미션·포인트·1인 1역·학급 회의를 실시간으로 함께해요!
            </p>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={signingIn}
            className="w-full py-3.5 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-black text-sm flex items-center justify-center gap-2.5 shadow-md transition active:scale-[0.98]"
          >
            <LogIn className="w-4 h-4 text-amber-400" />
            {signingIn ? '로그인 중...' : 'Google 계정으로 로그인'}
          </button>

          {authError && (
            <p className="text-xs text-rose-600 font-bold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {authError}
            </p>
          )}

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-left text-[11px] text-slate-500">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="font-black text-slate-800 mb-0.5">👩‍🏫 선생님</div>
              새 학급을 만들고 참여 코드를 학생들에게 알려주세요.
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="font-black text-slate-800 mb-0.5">🎒 학생</div>
              선생님께 받은 6자리 참여 코드로 우리 반에 입장해요.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Classroom Lobby (Select / Join / Create)
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-sky-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top User Bar */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || '프로필'}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-2xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 font-black flex items-center justify-center">
                {(user.displayName || 'U').slice(0, 1)}
              </div>
            )}
            <div>
              <div className="text-base font-black text-slate-900">
                {user.displayName || '선생님/학생'}님, 환영합니다!
              </div>
              <div className="text-xs text-slate-500 font-medium">{user.email}</div>
            </div>
          </div>
          <button
            onClick={() => signOut(auth)}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> 로그아웃
          </button>
        </div>

        {/* My Classrooms List */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <School className="w-5 h-5 text-amber-500" /> 내가 참여 중인 학급
            </h2>
            <span className="text-xs bg-slate-100 text-slate-600 font-black px-3 py-1 rounded-full">
              {classrooms.length}개 학급
            </span>
          </div>

          {loadingClassrooms ? (
            <div className="text-center py-8 text-xs text-slate-400 font-bold">학급 목록을 불러오는 중...</div>
          ) : classrooms.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400 font-medium bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              아직 입장한 학급이 없습니다. 아래에서 학생 참여 코드를 입력하거나 선생님 새 학급을 만들어 주세요.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {classrooms.map((cls) => (
                <button
                  key={cls.id}
                  onClick={() => onSelectClassroom(cls.id)}
                  className="text-left bg-slate-50 hover:bg-amber-50/70 border border-slate-200 hover:border-amber-300 rounded-2xl p-4 transition flex items-center justify-between gap-3 group"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        cls.isOwner
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-sky-100 text-sky-700 border border-sky-200'
                      }`}>
                        {cls.isOwner ? '담임 선생님' : '학생'}
                      </span>
                      {cls.isOwner && (
                        <span className="text-[11px] font-mono font-black text-slate-500">
                          코드: {cls.joinCode}
                        </span>
                      )}
                    </div>
                    <div className="text-base font-black text-slate-900">{cls.name}</div>
                    <div className="text-xs text-slate-500 line-clamp-1">{cls.slogan}</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-600 shrink-0 transition" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Two Action Cards: Join as Student vs Create as Teacher */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Student Join Card */}
          <div className="bg-white border-2 border-sky-200 rounded-3xl p-6 shadow-md space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 text-xs font-black px-3 py-1 rounded-full border border-sky-200 mb-2">
                <KeyRound className="w-3.5 h-3.5" /> 학생용
              </div>
              <h3 className="text-lg font-black text-slate-900">학급 참여 코드로 입장하기</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                담임선생님께 받은 6자리 코드와 내 정보를 입력해 우리 반에 들어가세요.
              </p>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                maxLength={10}
                placeholder="학급 참여 코드 6자리 (예: A3K9P2)"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono font-black tracking-widest uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  max={99}
                  placeholder="출석번호"
                  value={studentNo}
                  onChange={(e) => setStudentNo(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="학생 이름"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="col-span-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="별명 / 닉네임 (선택 입력)"
                value={studentNickname}
                onChange={(e) => setStudentNickname(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
              />
              {joinError && (
                <p className="text-xs text-rose-600 font-bold">{joinError}</p>
              )}
              <button
                disabled={joining}
                onClick={async () => {
                  setJoinError('');
                  if (!joinCode.trim() || !studentName.trim()) {
                    setJoinError('참여 코드와 학생 이름을 입력해 주세요.');
                    return;
                  }
                  setJoining(true);
                  try {
                    const cid = await joinClassroomByCode(
                      user,
                      joinCode,
                      Number(studentNo) || 1,
                      studentName,
                      studentNickname
                    );
                    await onClassroomsChanged();
                    onSelectClassroom(cid);
                  } catch (err: unknown) {
                    setJoinError(err instanceof Error ? err.message : '입장에 실패했습니다.');
                  } finally {
                    setJoining(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 text-white font-black text-xs shadow transition"
              >
                {joining ? '입장 중...' : '우리 반 입장하기'}
              </button>
            </div>
          </div>

          {/* Teacher Create Card */}
          <div className="bg-white border-2 border-amber-300 rounded-3xl p-6 shadow-md space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 text-xs font-black px-3 py-1 rounded-full border border-amber-200 mb-2">
                <Plus className="w-3.5 h-3.5" /> 선생님용
              </div>
              <h3 className="text-lg font-black text-slate-900">새 학급 개설하기</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                새 학급을 만들면 학생들이 입장할 수 있는 6자리 참여 코드가 자동 발급됩니다.
              </p>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="학급 이름 (예: 2026학년도 5학년 2반)"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                placeholder="급훈 (학급 슬로건)"
                value={newClassSlogan}
                onChange={(e) => setNewClassSlogan(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none"
              />
              {createError && (
                <p className="text-xs text-rose-600 font-bold">{createError}</p>
              )}
              <button
                disabled={creating}
                onClick={async () => {
                  setCreateError('');
                  if (!newClassName.trim()) {
                    setCreateError('학급 이름을 입력해 주세요.');
                    return;
                  }
                  setCreating(true);
                  try {
                    const cid = await createClassroom(user, newClassName, newClassSlogan);
                    await onClassroomsChanged();
                    onSelectClassroom(cid);
                  } catch (err: unknown) {
                    setCreateError(err instanceof Error ? err.message : '학급 생성에 실패했습니다.');
                  } finally {
                    setCreating(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-300 text-slate-950 font-black text-xs shadow transition"
              >
                {creating ? '학급 만드는 중...' : '새 학급 만들기'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
